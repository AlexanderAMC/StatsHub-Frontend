# StatsHub Frontend

Aplicación web de StatsHub Deportivo: torneos de básquetbol y fútbol, equipos y jugadores, calendario,
actas digitales en vivo, posiciones, estadísticas y predicción, planes de pago, cobros y pagos a oficiales.
Proyecto de Título, INACAP sede Puente Alto.

Consume la API de **StatsHub-Backend**; todos los datos vienen de ella.

- [Guía de instalación](INSTALACION.md)
- [Reglas del equipo](Reglas.md)
- Producción: https://statshub-frontend-production.up.railway.app

## Tecnologías

| Uso | Tecnología |
|---|---|
| Interfaz | React 19 + Vite |
| Rutas | React Router 7 (páginas cargadas bajo demanda con `React.lazy`) |
| Estilos | Bootstrap 5 + React Bootstrap, íconos lucide-react |
| Tiempo real | `EventSource` (Server-Sent Events de la API) |
| PWA | `manifest.webmanifest` + service worker (`public/sw.js`), solo en el build de producción |
| Pruebas | Vitest + Testing Library (jsdom) |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo en http://localhost:5173 |
| `npm run build` | Build de producción en `dist/` (incluye la política de seguridad de contenido) |
| `npm run preview` | Sirve el build para probarlo (y probar la PWA) |
| `npm test` · `npm run test:watch` | Pruebas, una vez o en modo observación |
| `npm run lint` | ESLint |

## Pantallas

| Ruta | Pantalla | Quién la ve |
|---|---|---|
| `/` | Inicio: partidos en vivo, próximos y resumen del torneo | Todos (también invitados) |
| `/calendario` | Calendario de partidos | Todos |
| `/estadisticas` | Posiciones, estadísticas y predicción | Todos; detalle según plan |
| `/equipos`, `/equipos/:id`, `/jugadores/:id` | Equipos, planteles y fichas de jugadores | Todos |
| `/planes` | Planes Básico, Pro y Ultra | Todos |
| `/torneos` | Gestión de torneos | Permiso `torneos:gestionar` |
| `/actas` | Acta digital en vivo con reloj | Permiso `actas:registrar` |
| `/cobros` | Cobros a equipos | Organización o entrenador |
| `/oficiales` | Liquidaciones a árbitros y estadígrafos | Permiso `oficiales:liquidar` |
| `/mis-pagos` | Pagos recibidos por el oficial | Árbitros y estadígrafos |
| `/pagos`, `/pagos/:id` | Comprobantes | Con cuenta |
| `/usuarios`, `/auditoria` | Usuarios, roles y bitácora | Administrador |
| `/login`, `/restablecer` | Inicio de sesión, registro y recuperación de contraseña | Público |

## Roles

| Rol | Puede |
|---|---|
| Invitado / Espectador / Jugador | Ver marcadores, calendario, posiciones, equipos y estadísticas públicas |
| Entrenador | Además, gestionar el plantel de su equipo, exportar y ver analítica |
| Árbitro / Estadígrafo | Registrar las actas de sus partidos y ver sus pagos |
| Organizador | Torneos, equipos, jugadores, programación, actas, cobros y liquidaciones |
| Administrador | Todo, más usuarios, roles y auditoría |

Las cuentas nuevas se crean como espectador. Los planes de pago suman permisos (por ejemplo, el plan
Ultra permite organizar torneos propios). El servidor verifica cada permiso; el frontend solo oculta
lo que el usuario no puede hacer.

## Estructura

```text
src/
├── pages/        Una página por ruta
├── components/   Layout, barra lateral, encabezado, modales y paneles
├── context/      AuthProvider (sesión y permisos) y DataProvider (datos de la API y tiempo real)
├── services/     api.js (fetch con token) y servicios de autenticación y datos
├── hooks/        useAuth, useData, useNow (reloj)
├── data/         Constantes, roles y permisos, deportes, menú
└── utils/        Reloj del acta, estadísticas, predicción local, fixture, fechas, CSV, conversión de datos
public/           manifest, service worker e íconos
```
