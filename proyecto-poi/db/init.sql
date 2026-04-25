CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE incidentes (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL,
    descripcion TEXT,
    nivel_riesgo VARCHAR(10),
    categoria VARCHAR(50),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ubicacion GEOGRAPHY(Point, 4326)
);

CREATE INDEX idx_incidentes_ubicacion 
ON incidentes USING GIST (ubicacion);

INSERT INTO incidentes (tipo, descripcion, nivel_riesgo, categoria, ubicacion)
VALUES 
('Robo', 'Asalto a peatón', 'alto', 'seguridad', ST_SetSRID(ST_MakePoint(-90.5133, 14.6349), 4326)),
('Accidente', 'Choque entre vehículos', 'medio', 'vial', ST_SetSRID(ST_MakePoint(-90.5200, 14.6300), 4326)),
('Incendio', 'Fuego en vivienda', 'alto', 'emergencia', ST_SetSRID(ST_MakePoint(-90.5150, 14.6355), 4326)),
('Inundación', 'Calles inundadas', 'medio', 'clima', ST_SetSRID(ST_MakePoint(-90.5180, 14.6330), 4326)),
('Derrumbe', 'Caída de tierra', 'alto', 'natural', ST_SetSRID(ST_MakePoint(-90.5170, 14.6320), 4326));
