# Arquitectura del Sistema - Broaster Express

## 1. Visión General del Sistema

**Broaster Express** es un sistema web de gestión comercial e inventario diseñado exclusivamente para el personal interno de la rosticería. Cubre los procesos clave de punto de venta (POS), administración de productos y categorías, control de turnos y movimientos de caja física/digital, registro de compras y control de existencias, emisión de comprobantes internos y auditoría de seguridad.

### Principios de Diseño
- **Simplicidad operativa:** Enfocado en la velocidad y agilidad que requiere la atención en mostrador de una rosticería.
- **Sin sobreingeniería:** Arquitectura monorepo ligera (`backend/` y `frontend/`) sin herramientas pesadas ni capas innecesarias.
- **Integridad y trazabilidad:** Toda transacción financiera y de existencias se maneja con transacciones ACID en PostgreSQL, sin eliminaciones destructivas (eliminación lógica y movimientos de reversión).
- **Seguridad por defecto:** Autorización estricta en backend, tokens JWT en cookies seguras `HttpOnly`, protección contra fuerza bruta y registro exhaustivo de auditoría.

---

## 2. Estructura del Proyecto

El proyecto se organiza en una estructura monorepo directa y desacoplada:

```text
Sistema_Rosticeria/
├── backend/                  # API REST con NestJS y TypeORM
│   ├── src/
│   │   ├── config/           # Validación de variables de entorno (Joi / ConfigModule)
│   │   ├── database/         # Data-source, migraciones versionadas y seeds
│   │   ├── common/           # Decoradores, interceptores, filtros y guards globales
│   │   └── modules/          # Módulos por dominio de negocio (auth, users, products, sales, cash, etc.)
│   ├── test/                 # Pruebas e2e y unitarias
│   ├── package.json
│   ├── tsconfig.json
│   └── nest-cli.json
├── frontend/                 # Aplicación Web con Next.js (App Router)
│   ├── src/
│   │   ├── app/              # Rutas y páginas del App Router (login, pos, productos, caja, etc.)
│   │   ├── components/       # Componentes de interfaz reutilizables (UI, tablas, modales)
│   │   └── lib/              # Cliente HTTP tipado, utilidades y formateadores
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.mjs
├── docs/                     # Documentación técnica de arquitectura y base de datos
│   ├── arquitectura.md       # Decisiones de diseño y plan de fases
│   └── base-de-datos.md      # Modelo entidad-relación y diccionario de datos
├── docker-compose.yml        # Servicio PostgreSQL para desarrollo
├── .env.example              # Variables de entorno base para backend y Docker
├── .gitignore                # Reglas de exclusión para Git
└── README.md                 # Guía de instalación y ejecución local
```

---

## 3. Decisiones Arquitectónicas y Justificación Técnica

### 3.1. Backend: NestJS (TypeScript)
- **Modularidad por dominio:** Cada entidad de negocio dispone de su propio módulo (`AuthModule`, `UsersModule`, `ProductsModule`, `SalesModule`, `CashModule`, etc.), agrupando controlador, servicio, entidades y DTOs.
- **Validación con DTOs:** Uso de `class-validator` y `class-transformer` con un `ValidationPipe` global configurado con `whitelist: true`, `forbidNonWhitelisted: true` y `transform: true`. Ningún dato del cliente entra a la lógica de negocio sin validación de tipo y restricción.
- **Manejo Centralizado de Errores:** Implementación de un `HttpExceptionFilter` global para formatear respuestas de error uniformes:
  ```json
  {
    "statusCode": 400,
    "timestamp": "2026-10-12T15:30:00.000Z",
    "path": "/api/v1/ventas",
    "message": "Stock insuficiente para el producto seleccionado"
  }
  ```
- **Documentación de API:** Swagger (`@nestjs/swagger`) montado en `/api/docs`, con decoradores en controladores y DTOs para especificación OpenAPI.

### 3.2. Frontend: Next.js (App Router, React, TypeScript)
- **App Router:** Estructura basada en carpetas `(auth)/login` y `(dashboard)/...` con layouts protegidos.
- **Identidad Visual y UX:** Interfaz moderna, rápida y limpia inspirada en sistemas POS contemporáneos, responsiva (computadora de mostrador, tableta y teléfono móvil).
- **Formateo de Moneda:** Función utilitaria estándar `formatMoney(amount)` que garantiza la presentación consistente en Bolivianos: `"Bs 17.00"`.
- **Desacoplamiento del Cliente API:** Capa centralizada en `src/lib/api-client.ts` basada en `fetch` nativo con manejo automático de credenciales (cookies), serialización de errores y cabeceras de seguridad.

### 3.3. Base de Datos: PostgreSQL y TypeORM
- **Migraciones como Única Fuente de Verdad:** `synchronize: false` configurado de manera estricta tanto en desarrollo como en producción. Todos los cambios de esquema se gestionan mediante migraciones versionadas generadas y revisadas en `src/database/migrations/`.
- **Precisión Monetaria:** Todas las columnas de dinero usan estrictamente `numeric(10,2)`. Queda terminantemente prohibido el uso de tipos `float` o `real` para evitar errores de redondeo en caja y ventas.
- **Transacciones ACID:** Operaciones que involucran múltiples tablas (p. ej., Venta -> Detalle Venta -> Movimiento Inventario -> Movimiento Caja) se ejecutan dentro de una transacción gestionada con `QueryRunner` de TypeORM. Si un paso falla, se revierte la totalidad de la operación.

---

## 4. Estrategia de Seguridad

### 4.1. Autenticación y Gestión de Sesión
- **Credenciales y Hash de Contraseñas:** 
  - Se utiliza **Argon2id** (algoritmo ganador del Password Hashing Competition) para el hashing de contraseñas con sal única por usuario.
  - Se contempla compatibilidad con **bcrypt** (costo 10) en caso de restricciones de compilación de binarios C++ en Windows (`node-gyp`).
- **Almacenamiento de Tokens:**
  - Tokens JWT de corta duración (15 a 60 minutos) emitidos en **cookies `HttpOnly`**, con atributos `SameSite: 'Lax'` (o `'Strict'`) y `Secure: true` en entornos HTTPS.
  - Esto mitiga ataques XSS (el token no es accesible mediante JavaScript) y CSRF.
- **Protección contra Fuerza Bruta:**
  - Registro de intentos fallidos en la tabla `usuario`.
  - Bloqueo temporal de la cuenta por 15 minutos tras **3 intentos fallidos consecutivos**.
- **Log de acceso:**
  - En cada inicio de sesión exitoso (`LOGIN`) y en cada cierre explícito desde “Salir” (`LOGOUT`) se registra el usuario, IP, evento, `User-Agent` del navegador y fecha y hora de la base de datos.
  - Los administradores pueden consultar los registros mediante `GET /api/v1/logs-acceso`.
- **Recuperación de Contraseña:**
  - Generación de token criptográfico aleatorio de un solo uso con expiración de 15 minutos.
  - En la base de datos se almacena únicamente el hash SHA-256 del token, nunca el token en claro.
- **CAPTCHA en el inicio de sesión:**
  - El backend genera un CAPTCHA local (imagen SVG + código de 5 caracteres) en `GET /api/v1/auth/captcha` y mantiene la respuesta en memoria durante 5 minutos.
  - El frontend muestra la imagen y envía `captcha_id` y `captcha_respuesta` junto con las credenciales.
  - Cada reto es de un solo uso: se invalida al validarlo, acierte o no, y también al vencer. La autenticación falla de forma cerrada si el reto no existe o expiró.
  - No se usa Cloudflare ni ningún proveedor externo; no requiere claves ni conexión a Internet.

### 4.2. Autorización Basada en Roles (RBAC)
- **Roles Iniciales:**
  - `ADMINISTRADOR`: Acceso integral a configuración, usuarios, catálogo, compras, reportes y auditoría.
  - `CAJERO`: Acceso acotado a registro de ventas, consulta de catálogo y operaciones de su turno de caja.
- **Guards en NestJS:**
  - `JwtAuthGuard`: Valida la presencia e integridad del token de sesión.
  - `RolesGuard`: Verifica que el usuario posea los roles requeridos definidos mediante el decorador `@Roles(...)`.

### 4.3. Auditoría de Operaciones
- Se implementa un interceptor o servicio de auditoría que registra en `auditoria_operacion`:
  - Operaciones críticas: creación, actualización, eliminación lógica, anulaciones de venta, ajustes de inventario y cierres de caja.
  - Datos registrados: `usuario_id`, `accion`, `entidad`, `entidad_id`, `datos_anteriores`, `datos_nuevos`, `ip_origen` y `user_agent`.
  - **Regla estricta:** Los campos sensibles (`password`, `token`, `token_hash`) son excluidos y sanitizados antes de guardarse en el log de auditoría.

---

## 5. Reglas de Negocio Clave

1. **Punto de Venta y Ventas:**
   - El precio unitario y el total son calculados y verificados exclusivamente en el backend contra la base de datos. El cliente solo envía IDs de productos y cantidades.
   - El precio unitario histórico se congela en `detalle_venta` al momento de la transacción.
   - Soporte de cabecera o campo de **idempotencia** (`idempotency_key`) para evitar dobles cobros si el usuario pulsa dos veces el botón de cobrar.
2. **Control de Caja (Turno Único):**
   - Regla: **Solo puede existir un turno de caja abierto a la vez** en la sucursal.
   - Para abrir una nueva caja, el turno anterior debe estar cerrado obligatoriamente.
   - Separación estricta entre efectivo físico y pagos digitales (QR, transferencia, tarjeta).
   - En el cierre se calculan: `monto_esperado`, `monto_contado` y `diferencia` (sobrante o faltante).
3. **Catálogo Comercial Broaster Express:**
   - Precios oficiales:
     - Porciones simples a Bs 17 (12 combinaciones fijas).
     - Porciones dobles a Bs 30 y Bs 28.
     - Complementos: Hamburguesas (Bs 10 / Bs 15), Salchipapas (Bs 15), Papas/Salchichas solas (Bs 7), Milanesa (Bs 15), Pancho (Bs 14).
     - Refrescos: Coca-Cola personal (Bs 3), Cascada personal (Bs 2.50), Coca-Cola popular (Bs 7), Cascada popular (Bs 6).
   - Los productos desactivados (`activo = false` o `deleted_at IS NOT NULL`) no se muestran en el POS para ventas nuevas.
4. **Inventario y Compras:**
   - Movimientos de existencias vinculados a compras (entrada) y ajustes/bajas (salida/ajuste).
   - En esta versión no se descontarán ingredientes crudos (pollo crudo, harina, aceite) por porción vendida hasta definir recetas de rendimiento validadas con el propietario.

---

## 6. Plan de Crecimiento Futuro y Despliegue

1. **Contenerización Completa (Producción):**
   - `backend/Dockerfile` multi-etapa optimizado con Node.js Alpine o Slim.
   - `frontend/Dockerfile` con salida optimizada `standalone` de Next.js.
   - `docker-compose.prod.yml` con proxy inverso (Nginx / Traefik / Caddy) gestionando SSL automático.
2. **CI/CD con GitHub Actions:**
   - Flujo de linting, formateo y pruebas automatizadas en cada Pull Request.
   - Compilación y escaneo de vulnerabilidades (`npm audit`).
3. **Escalabilidad y Orquestación:**
   - Preparación para despliegue en VPS Linux (Docker Compose) o clúster Kubernetes mediante manifiestos estándar (Deployment, Service, Ingress, ConfigMaps, Secrets).
