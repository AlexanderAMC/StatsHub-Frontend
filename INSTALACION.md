# StatsHub Frontend - Guía de instalación

## Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 22 (el CI usa Node 22; el backend fija 22.19.0 en su `.nvmrc`) |
| Git | Cualquier versión reciente |
| Backend | StatsHub-Backend corriendo (ver su `INSTALACION.md`) |

## 1. Clonar e instalar

```bash
git clone https://github.com/AlexanderAMC/StatsHub-Frontend.git
cd StatsHub-Frontend
npm install
```

Las dependencias y sus versiones exactas están en `package.json` y `package-lock.json`; no hace falta
instalar ningún paquete por separado.

## 2. Configurar la API

```bash
cp .env.example .env
```

| Variable | Valor |
|---|---|
| `VITE_API_URL` | URL de la API con `/api`. En desarrollo: `http://localhost:3000/api` |

Vite lee esta variable al iniciar o al construir: después de cambiarla, reinicia `npm run dev` o vuelve
a ejecutar `npm run build`. El build también la usa para la política de seguridad de contenido
(`connect-src`), así que debe ser la URL real del backend.

## 3. Ejecutar

```bash
npm run dev          # http://localhost:5173
```

Sin cuenta se entra como invitado. Para probar los demás perfiles, crea el administrador o las cuentas
de demostración desde el backend (`npm run create-admin` / `npm run create-demo-accounts`).

## 4. Build de producción

```bash
npm run build        # genera dist/
npm run preview      # sirve dist/ en http://localhost:4173
```

El service worker (PWA) solo se registra en el build de producción. Cuando cambian los archivos en
caché, se incrementa la versión de la caché en `public/sw.js`.

## 5. Calidad

```bash
npm run lint
npm test             # o npm run test:watch
```

El CI de GitHub Actions (`.github/workflows/ci.yml`) ejecuta `npm ci`, lint, pruebas y build en cada push a `main` o `develop` y en cada pull request.

## Solución de problemas

| Síntoma | Causa probable |
|---|---|
| "No se pudieron cargar los datos" | El backend no está corriendo o `VITE_API_URL` es incorrecta |
| Errores de CORS en la consola | El backend no tiene este origen en `FRONTEND_URL` |
| Se ve una versión antigua tras desplegar | El service worker guarda la versión anterior: recarga o borra los datos del sitio |
| Las dependencias quedaron inconsistentes | Borrar `node_modules` y ejecutar `npm ci` |
