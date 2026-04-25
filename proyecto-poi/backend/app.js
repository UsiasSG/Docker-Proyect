const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

// ================= API =================

// GET
app.get('/incidentes', async (req, res) => {
    const { lat, lng, radio, categoria } = req.query;

    try {
        let query = `
            SELECT id, tipo, descripcion, nivel_riesgo, categoria,
            ST_X(ubicacion::geometry) as lng,
            ST_Y(ubicacion::geometry) as lat
            FROM incidentes
        `;

        let conditions = [];
        let values = [];
        let index = 1;

        if (categoria) {
            conditions.push('categoria = $' + index++);
            values.push(categoria);
        }

        if (lat && lng && radio) {
            conditions.push(
                'ST_DWithin(ubicacion, ST_SetSRID(ST_MakePoint($' + index++ + ', $' + index++ + '), 4326), $' + index++ + ')'
            );
            values.push(parseFloat(lng), parseFloat(lat), parseFloat(radio));
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        const result = await pool.query(query, values);
        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener incidentes' });
    }
});

// POST
app.post('/incidentes', async (req, res) => {
    const { tipo, descripcion, nivel_riesgo, categoria, lat, lng } = req.body;

    try {
        const result = await pool.query(
            `INSERT INTO incidentes (tipo, descripcion, nivel_riesgo, categoria, ubicacion)
             VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326))
             RETURNING *`,
            [tipo, descripcion, nivel_riesgo, categoria, lng, lat]
        );

        res.json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al crear incidente' });
    }
});

// ================= FRONTEND =================

// INICIO
app.get('/', (req, res) => {
    res.send(`
    <html>
    <head>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    </head>
    <body class="bg-dark text-white">
        <div class="container d-flex flex-column justify-content-center align-items-center vh-100">
            <div class="card p-5 text-center shadow-lg">
                <h1 class="mb-4"> Sistema de Incidentes</h1>
                <a href="/registrar" class="btn btn-primary btn-lg mb-3"> Registrar</a>
                <a href="/buscar" class="btn btn-success btn-lg"> Buscar</a>
            </div>
        </div>
    </body>
    </html>
    `);
});

// REGISTRAR
app.get('/registrar', (req, res) => {
    res.send(`
    <html>
    <head>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    </head>
    <body class="bg-light">
    <div class="container mt-5">
        <div class="card shadow p-4">
            <h3 class="text-center mb-4"> Registrar Incidente</h3>
            <form id="form">
                <input class="form-control mb-2" placeholder="Tipo" id="tipo">
                <input class="form-control mb-2" placeholder="Descripción" id="descripcion">
                <select class="form-control mb-2" id="categoria">
                    <option value="seguridad">Seguridad</option>
                    <option value="vial">Vial</option>
                    <option value="emergencia">Emergencia</option>
                    <option value="clima">Clima</option>
                    <option value="natural">Natural</option>
                </select>
                <select class="form-control mb-2" id="nivel">
                    <option value="alto">Alto</option>
                    <option value="medio">Medio</option>
                    <option value="bajo">Bajo</option>
                </select>
                <input class="form-control mb-2" placeholder="Latitud" id="lat">
                <input class="form-control mb-2" placeholder="Longitud" id="lng">
                <button type="button" class="btn btn-secondary w-100 mb-2" onclick="usarUbicacion()">📍 Mi ubicación</button>
                <button type="button" class="btn btn-info w-100 mb-2" onclick="abrirMapa()">🗺️ Ver mapa</button>
                <button type="button" class="btn btn-primary w-100" onclick="guardar()">Guardar</button>
            </form>
            <a href="/" class="btn btn-link mt-3">⬅ Volver</a>
        </div>
    </div>
    <script>
    function usarUbicacion() {
        navigator.geolocation.getCurrentPosition(pos => {
            document.getElementById('lat').value = pos.coords.latitude;
            document.getElementById('lng').value = pos.coords.longitude;
        });
    }

    function abrirMapa() {
        const lat = document.getElementById('lat').value;
        const lng = document.getElementById('lng').value;
        window.open('https://www.google.com/maps?q=' + lat + ',' + lng);
    }

    async function guardar() {
        const tipo        = document.getElementById('tipo').value;
        const descripcion = document.getElementById('descripcion').value;
        const categoria   = document.getElementById('categoria').value;
        const nivel       = document.getElementById('nivel').value;
        const lat         = document.getElementById('lat').value;
        const lng         = document.getElementById('lng').value;

        if (!tipo || !descripcion || !lat || !lng) {
            alert('Por favor completa todos los campos');
            return;
        }

        await fetch('/incidentes', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                tipo: tipo,
                descripcion: descripcion,
                nivel_riesgo: nivel,
                categoria: categoria,
                lat: lat,
                lng: lng
            })
        });

        alert('Incidente guardado');
        document.getElementById('form').reset();
    }
    </script>
    </body>
    </html>
    `);
});

// BUSCAR
app.get('/buscar', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/leaflet/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet/dist/leaflet.js"></script>
<style>
body { background: #f4f6f9; }
.card { border-radius: 15px; }
#map {
    height: 500px;
    display: none;
    margin-top: 15px;
    border-radius: 10px;
}
.btn-mode {
    padding: 10px 25px;
    border-radius: 25px;
    font-weight: bold;
}
</style>
</head>
<body>
<div class="container mt-4">
<div class="card shadow p-4">

    <h3 class="text-center mb-3"> Sistema de Incidentes</h3>

    <!-- BOTONES VISTA -->
    <div class="text-center mb-3">
        <button class="btn btn-primary btn-mode" onclick="mostrarLista()">📋 Lista</button>
        <button class="btn btn-success btn-mode" onclick="mostrarMapa()">🗺️ Mapa</button>
    </div>

    <!-- FILTROS -->
    <div class="row g-2 mb-3">
        <div class="col-md-3">
            <select id="filtroCategoria" class="form-select">
                <option value="">Todas las categorías</option>
                <option value="seguridad">Seguridad</option>
                <option value="vial">Vial</option>
                <option value="emergencia">Emergencia</option>
                <option value="clima">Clima</option>
                <option value="natural">Natural</option>
            </select>
        </div>
        <div class="col-md-3">
            <input type="number" id="filtroLat" class="form-control" placeholder="Latitud (ej: 14.6349)" step="any">
        </div>
        <div class="col-md-2">
            <input type="number" id="filtroLng" class="form-control" placeholder="Longitud (ej: -90.5069)" step="any">
        </div>
        <div class="col-md-2">
            <input type="number" id="filtroRadio" class="form-control" placeholder="Radio (metros)">
        </div>
        <div class="col-md-1">
            <button class="btn btn-secondary w-100" onclick="miUbicacion()">📍</button>
        </div>
        <div class="col-md-1">
            <button class="btn btn-warning w-100 fw-bold" onclick="aplicarFiltros()">🔍</button>
        </div>
    </div>

    <!-- RESULTADOS -->
    <div class="mb-2">
        <span id="totalResultados" class="badge bg-secondary fs-6"></span>
        <button id="btnLimpiar" class="btn btn-sm btn-outline-secondary ms-2" style="display:none" onclick="limpiarFiltros()">✖ Limpiar filtros</button>
        <a href="/" class="btn btn-sm btn-link float-end">⬅ Volver</a>
    </div>

    <!-- TABLA -->
    <div class="table-responsive" id="tablaContenedor">
        <table class="table table-hover text-center">
            <thead class="table-dark">
                <tr>
                    <th>Tipo</th>
                    <th>Descripción</th>
                    <th>Categoría</th>
                    <th>Nivel</th>
                    <th>Coordenadas</th>
                </tr>
            </thead>
            <tbody id="lista"></tbody>
        </table>
    </div>

    <!-- MAPA -->
    <div id="map"></div>

</div>
</div>

<script>

let map;
let markers = [];
let circuloRadio = null;
let vistaActual = 'lista';

async function getData(params) {
    const url = new URL('/incidentes', window.location.origin);
    if (params.categoria) url.searchParams.set('categoria', params.categoria);
    if (params.lat)       url.searchParams.set('lat',       params.lat);
    if (params.lng)       url.searchParams.set('lng',       params.lng);
    if (params.radio)     url.searchParams.set('radio',     params.radio);
    const res = await fetch(url);
    return await res.json();
}

function getFiltros() {
    return {
        categoria: document.getElementById('filtroCategoria').value,
        lat:       document.getElementById('filtroLat').value,
        lng:       document.getElementById('filtroLng').value,
        radio:     document.getElementById('filtroRadio').value
    };
}

function hayFiltrosActivos(f) {
    return f.categoria || (f.lat && f.lng && f.radio);
}

function limpiarFiltros() {
    document.getElementById('filtroCategoria').value = '';
    document.getElementById('filtroLat').value = '';
    document.getElementById('filtroLng').value = '';
    document.getElementById('filtroRadio').value = '';
    aplicarFiltros();
}

function aplicarFiltros() {
    if (vistaActual === 'lista') mostrarLista();
    else cargarMapa();
}

function miUbicacion() {
    navigator.geolocation.getCurrentPosition(pos => {
        document.getElementById('filtroLat').value = pos.coords.latitude;
        document.getElementById('filtroLng').value = pos.coords.longitude;
    });
}

function mostrarLista() {
    vistaActual = 'lista';
    document.getElementById('tablaContenedor').style.display = 'block';
    document.getElementById('map').style.display = 'none';

    const filtros = getFiltros();

    getData(filtros).then(data => {

        document.getElementById('totalResultados').textContent = data.length + ' incidentes encontrados';
        document.getElementById('btnLimpiar').style.display = hayFiltrosActivos(filtros) ? 'inline-block' : 'none';

        let html = '';

        if (data.length === 0) {
            html = '<tr><td colspan="5" class="text-muted py-3">Sin resultados</td></tr>';
        } else {
            data.forEach(i => {
                let rowClass = '';
                if (i.nivel_riesgo === 'alto')       rowClass = 'table-danger';
                else if (i.nivel_riesgo === 'medio')  rowClass = 'table-warning';
                else                                  rowClass = 'table-success';

                html += '<tr class="' + rowClass + '">' +
                    '<td><b>' + i.tipo + '</b></td>' +
                    '<td>' + i.descripcion + '</td>' +
                    '<td>' + i.categoria + '</td>' +
                    '<td><b>' + i.nivel_riesgo + '</b></td>' +
                    '<td>' + i.lat + ', ' + i.lng + '</td>' +
                    '</tr>';
            });
        }

        document.getElementById('lista').innerHTML = html;
    });
}

function mostrarMapa() {
    vistaActual = 'mapa';
    document.getElementById('tablaContenedor').style.display = 'none';
    document.getElementById('map').style.display = 'block';

    if (!map) {
        map = L.map('map').setView([14.6, -90.5], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
        }).addTo(map);
    }

    cargarMapa();
}

function cargarMapa() {
    const filtros = getFiltros();

    getData(filtros).then(data => {

        document.getElementById('totalResultados').textContent = data.length + ' incidentes encontrados';
        document.getElementById('btnLimpiar').style.display = hayFiltrosActivos(filtros) ? 'inline-block' : 'none';

        markers.forEach(m => map.removeLayer(m));
        markers = [];

        if (circuloRadio) {
            map.removeLayer(circuloRadio);
            circuloRadio = null;
        }

        if (filtros.lat && filtros.lng && filtros.radio) {
            circuloRadio = L.circle([parseFloat(filtros.lat), parseFloat(filtros.lng)], {
                radius: parseFloat(filtros.radio),
                color: 'blue',
                fillOpacity: 0.05,
                dashArray: '6'
            }).addTo(map);
            map.setView([parseFloat(filtros.lat), parseFloat(filtros.lng)], 14);
        }

        data.forEach(i => {
            let color = 'green';
            if (i.nivel_riesgo === 'alto')       color = 'red';
            else if (i.nivel_riesgo === 'medio')  color = 'orange';

            const marker = L.circleMarker([i.lat, i.lng], {
                radius: 8,
                color: color,
                fillOpacity: 0.9
            }).addTo(map);

            marker.bindPopup(
                '<b>' + i.tipo + '</b><br>' +
                i.descripcion + '<br>' +
                '<b>' + i.categoria + '</b><br>' +
                '<b>' + i.nivel_riesgo + '</b>'
            );

            markers.push(marker);
        });
    });
}

mostrarLista();

</script>
</body>
</html>
    `);
});

// ================= SERVIDOR =================
app.listen(3000, () => console.log('Servidor corriendo en puerto 3000'));
