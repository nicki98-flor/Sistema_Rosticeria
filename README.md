# Broaster Express - Sistema de Gestión Web

Sistema de gestión web para punto de venta (POS), administración de productos, compras, inventario, caja y auditoría para la rosticería **Broaster Express**.

---

## 1. Estructura del Proyecto

```text
Sistema_Rosticeria/
├── backend/            # API REST desarrollada en NestJS, TypeORM y PostgreSQL
├── frontend/           # Interfaz web desarrollada en Next.js (App Router)
├── docs/               # Documentación técnica de arquitectura y base de datos
├── docker-compose.yml  # Servicio PostgreSQL con volumen persistente
├── .env.example        # Plantilla de variables de entorno para Docker y Backend
├── .gitignore          # Archivos excluidos del control de versiones
└── README.md           # Guía de inicio rápido
```

---

## 2. Requisitos Previos

- **Node.js:** v18+ (recomendado v20+ o v26+)
- **npm:** v9+
- **Git**
- **PostgreSQL 16+:** Mediante Docker Compose o instalación local nativa.

---

## 3. Configuración Inicial

### Paso 1: Configurar Variables de Entorno

En la raíz del proyecto, copia el archivo `.env.example` a `.env`:

```bash
# En Windows PowerShell o CMD
copy .env.example .env
```

En la carpeta `frontend/`, copia también su `.env.example` a `.env.local`:

```bash
copy frontend\.env.example frontend\.env.local
```

### Paso 2: Iniciar la Base de Datos PostgreSQL

Puedes utilizar el contenedor de Docker Compose:

```bash
docker compose up -d
```

> **Nota si usas PostgreSQL instalado en Windows:**  
> Si ya tienes PostgreSQL corriendo como servicio en el puerto 5432, puedes conectarte directamente creando la base de datos `rosticeria_db` en tu motor local sin necesidad de encender Docker.

---

## 4. Ejecución en Desarrollo

### Backend (NestJS)

```bash
cd backend
npm install
npm run migration:run  # Ejecuta las migraciones de TypeORM
npm run seed:run       # Ejecuta los seeds iniciales (roles y catálogo)
npm run start:dev      # Inicia el servidor en http://localhost:3001
```

- **Documentación Swagger:** [http://localhost:3001/api/docs](http://localhost:3001/api/docs)
- **Verificación de Salud:** [http://localhost:3001/api/v1/health](http://localhost:3001/api/v1/health)

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev            # Inicia la aplicación en http://localhost:3000
```

- **Acceso Web:** [http://localhost:3000](http://localhost:3000)

### Cloudflare Turnstile (CAPTCHA del login)

Los archivos locales `.env` y `frontend/.env.local` ya usan las claves de prueba oficiales, que solo deben usarse en desarrollo. Para crear claves propias:

1. Inicia sesión en Cloudflare, abre **Turnstile** y crea un widget para el login. Agrega `localhost` como hostname de desarrollo y el dominio público cuando despliegues el sitio.
2. Copia la **Site Key** en `frontend/.env.local` como `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
3. Copia la **Secret Key** en el `.env` de la raíz como `TURNSTILE_SECRET_KEY`. No la pongas en `frontend/` ni la publiques.
4. Opcionalmente define `TURNSTILE_EXPECTED_HOSTNAME` con el hostname de producción para que el backend lo compruebe.
5. Reinicia NestJS y Next.js para que carguen las variables nuevas.

La Site Key es pública y la Secret Key es privada. Nunca uses las claves de prueba en producción.
