# AeroTech Avionics — Evaluación Final Transversal (DSY1104)

La versión local usa React :5173 → Gateway :8080 → auth :8081 / catálogo :8082 / ventas :8083. Coloca los repositorios en carpetas hermanas con sus nombres originales. Desde el directorio padre ejecuta `powershell -ExecutionPolicy Bypass -File .\aerotech-backend\iniciar-local.ps1` (Java 21 y Node 24). Swagger está en `/swagger-ui.html` de cada servicio de negocio. Para pruebas y cobertura consulta LEEME_ENTREGA.md en la entrega EFT.

---
## Archivo histórico: entrega anterior
Los puertos, enlaces de nube, comandos y resultados siguientes corresponden a la etapa anterior, no a las instrucciones de arranque de la EFT.
# AeroTech Avionics — Portal B2B de aviónica

Frontend React del portal corporativo de aprovisionamiento de componentes de
aviónica de **AeroTech Avionics**. Proyecto académico de **DSY1104 — Desarrollo
Fullstack II (Duoc UC)**, integrado con una API REST en Spring Boot.

- Frontend (código): <https://github.com/ImShazz/aerotech-avionics>
- Backend (código): <https://github.com/ImShazz/aerotech-backend>
- Aplicación en vivo: <https://nikon-monitoring-tests-boating.trycloudflare.com>
- API en vivo: <https://nikon-monitoring-tests-boating.trycloudflare.com/api>
- Documentación de integración: [`DOCUMENTO_INTEGRACION.md`](DOCUMENTO_INTEGRACION.md)
- Documento de pruebas: [`DOCUMENTO_PRUEBAS.md`](DOCUMENTO_PRUEBAS.md)
- Manual de usuario: [`MANUAL_USUARIO.md`](MANUAL_USUARIO.md)
- Guía de presentación: [`GUIA_PRESENTACION.md`](GUIA_PRESENTACION.md)
- Capturas: [`docs/capturas`](docs/capturas)

## Descripción

El portal permite a empresas compradoras del sector aeroespacial y de defensa
explorar un catálogo de componentes, preparar órdenes de compra y hacer
seguimiento de sus proyectos. El equipo interno (administrador y vendedor)
administra catálogo, clientes, proyectos, usuarios y el flujo de aprobación de
pedidos.

La aplicación incluye:

- Catálogo público con búsqueda, filtro por categoría y paginación.
- Carrito persistente durante la sesión y generación de órdenes de compra.
- Cálculo de IVA (19%) y validación de stock en el servidor.
- Autenticación JWT con access token en memoria y refresh token en cookie
  HttpOnly.
- Persistencia de sesión ante recargas de página mediante refresh silencioso.
- Restricciones de rutas, enlaces y acciones según el rol del usuario.
- Panel con indicadores (KPIs) adaptados al rol.
- CRUD de componentes, clientes, proyectos y usuarios contra la API real.

## Roles

| Rol | Alcance |
| --- | --- |
| `ADMIN` | Acceso total: catálogo, clientes, proyectos, pedidos y usuarios. |
| `VENDEDOR` | Catálogo, clientes, proyectos y gestión de pedidos. No administra usuarios. |
| `CLIENTE` | Catálogo, carrito, sus pedidos y los proyectos de su empresa. |

### Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| ADMIN | `admin@aerotech.cl` | `Admin123!` |
| VENDEDOR | `vendedor@aerotech.cl` | `Vendedor123!` |
| CLIENTE | `cliente@aerotech.cl` | `Cliente123!` |

La cuenta de cliente está vinculada a **AeroSur Ingeniería**.

## Tecnologías

- React 19 + Vite 8
- React Router 8
- Bootstrap 5 + CSS propio con los tokens visuales de AeroTech
- Lucide React (iconografía)
- Vitest + Testing Library + jsdom para pruebas
- Fetch API con un cliente HTTP propio (`src/services/api.js`)

## Puesta en marcha

### 1. Backend

El frontend consume la API en `http://localhost:8080`. En otra terminal:

```bash
cd aerotech-backend
mvnw.cmd spring-boot:run        # Windows
# ./mvnw spring-boot:run        # Linux / macOS
```

Verifica que Swagger responda en <http://localhost:8080/swagger-ui.html>.

### 2. Frontend

```bash
npm install
npm run dev
```

Abre <http://localhost:5173>.

Vite redirige `/api` hacia `http://localhost:8080` (ver `vite.config.js`). De
este modo el navegador ve un solo origen y la cookie `HttpOnly` del refresh
token funciona sin problemas de CORS en desarrollo.

### Variables de entorno

Crea un `.env` solo si necesitas apuntar a otro backend:

```env
VITE_API_URL=http://localhost:8080/api
```

Si no se define, se usa `/api` (proxy de Vite en desarrollo y mismo origen en
producción).

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR. |
| `npm run build` | Compila la aplicación en `dist/`. |
| `npm run preview` | Sirve la compilación de producción. |
| `npm test` | Ejecuta la suite de Vitest. |
| `npm run lint` | Ejecuta Oxlint. |

## Estructura del proyecto

```text
src/
├── components/layout/       Navbar, Footer y estructura visual
├── features/
│   ├── auth/                AuthContext, ProtectedRoute y Login
│   ├── catalogo/            Catálogo público y carrito
│   ├── pedidos/             Carrito/checkout y gestión de órdenes
│   ├── componentes/         CRUD interno del catálogo
│   ├── clientes/            CRUD de empresas compradoras
│   ├── proyectos/           CRUD de proyectos
│   ├── usuarios/            CRUD de usuarios y roles (ADMIN)
│   ├── admin/               Dashboard con KPIs
│   └── comunes/             Constantes de dominio y helpers de formato
├── services/                Cliente HTTP y servicios por recurso
├── App.jsx                  Rutas y providers
└── main.jsx                 Punto de entrada
```

## Rutas principales

| Ruta | Acceso | Descripción |
| --- | --- | --- |
| `/` | Público | Home corporativa. |
| `/catalogo` | Público | Catálogo de componentes. |
| `/login` | Público | Inicio de sesión. |
| `/carrito` | Autenticado | Carrito y generación de orden. |
| `/pedidos` | Autenticado | Órdenes propias (CLIENTE) o todas (interno). |
| `/proyectos` | Autenticado | Proyectos de la empresa del cliente. |
| `/admin` | ADMIN / VENDEDOR | Panel con KPIs. |
| `/admin/componentes` | ADMIN / VENDEDOR | Administración del catálogo. |
| `/admin/proyectos` | ADMIN / VENDEDOR | Administración de proyectos. |
| `/clientes` | ADMIN / VENDEDOR | Administración de empresas. |
| `/admin/usuarios` | ADMIN | Administración de usuarios y roles. |

## Seguridad de la sesión

1. `POST /api/auth/login` valida las credenciales y devuelve un **access token
   JWT de 15 minutos**. El token se guarda **solo en memoria**.
2. El **refresh token de 7 días** viaja en la cookie `aerotech_refresh`
   (`HttpOnly`, `SameSite=Lax`, `Path=/api/auth`). JavaScript no puede leerla.
3. Al recargar la página, `AuthContext` llama a `POST /api/auth/refresh`; si la
   cookie es válida reconstruye la sesión y el usuario no vuelve a escribir sus
   credenciales.
4. Cada refresh rota el token en el servidor. Si detecta reutilización, revoca
   la sesión completa.
5. Ante un `401`, el cliente HTTP intenta renovar **una sola vez** y reintenta
   la petición original. Si el refresh falla, limpia la sesión y redirige al
   login.
6. El logout revoca el refresh token en el servidor y elimina la cookie.

## Pruebas

```bash
npm test
```

La suite cubre componentes públicos, navegación, formularios y la gestión de
proyectos con servicios simulados. El backend cuenta con pruebas de integración
MockMvc para autenticación, refresh, roles, CRUD, IVA, stock y transiciones de
estado.

El detalle de casos, resultados y evidencias está en
[`DOCUMENTO_PRUEBAS.md`](DOCUMENTO_PRUEBAS.md). Los logs se guardan en
`docs/evidencias/`.

## Despliegue

Para producción se recomienda servir el build de `dist/` y la API bajo el mismo
origen (por ejemplo, un reverse proxy que publique `/` para el frontend y `/api`
para Spring Boot). Esto mantiene la cookie `SameSite=Lax` funcionando sin
configuraciones especiales. Si frontend y backend quedan en dominios distintos,
es necesario habilitar HTTPS, `SameSite=None; Secure` y CORS con credenciales.

Consulta [`DOCUMENTO_INTEGRACION.md`](DOCUMENTO_INTEGRACION.md) para el detalle
técnico y
[`docs/AWS_ACADEMY.md`](https://github.com/ImShazz/aerotech-backend/blob/main/docs/AWS_ACADEMY.md)
para el despliegue en AWS Academy.
