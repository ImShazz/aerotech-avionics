# Documento de Integración — AeroTech Avionics

**Asignatura:** DSY1104 — Desarrollo Fullstack II  
**Evaluación:** Parcial N° 3 — Integrando backend y frontend a la tienda online  
**Equipo:** Moisés Pontigo · Matías Muñoz · Vicente Bahamondes  
**Repositorios:**

- Frontend (código): <https://github.com/ImShazz/aerotech-avionics>
- Backend (código): <https://github.com/ImShazz/aerotech-backend>
- Aplicación en vivo: <https://nikon-monitoring-tests-boating.trycloudflare.com>
- API en vivo: <https://nikon-monitoring-tests-boating.trycloudflare.com/api>
- Swagger en vivo: <https://nikon-monitoring-tests-boating.trycloudflare.com/swagger-ui.html>

---

## 1. Resumen ejecutivo

AeroTech Avionics es un portal B2B de aprovisionamiento de componentes de
aviónica. Sobre el frontend React existente se construyó un backend Spring Boot
con base de datos relacional, API REST documentada en Swagger, autenticación
basada en JWT con roles y un sistema de sesión persistente y seguro.

La integración reemplazó los datos simulados en `localStorage` por llamadas
reales a la API. Hoy es posible iniciar sesión, consultar el catálogo público,
generar una orden de compra, aprobarla, descontar stock y administrar usuarios,
clientes, proyectos y componentes desde la interfaz.

| Requisito de la evaluación | Implementación |
| --- | --- |
| Backend con base de datos y lógica de negocio | Spring Boot 3.5 + JPA + H2 en archivo (MySQL en perfil `aws`) |
| API REST CRUD documentada en Swagger | 22 operaciones REST + springdoc-openapi |
| Integración frontend/backend | Cliente HTTP único, servicios por recurso, Vite proxy |
| Autenticación JWT con roles | Access token 15 min + refresh token rotativo + 3 roles |
| Gestión de sesión en frontend | Access token en memoria + cookie HttpOnly + refresh silencioso |
| Restricciones de acceso en frontend | Rutas protegidas, navegación condicional y acciones por rol |

---

## 2. Arquitectura de la solución

```mermaid
flowchart LR
    U[Usuario] -->|HTTPS| F["Frontend React + Vite"]
    F -->|fetch /api| P["Proxy / mismo origen"]
    P --> B["Backend Spring Boot"]
    B --> S[Spring Security + JWT]
    B --> J[JPA / Hibernate]
    J --> D[(H2 archivo / MySQL)]
    B --> W[Swagger UI]
```

### Componentes

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Presentación | React 19, React Router 8, Bootstrap 5 | Rutas, formularios, catálogo, carrito y panel. |
| Sesión | `AuthContext` + `api.js` | Estado del usuario, token en memoria, refresh y logout. |
| Comunicación | Fetch API + Vite proxy | Serialización JSON, cookies, errores `ProblemDetail`. |
| API | Spring Web + Bean Validation | Endpoints REST, DTOs, códigos HTTP y validaciones. |
| Seguridad | Spring Security + JJWT | Filtro JWT, roles, `@PreAuthorize`, cookies HttpOnly. |
| Negocio | Servicios Spring | Stock, IVA, numeración de órdenes, transiciones de estado. |
| Persistencia | Spring Data JPA | Entidades, repositorios, bloqueo pesimista y paginación. |
| Base de datos | H2 archivo / MySQL 8 | Datos de clientes, componentes, pedidos, proyectos y usuarios. |
| Documentación | springdoc-openapi | Swagger UI y esquema OpenAPI 3. |

### Decisiones de diseño

1. **Un solo origen en desarrollo.** Vite publica `/api` hacia
   `http://localhost:8080`. Así la cookie `HttpOnly` del refresh token se envía
   sin depender de CORS ni de `SameSite=None`.
2. **El frontend no guarda tokens en `localStorage`.** El access token vive en
   una variable en memoria; el refresh token es inaccesible para JavaScript.
3. **El servidor es la fuente de verdad.** Precios, subtotales, IVA, stock y
   estados se calculan o validan en Spring, nunca en el navegador.
4. **DTOs en la frontera.** Las entidades JPA no se exponen; los `record` de
   request/response evitan filtrar relaciones y permiten validar la entrada.
5. **Errores uniformes.** Las excepciones se traducen a `ProblemDetail`
   (`application/problem+json`) con `title`, `status`, `detail` e `instance`.
6. **Auditoría mínima.** Los usuarios no se eliminan: se desactivan. Los
   pedidos conservan el precio histórico de cada componente.

---

## 3. Modelo de datos

```mermaid
erDiagram
    CLIENTE ||--o{ USUARIO : "tiene cuentas"
    CLIENTE ||--o{ PEDIDO : "realiza"
    CLIENTE ||--o{ PROYECTO : "contrata"
    USUARIO ||--o{ PEDIDO : "crea"
    USUARIO ||--o{ REFRESH_TOKEN : "posee"
    PEDIDO ||--|{ DETALLE_PEDIDO : "contiene"
    COMPONENTE ||--o{ DETALLE_PEDIDO : "se vende en"

    CLIENTE {
        Long id PK
        String empresa
        String contacto
        String correo
        String telefono
        String pais
        Enum estado
        Instant fechaRegistro
    }

    USUARIO {
        Long id PK
        String nombre
        String email UK
        String password
        Enum rol
        boolean activo
        Long clienteId FK
        Instant fechaCreacion
    }

    COMPONENTE {
        Long id PK
        String codigo UK
        String nombre
        Enum categoria
        String descripcion
        String fabricante
        Decimal precio
        int stock
        int stockMinimo
        Enum estado
        Long version
    }

    PEDIDO {
        Long id PK
        String numeroOrden UK
        Long clienteId FK
        Long creadoPorId FK
        Enum estado
        String observaciones
        Decimal subtotal
        Decimal impuesto
        Decimal total
        Instant fechaCreacion
        Instant fechaActualizacion
        Long version
    }

    DETALLE_PEDIDO {
        Long id PK
        Long pedidoId FK
        Long componenteId FK
        int cantidad
        Decimal precioUnitario
        Decimal subtotal
    }

    PROYECTO {
        Long id PK
        String nombre
        String descripcion
        Long clienteId FK
        Enum estado
        Decimal presupuesto
        Date fechaInicio
        Date fechaEntrega
    }

    REFRESH_TOKEN {
        Long id PK
        String tokenHash UK
        Long usuarioId FK
        Instant expiraEn
        boolean revocado
        Instant creadoEn
    }
```

### Reglas de negocio principales

- **Stock:** al crear una orden se valida que cada cantidad no supere el stock
  disponible. Al aprobar se descuenta con bloqueo pesimista
  (`PESSIMISTIC_WRITE`) para evitar sobreventa. Al cancelar una orden aprobada
  se repone el stock.
- **Precios:** se congelan al crear la orden. Un cambio posterior de precio no
  altera órdenes existentes.
- **IVA:** se calcula en el servidor con `BigDecimal` y escala 2
  (`subtotal × 0.19`). El total es `subtotal + impuesto`.
- **Numeración:** `PO-<año>-<secuencia>` (por ejemplo `PO-2026-0005`),
  generada de forma transaccional.
- **Transiciones válidas de pedido:**

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE
    PENDIENTE --> APROBADO
    PENDIENTE --> RECHAZADO
    PENDIENTE --> CANCELADO
    APROBADO --> ENVIADO
    APROBADO --> CANCELADO
    ENVIADO --> ENTREGADO
    RECHAZADO --> [*]
    CANCELADO --> [*]
    ENTREGADO --> [*]
```

- **Clientes:** no se eliminan si tienen pedidos, proyectos o usuarios
  asociados.
- **Componentes:** no se eliminan si participan en pedidos; se recomienda
  marcarlos como `DESCONTINUADO`.
- **Proyectos:** un cliente solo ve los proyectos de su propia empresa.

### Datos de demostración

La primera ejecución carga 3 usuarios, 5 clientes, 14 componentes, 5 proyectos y
4 pedidos. El `DataInitializer` es idempotente: si detecta datos existentes, no
vuelve a sembrar.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| ADMIN | `admin@aerotech.cl` | `Admin123!` |
| VENDEDOR | `vendedor@aerotech.cl` | `Vendedor123!` |
| CLIENTE | `cliente@aerotech.cl` | `Cliente123!` |

---

## 4. API REST y Swagger

### Documentación interactiva

- Swagger UI: <http://localhost:8080/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- Consola H2: <http://localhost:8080/h2-console>

![Swagger UI](docs/capturas/14-swagger.png)

### Endpoints

#### Autenticación (`/api/auth`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/login` | Público | Valida credenciales, devuelve access token y setea cookie de refresh. |
| POST | `/refresh` | Cookie | Rota el refresh token y emite un nuevo access token. |
| POST | `/logout` | Cookie | Revoca el refresh token y elimina la cookie. |
| GET | `/me` | Autenticado | Devuelve el usuario de la sesión. |

#### Componentes (`/api/componentes`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | Público | Lista paginada con `q`, `categoria`, `estado`, `page`, `size`. |
| GET | `/{id}` | Público | Obtiene un componente. |
| POST | `/` | ADMIN / VENDEDOR | Crea un componente. |
| PUT | `/{id}` | ADMIN / VENDEDOR | Actualiza un componente. |
| DELETE | `/{id}` | ADMIN / VENDEDOR | Elimina si no tiene pedidos asociados. |

#### Clientes (`/api/clientes`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | ADMIN / VENDEDOR | Lista paginada con `q`, `estado`, `page`, `size`. |
| GET | `/{id}` | ADMIN / VENDEDOR | Obtiene un cliente. |
| POST | `/` | ADMIN / VENDEDOR | Crea un cliente. |
| PUT | `/{id}` | ADMIN / VENDEDOR | Actualiza un cliente. |
| DELETE | `/{id}` | ADMIN / VENDEDOR | Elimina si no tiene registros asociados. |

#### Proyectos (`/api/proyectos`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | Autenticado | CLIENTE solo ve los de su empresa; `q`, `clienteId`, `estado`, paginación. |
| GET | `/{id}` | Autenticado | Valida pertenencia para CLIENTE. |
| POST | `/` | ADMIN / VENDEDOR | Crea un proyecto. |
| PUT | `/{id}` | ADMIN / VENDEDOR | Actualiza un proyecto. |
| DELETE | `/{id}` | ADMIN / VENDEDOR | Elimina un proyecto. |

#### Pedidos (`/api/pedidos`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | Autenticado | CLIENTE solo ve sus pedidos; filtros `q`, `estado`, `clienteId`, paginación. |
| GET | `/{id}` | Autenticado | Valida pertenencia para CLIENTE. |
| POST | `/` | Autenticado | Crea una orden; CLIENTE usa su empresa, el staff indica `clienteId`. |
| PATCH | `/{id}/estado` | Autenticado | Cambia estado según rol y transición permitida. |

#### Usuarios (`/api/usuarios`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | ADMIN | Lista paginada con `q`, `rol`, `page`, `size`. |
| GET | `/{id}` | ADMIN | Obtiene un usuario. |
| POST | `/` | ADMIN | Crea una cuenta; rol CLIENTE exige `clienteId`. |
| PUT | `/{id}` | ADMIN | Actualiza datos; contraseña opcional. |
| DELETE | `/{id}` | ADMIN | Desactiva la cuenta (conserva historial). |

#### Dashboard (`/api/dashboard`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/resumen` | Autenticado | KPIs globales para staff y métricas propias para CLIENTE. |

### Ejemplo de respuesta paginada

```json
{
  "contenido": [
    {
      "id": 3,
      "codigo": "INS-3002",
      "nombre": "Computadora de vuelo FCC-320",
      "categoria": "INSTRUMENTACION",
      "fabricante": "Honeywell",
      "precio": 67200.00,
      "stock": 5,
      "stockMinimo": 4,
      "estado": "DISPONIBLE",
      "stockCritico": false
    }
  ],
  "pagina": 0,
  "tamanio": 9,
  "totalElementos": 14,
  "totalPaginas": 2
}
```

### Ejemplo de error uniforme

```json
{
  "type": "about:blank",
  "title": "Stock insuficiente",
  "status": 409,
  "detail": "El componente INS-3002 solo tiene 3 unidades disponibles.",
  "instance": "/api/pedidos"
}
```

### Códigos HTTP utilizados

| Código | Uso |
| --- | --- |
| 200 | Consulta o actualización exitosa. |
| 201 | Creación de recurso. |
| 204 | Eliminación, logout o cambio sin cuerpo. |
| 400 | Validación de entrada. |
| 401 | Credenciales inválidas, token ausente o expirado. |
| 403 | Rol sin permisos. |
| 404 | Recurso inexistente. |
| 409 | Conflicto de negocio (stock, duplicados, transición inválida, registros asociados). |

---

## 5. Integración frontend ↔ backend

### Flujo de una petición autenticada

```mermaid
sequenceDiagram
    participant UI as Componente React
    participant S as Servicio (services/*)
    participant A as api.js
    participant B as Spring Boot
    participant DB as Base de datos

    UI->>S: listar({ page: 0 })
    S->>A: apiRequest('/pedidos?...')
    A->>B: GET /api/pedidos (Authorization: Bearer)
    B->>B: JwtAuthenticationFilter valida firma y expiración
    B->>B: @PreAuthorize valida rol
    B->>DB: Consulta JPA
    DB-->>B: Filas
    B-->>A: 200 + JSON (PageResponse)
    A-->>S: Objeto JavaScript
    S-->>UI: setState / render
```

### Estructura de la capa de servicios

```text
src/services/
├── api.js              Cliente HTTP, token en memoria, refresh y errores
├── authService.js      Login, refresh single-flight y logout
├── componenteService.js
├── clienteService.js
├── proyectoService.js
├── pedidoService.js
├── usuarioService.js
├── dashboardService.js
└── index.js            Re-exportaciones
```

`api.js` centraliza:

- URL base configurable (`VITE_API_URL` o `/api`).
- Cabecera `Authorization: Bearer <token>` cuando hay sesión.
- `credentials: 'include'` para enviar la cookie de refresh.
- Reintento único ante `401`: llama al refresh y repite la petición original.
- Parseo de `ProblemDetail` (`detail`, `errors`, `message`) a `ApiError`.
- `AbortSignal` para cancelar búsquedas cuando el usuario sigue escribiendo.

### Flujo de creación de una orden

1. El usuario agrega componentes al carrito. El carrito se guarda en
   `sessionStorage` (no contiene datos sensibles).
2. En `/carrito`, el frontend muestra un resumen **estimado** con IVA.
3. Al confirmar, envía `POST /api/pedidos` con `clienteId` (solo staff) y los
   `items` (`componenteId`, `cantidad`).
4. El backend valida stock, congela precios, calcula subtotal, IVA y total,
   genera `PO-AAAA-NNNN` y responde `201`.
5. El frontend vacía el carrito y muestra el número de orden y los totales
   **recalculados por el servidor**.
6. Al aprobar la orden, el backend descuenta stock; el catálogo refleja el nuevo
   valor en la siguiente consulta.

### Manejo de estados de carga y error

- Cada pantalla usa estados `cargando`, `error` y `datos`.
- Los errores de red se muestran como alertas Bootstrap con un mensaje claro.
- Los errores de negocio (stock insuficiente, permisos, duplicados) llegan desde
  el `detail` del backend y se muestran al usuario.
- Los formularios deshabilitan el botón mientras guardan para evitar envíos
  duplicados.

### Evidencia visual

| Pantalla | Captura |
| --- | --- |
| Catálogo público | ![Catálogo](docs/capturas/02-catalogo-publico.png) |
| Carrito y checkout | ![Carrito](docs/capturas/04-carrito.png) |
| Órdenes del cliente | ![Pedidos cliente](docs/capturas/03-pedidos-cliente.png) |
| Órdenes del staff | ![Pedidos admin](docs/capturas/09-pedidos-admin.png) |

---

## 6. Autenticación JWT y roles

### Emisión y validación

1. `POST /api/auth/login` recibe correo y contraseña.
2. Spring Security valida la contraseña con **BCrypt**.
3. Si las credenciales son correctas, `JwtService` firma un **access token**
   con:
   - `sub`: id del usuario,
   - `email`, `rol`, `nombre`,
   - `iat` y `exp` (15 minutos),
   - firma HMAC-SHA256 con secreto de al menos 256 bits.
4. El backend responde con el access token y setea la cookie
   `aerotech_refresh`:
   - `HttpOnly`: inaccesible para JavaScript.
   - `SameSite=Lax`: mitiga CSRF en navegación cruzada.
   - `Path=/api/auth`: solo se envía a los endpoints de sesión.
   - `Secure`: configurable (`COOKIE_SECURE=true` en producción HTTPS).
5. En cada petición protegida, `JwtAuthenticationFilter` lee
   `Authorization: Bearer`, valida firma y expiración, y carga el
   `UsuarioPrincipal` en el `SecurityContext`.

### Rotación y revocación del refresh token

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant DB as refresh_token

    F->>B: POST /api/auth/refresh (cookie)
    B->>DB: Buscar SHA-256(cookie)
    alt Token válido y no usado
        B->>DB: Marcar actual como revocado
        B->>DB: Guardar nuevo hash + expiración
        B-->>F: 200 access token + nueva cookie
    else Token reutilizado o revocado
        B->>DB: Revocar toda la sesión del usuario
        B-->>F: 401 (el frontend limpia la sesión)
    end
```

- El token de refresh **nunca se guarda en claro**: se persiste su hash
  SHA-256.
- Cada refresh rota el token; el anterior queda revocado.
- Si un atacante reutiliza un token ya rotado, el backend revoca la familia
  completa y obliga a iniciar sesión de nuevo.
- El logout revoca el token y borra la cookie con `Max-Age=0`.

### Autorización por rol

| Recurso | ADMIN | VENDEDOR | CLIENTE |
| --- | --- | --- | --- |
| Catálogo (lectura) | ✅ | ✅ | ✅ |
| Catálogo (escritura) | ✅ | ✅ | ❌ |
| Clientes | ✅ | ✅ | ❌ |
| Proyectos propios | ✅ | ✅ | ✅ (solo lectura) |
| Proyectos (escritura) | ✅ | ✅ | ❌ |
| Pedidos propios | ✅ | ✅ | ✅ |
| Pedidos de todos | ✅ | ✅ | ❌ |
| Aprobar / rechazar / enviar / entregar | ✅ | ✅ | ❌ |
| Cancelar pedido propio pendiente | — | — | ✅ |
| Usuarios y roles | ✅ | ❌ | ❌ |
| Dashboard global | ✅ | ✅ | ❌ (ve métricas propias) |

La autorización se aplica en **dos capas**:

1. **Backend:** `@PreAuthorize`, reglas en `SecurityConfig` y validaciones de
   pertenencia dentro de los servicios. Aunque el frontend se manipule, la API
   rechaza la operación con `403`.
2. **Frontend:** `ProtectedRoute`, navegación condicional y acciones ocultas o
   deshabilitadas. Mejora la experiencia, pero no reemplaza la seguridad del
   servidor.

### Evidencia visual

![Acceso denegado para CLIENTE](docs/capturas/06-acceso-denegado.png)

---

## 7. Gestión de sesión en el frontend

### Componentes

| Archivo | Función |
| --- | --- |
| `features/auth/AuthContext.jsx` | Provider con `usuario`, `cargando`, `iniciarSesion`, `cerrarSesion`, `tieneRol` y `esInterno`. |
| `features/auth/ProtectedRoute.jsx` | Redirige a `/login` sin sesión y muestra panel 403 si el rol no corresponde. |
| `services/api.js` | Adjunta el token, reintenta una vez tras refresh y notifica el cierre de sesión. |
| `services/authService.js` | Refresh single-flight para evitar rotaciones simultáneas. |
| `features/auth/Login.jsx` | Formulario, cuentas demo y redirección por rol. |

### Persistencia ante recargas

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as AuthProvider
    participant B as Backend

    N->>A: Recarga de página (memoria vacía)
    A->>B: POST /api/auth/refresh (cookie HttpOnly)
    alt Cookie válida
        B-->>A: access token + usuario
        A->>A: setUsuario, cargando = false
        A-->>N: Renderiza la ruta protegida
    else Sin cookie o expirada
        B-->>A: 401
        A->>A: usuario = null, cargando = false
        A-->>N: Redirige a /login?desde=...
    end
```

Detalles de implementación:

- El access token **no se persiste** en `localStorage` ni `sessionStorage`.
- El refresh se ejecuta al montar la aplicación y se comparte entre los dos
  montajes de `StrictMode` mediante una promesa en `useRef`, evitando rotar el
  token dos veces.
- El refresh token se renueva en cada recarga y en cada `401`, por lo que la
  sesión se mantiene activa hasta 7 días sin volver a escribir credenciales.
- Al cerrar sesión se revoca el token en el servidor, se limpia el estado y se
  navega al login.

### Persistencia del carrito

El carrito usa `sessionStorage` con la clave `aerotech-carrito`. Se eligió
`sessionStorage` porque:

- sobrevive a recargas dentro de la misma pestaña,
- se limpia al cerrar la pestaña,
- no comparte datos entre usuarios en un equipo compartido.

---

## 8. Restricciones de acceso en el frontend

### Rutas protegidas

```jsx
<Route
  path="/admin/usuarios"
  element={
    <ProtectedRoute roles={['ADMIN']}>
      <Usuarios />
    </ProtectedRoute>
  }
/>
```

`ProtectedRoute`:

1. Mientras `cargando` es `true`, muestra “Verificando sesión…”.
2. Sin usuario, redirige a `/login` guardando `state.desde` para volver después.
3. Con rol no permitido, muestra una pantalla de acceso restringido.
4. Con permisos, renderiza el contenido.

### Navegación condicional

`Navbar` construye los enlaces según el rol:

- Público: Nosotros, Servicios, Tecnologías, Catálogo, Contacto.
- Autenticado: Catálogo, Pedidos, Carrito y datos del usuario. Los enlaces de
  marketing se ocultan para priorizar las herramientas del portal.
- CLIENTE: agrega Proyectos (solo sus proyectos).
- VENDEDOR: agrega Panel, Proyectos internos y Clientes.
- ADMIN: agrega Usuarios.

El menú también muestra el nombre, el rol y el botón de cierre de sesión.

### Acciones restringidas

| Acción | Restricción |
| --- | --- |
| Crear/editar/eliminar componentes | Solo visible en `/admin/componentes` para ADMIN/VENDEDOR. |
| Crear/editar/eliminar clientes | Solo en `/clientes`, ruta de staff. |
| Administrar usuarios | Solo `/admin/usuarios`, además protegido por `roles={['ADMIN']}`. |
| Aprobar, rechazar, enviar, entregar pedidos | Botones solo para staff; el CLIENTE solo ve “Cancelar” en pedidos `PENDIENTE`. |
| Ver pedidos de otras empresas | El backend filtra por `clienteId` del usuario CLIENTE. |
| Crear proyecto | Botón y formulario solo para staff. |

### Defensa en profundidad

La interfaz oculta lo que el rol no puede usar, pero **la API siempre vuelve a
validar**. Ejemplo: un CLIENTE que fuerce `GET /api/usuarios` recibe `403`
aunque la ruta no exista en su menú. Lo mismo ocurre al intentar aprobar un
pedido o modificar un componente.

---

## 9. Pruebas y verificación

El detalle de casos, resultados y trazabilidad con la rúbrica está en
[`DOCUMENTO_PRUEBAS.md`](DOCUMENTO_PRUEBAS.md). Los logs de ejecución se
encuentran en `docs/evidencias/` y en `aerotech-backend/docs/evidencias/`.

### Backend

```bash
cd aerotech-backend
mvnw.cmd test
```

**22 pruebas** con JUnit 5 + MockMvc:

- Login correcto e incorrecto.
- Access token válido, expirado y con firma inválida.
- Refresh con rotación y detección de reutilización.
- Logout y revocación.
- Restricciones por rol (`ADMIN`, `VENDEDOR`, `CLIENTE`).
- CRUD de componentes y validaciones.
- Creación de pedido con IVA 19% y totales.
- Stock insuficiente y descuento al aprobar.
- Reposición de stock al cancelar.
- Transiciones de estado válidas e inválidas.
- Aislamiento de pedidos y proyectos por cliente.

### Frontend

```bash
npm test
```

La suite de Vitest incluye pruebas de componentes públicos, navegación,
formularios y gestión de proyectos con servicios simulados. Además se verificó
manualmente el flujo completo:

1. Catálogo público sin sesión.
2. Login de ADMIN, VENDEDOR y CLIENTE.
3. Recarga de página con sesión activa (refresh silencioso).
4. Restricción de `/admin` para CLIENTE.
5. Agregar componentes al carrito y generar `PO-2026-0005`.
6. Aprobar la orden como ADMIN.
7. Verificar que el stock de `INS-3002` bajó de 5 a 3.
8. Cierre de sesión y revocación de la cookie.

### Integración verificada

| Caso | Resultado esperado | Resultado |
| --- | --- | --- |
| `GET /api/componentes` sin token | 200 con catálogo | ✅ |
| `POST /api/pedidos` sin token | 401 | ✅ |
| CLIENTE crea orden | 201, `clienteId` automático | ✅ |
| ADMIN aprueba orden | 200, stock descontado | ✅ |
| CLIENTE intenta `/api/usuarios` | 403 | ✅ |
| Recarga de página autenticada | Sesión reconstruida | ✅ |
| Token expirado | Refresh silencioso y reintento | ✅ |
| Logout | Cookie eliminada y token revocado | ✅ |

---

## 10. Despliegue

### Desarrollo local

```bash
# Terminal 1
cd aerotech-backend
mvnw.cmd spring-boot:run

# Terminal 2
cd aerotech-avionics
npm install
npm run dev
```

- Frontend: <http://localhost:5173>
- Backend: <http://localhost:8080>
- Swagger: <http://localhost:8080/swagger-ui.html>

### Producción

Opción recomendada: **mismo origen**.

1. `npm run build` genera `dist/`.
2. Se publica `dist/` con Nginx o un bucket estático.
3. Nginx redirige `/api` a Spring Boot.
4. Se configura HTTPS y `COOKIE_SECURE=true`.

Si frontend y backend quedan en dominios distintos:

- Habilitar CORS con `allowCredentials=true` y el origen exacto.
- Usar `SameSite=None; Secure`.
- Servir ambos por HTTPS.

### AWS Academy

El backend incluye un perfil `aws` para MySQL/RDS y un `Dockerfile`. La guía
paso a paso está en
[`aerotech-backend/docs/AWS_ACADEMY.md`](https://github.com/ImShazz/aerotech-backend/blob/main/docs/AWS_ACADEMY.md).

---

## 11. Conclusiones

La integración cumple los seis indicadores de la evaluación:

- El backend persiste datos reales y aplica reglas de negocio verificables.
- La API REST cubre CRUD completo y está documentada en Swagger.
- El frontend consume la API mediante una capa de servicios mantenible.
- JWT, roles y refresh rotativo protegen los recursos.
- La sesión sobrevive recargas sin exponer tokens a JavaScript.
- Las restricciones de acceso se aplican en la interfaz y se refuerzan en el
  servidor.

El resultado es un portal funcional, demostrable y preparado para desplegarse en
un entorno académico o en la nube.
