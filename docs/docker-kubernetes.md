# Docker y Kubernetes en Windows

Esta guía usa PowerShell en la carpeta raíz del proyecto. Docker Desktop debe estar abierto.

## Docker Compose con los tres servicios

El archivo `docker-compose.yml` original inicia solo PostgreSQL. Para incluir la API y la web se combina con `docker-compose.app.yml`.

1. Detén los servidores de desarrollo que usen los puertos 3000 y 3001 con Ctrl+C en sus ventanas. Mantén tus datos de PostgreSQL si ya los tienes.
2. Comprueba que existe `.env` en la raíz. Si falta, cópialo con `Copy-Item .env.example .env` y revisa sus contraseñas antes de continuar. Compose usa ese archivo para la base de datos y la API.
3. Construye las imágenes.

```powershell
docker compose -f docker-compose.yml -f docker-compose.app.yml build backend frontend
```

4. Para una base nueva, inicializa el esquema y los datos iniciales. El comando ejecuta las semillas y después las migraciones. Si ya tienes una base con datos, haz una copia de seguridad antes de inicializar y revisa si necesita solo las migraciones.

```powershell
docker compose -f docker-compose.yml -f docker-compose.app.yml --profile tools run --rm initialize
```

5. Inicia los servicios y revisa su estado.

```powershell
docker compose -f docker-compose.yml -f docker-compose.app.yml up -d
docker compose -f docker-compose.yml -f docker-compose.app.yml ps
```

Abre http://localhost:3000 y http://localhost:3001/api/v1/health. En Docker Desktop deben aparecer frontend, backend y postgres. Para ver errores usa `docker compose -f docker-compose.yml -f docker-compose.app.yml logs --tail 80 backend frontend`.

Para detenerlos usa el mismo conjunto de archivos.

```powershell
docker compose -f docker-compose.yml -f docker-compose.app.yml down
```

No agregues `-v` si quieres conservar los datos. El frontend incorpora la URL pública de la API al construir la imagen. Si cambias esa URL, vuelve a construir el frontend.

## Kubernetes local con Docker Desktop

Esta configuración crea una base independiente de la de Compose. No copia los datos existentes. Está pensada para aprender en un equipo local. Para producción hacen falta gestión de secretos, copias de seguridad y acceso seguro.

1. En Docker Desktop abre Settings, Kubernetes y habilita Kubernetes. Espera a que esté listo. Si tu instalación no ofrece Kubernetes, necesitarás un clúster local como kind y cargar las imágenes en él siguiendo sus instrucciones.
2. Construye las imágenes con el comando del paso 3 de Compose. Para Docker Desktop, comprueba que `kubectl config current-context` indique `docker-desktop` antes de aplicar los archivos. Si el contexto es otro, selecciona explícitamente el clúster local con `kubectl config use-context docker-desktop`.
3. Crea el espacio y los secretos. Conserva las contraseñas generadas durante la sesión. Para repetir la instalación con la misma base, reutiliza el secreto existente.

```powershell
kubectl apply -f k8s/config.yaml
$dbPassword = [guid]::NewGuid().ToString('N')
$jwtSecret = [guid]::NewGuid().ToString('N')
$adminPassword = [guid]::NewGuid().ToString('N')
kubectl -n broaster create secret generic broaster-secrets --from-literal=DB_PASSWORD=$dbPassword --from-literal=JWT_SECRET=$jwtSecret --from-literal=INITIAL_ADMIN_PASSWORD=$adminPassword
```

Guarda la contraseña inicial del administrador en un gestor de contraseñas. Puedes verla en `$adminPassword` en esa ventana. El correo inicial es `admin@broasterexpress.com`.

4. Inicia PostgreSQL y espera a que esté listo.

```powershell
kubectl apply -f k8s/postgres.yaml
kubectl -n broaster rollout status statefulset/postgres --timeout=180s
```

5. Inicializa la base nueva. Espera a que el trabajo termine correctamente antes de iniciar la API.

```powershell
kubectl apply -f k8s/initialize.yaml
kubectl -n broaster wait --for=condition=complete job/broaster-initialize --timeout=180s
kubectl -n broaster logs job/broaster-initialize
```

Si el trabajo falla, consulta `kubectl -n broaster logs job/broaster-initialize` antes de continuar. Si necesitas repetir un trabajo ya terminado, elimina únicamente ese Job con `kubectl -n broaster delete job broaster-initialize` y vuelve a aplicarlo.

6. Inicia la API y la web.

```powershell
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl -n broaster rollout status deployment/backend --timeout=180s
kubectl -n broaster rollout status deployment/frontend --timeout=180s
kubectl -n broaster get pods,services
```

Si aparece `ImagePullBackOff`, el clúster no encuentra las imágenes locales. En kind usa `kind load docker-image broaster-backend:local broaster-frontend:local --name NOMBRE_DEL_CLUSTER`. En Docker Desktop revisa que el clúster use el almacén de imágenes local y que las imágenes existan con `docker image ls`.

7. Libera los puertos 3000 y 3001 de Compose o de los servidores de desarrollo. Abre dos ventanas de PowerShell y ejecuta un comando en cada una.

```powershell
kubectl -n broaster port-forward service/backend 3001:3001
```

```powershell
kubectl -n broaster port-forward service/frontend 3000:3000
```

Mantén abiertas ambas ventanas. Abre http://localhost:3000. Para revisar la API usa http://localhost:3001/api/v1/health.

Para detener las conexiones presiona Ctrl+C en las ventanas de port-forward. Para retirar la web y la API usa `kubectl -n broaster delete deployment frontend backend` y `kubectl -n broaster delete service frontend backend`. PostgreSQL y su volumen seguirán disponibles. Eliminar el espacio `broaster` también elimina sus datos almacenados en el volumen según la política del clúster.
