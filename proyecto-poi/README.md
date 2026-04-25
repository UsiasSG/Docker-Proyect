#  Sistema de Registro de Incidentes Geoespaciales

##  Descripción

Este proyecto consiste en una aplicación web que permite registrar y consultar incidentes geográficos (zonas de riesgo) como robos, accidentes o situaciones peligrosas, utilizando coordenadas geográficas.

La solución está completamente contenerizada con Docker, utilizando una arquitectura basada en servicios independientes.

---

## Arquitectura del Sistema

El sistema está compuesto por tres contenedores:

-  **Base de Datos:** PostgreSQL + PostGIS
-  **Backend:** Node.js (API REST + interfaz web)
-  **Proxy:** Nginx (punto de entrada)

Todos los servicios se comunican a través de una red interna de Docker.

---

##  Tecnologías utilizadas

- Node.js
- PostgreSQL
- PostGIS
- Nginx
- Docker
- Docker Compose
- Bootstrap
- Leaflet.js

---

##  Estructura del Proyecto

proyecto-poi/
│
├── backend/
├── db/
├── nginx/
├── docker-compose.yml
├── .env
└── README.md

---


### 1. Ubicarse en la carpeta del proyecto

```bash
cd ~/proyecto-poi

## Levantar el Sistema
docker compose up --build -d

## Acceder a la Aplicacion
**abrir el navegado**
http://localhost

## Uso de la Aplicacion ##

**Funcionalidades

#Registro de incidentes
-Permite ingresar:
-Tipo de incidente
-Descripción
-Categoría
-Nivel de riesgo (alto, medio, bajo)
-Coordenadas (latitud y longitud)

#Listado de incidentes
-Visualización en tabla
-Colores según nivel de riesgo:
-Rojo: Alto
-Amarillo:  Medio
-Verde: Bajo

#Mapa interactivo
-Visualización de incidentes en mapa
-Marcadores por ubicación
-Colores según nivel de riesgo
-Información emergente

#Detener el Sistema
-docker compose down
