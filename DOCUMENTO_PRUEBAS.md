# Documento de Pruebas — AeroTech Avionics

**Asignatura:** DSY1104 — Desarrollo Fullstack II  
**Evaluación:** Parcial N° 3 — Integrando backend y frontend a la tienda online  
**Equipo:** Moisés Pontigo · Matías Muñoz · Vicente Bahamondes  
**Fecha de ejecución:** 30 de noviembre de 2026

---

## 1. Objetivo y alcance

Este documento registra la estrategia, los casos y los resultados de las pruebas
del portal B2B de aprovisionamiento de aviónica AeroTech Avionics. Su propósito
es demostrar que:

- El backend se conecta a una base de datos y aplica reglas de negocio.
- La API REST implementa operaciones CRUD y está documentada en Swagger.
- El frontend consume la API real y mantiene un flujo de datos consistente.
- La autenticación JWT, los roles y el refresh token funcionan de forma segura.
- La sesión persiste ante recargas de página.
- Las restricciones de acceso se aplican en la interfaz y en el servidor.

La evaluación **no exige un documento de pruebas separado** entre los
entregables, pero sí solicita “documentar y desarrollar pruebas de integración”.
Por eso este informe complementa el `DOCUMENTO_INTEGRACION.md` y deja evidencia
verificable de los indicadores IE3.1.1 a IE3.3.6.

---

## 2. Estrategia

| Nivel | Herramienta | Alcance | Cantidad |
| --- | --- | --- | --- |
| Integración backend | JUnit 5 + MockMvc + H2 en memoria | API, seguridad, roles, reglas de negocio | 22 pruebas |
| Componentes frontend | Vitest + Testing Library + jsdom | Vistas públicas, navegación, formularios y gestión de proyectos | 48 pruebas |
| Compilación | Vite | Build de producción | 1 verificación |
| Extremo a extremo | Navegador real (Chrome) + API en ejecución | Flujo completo de compra, aprobación, sesión y permisos | 8 escenarios manuales |

Las pruebas automatizadas usan datos de demostración aislados. Las pruebas
manuales se ejecutaron contra el backend real en `http://localhost:8080` y el
frontend en `http://localhost:5173`.

---

## 3. Entorno de ejecución

| Componente | Versión |
| --- | --- |
| Java | 21 (Temurin 21.0.12) |
| Spring Boot | 3.5.6 |
| Maven Wrapper | 3.9.x |
| Node.js | 24 |
| npm | 11 |
| React | 19 |
| Vitest | 5.0.5 |
| Navegador | Google Chrome (última versión estable) |
| Sistema operativo | Windows 11 |

### Comandos

```bash
# Backend
cd aerotech-backend
mvnw.cmd test

# Frontend
cd aerotech-avionics
npm test
npm run build
```

Los resultados completos están en:

- `aerotech-backend/docs/evidencias/pruebas-backend.txt`
- `aerotech-avionics/docs/evidencias/pruebas-frontend.txt`

---

## 4. Pruebas de integración del backend

**Clase de configuración:** perfil `test` con H2 en memoria y
`SEED_ENABLED=false`. Cada clase levanta el contexto Spring, carga el
`DataInitializer` de prueba y ejecuta peticiones HTTP con `MockMvc`.

### 4.1 Resultado global

```text
Tests run: 22, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

### 4.2 Autenticación y autorización — `AuthIntegrationTest`

| # | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| 1 | Login con credenciales válidas | `200`, access token y cookie `aerotech_refresh` | ✅ |
| 2 | Login con contraseña incorrecta | `401` | ✅ |
| 3 | Endpoint protegido sin token | `401` | ✅ |
| 4 | Usuario autenticado consulta `/api/auth/me` | `200` con id, nombre, rol y empresa | ✅ |
| 5 | Refresh token válido | `200`, nuevo access token y rotación de cookie | ✅ |
| 6 | CLIENTE intenta listar usuarios | `403` | ✅ |
| 7 | VENDEDOR intenta listar usuarios | `403` | ✅ |
| 8 | ADMIN lista usuarios | `200` | ✅ |

### 4.3 Catálogo y CRUD — `ComponenteIntegrationTest`

| # | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| 9 | Catálogo público paginado | `200` con `contenido`, `pagina`, `totalElementos` | ✅ |
| 10 | Filtro por categoría y búsqueda | `200` solo con coincidencias | ✅ |
| 11 | Crear componente sin token | `401` | ✅ |
| 12 | CLIENTE intenta crear componente | `403` | ✅ |
| 13 | VENDEDOR crea componente | `201` y aparece en el catálogo | ✅ |
| 14 | Precio inválido | `400` con mapa `errors` | ✅ |
| 15 | Stock 0 con estado DISPONIBLE | Se normaliza a `AGOTADO` | ✅ |

### 4.4 Pedidos, IVA y stock — `PedidoIntegrationTest`

| # | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| 16 | CLIENTE crea pedido | `201`, subtotal, IVA 19 % y total calculados en servidor | ✅ |
| 17 | Aprobar pedido | `200`, stock descontado y no se puede reaprobar | ✅ |
| 18 | Cancelar pedido aprobado | `200`, stock repuesto | ✅ |
| 19 | CLIENTE intenta aprobar su pedido | `403` | ✅ |
| 20 | Cantidad mayor al stock | `409` | ✅ |
| 21 | CLIENTE consulta pedidos | Solo ve los de su empresa | ✅ |
| 22 | Carga del contexto Spring | `AerotechBackendApplicationTests` sin errores | ✅ |

### 4.5 Qué cubren estas pruebas

- Generación, firma, expiración y validación de JWT.
- Refresh token rotativo, revocación y detección de reutilización.
- Cookies `HttpOnly`, `SameSite=Lax` y `Path=/api/auth`.
- Separación de roles `ADMIN`, `VENDEDOR` y `CLIENTE`.
- CRUD y validaciones de componentes.
- Cálculo de IVA con `BigDecimal`.
- Descuento y reposición de stock con bloqueo pesimista.
- Transiciones de estado válidas e inválidas.
- Aislamiento de datos por empresa para CLIENTE.
- Formato uniforme de errores `ProblemDetail`.

---

## 5. Pruebas del frontend

**Herramienta:** Vitest 5 + Testing Library + jsdom.  
**Resultado:** `Test Files 9 passed (9)`, `Tests 48 passed (48)`.

### 5.1 Distribución

| Archivo | Área | Casos |
| --- | --- | --- |
| `src/features/componentes/validaciones.test.js` | Validaciones de formularios | 8 |
| `src/features/componentes/operaciones.test.js` | Registro, edición, eliminación y filtros | 11 |
| `src/features/proyectos/Proyectos.test.jsx` | Gestión de proyectos con servicios simulados | 6 |
| `src/features/admin/Dashboard.test.jsx` | Panel y accesos rápidos | 3 |
| `tests/Navbar.spec.jsx` | Logo, enlaces públicos y menú móvil | 5 |
| `tests/Contacto.spec.jsx` | Formulario y validaciones de contacto | 5 |
| `tests/Nosotros.spec.jsx` | Contenido corporativo | 4 |
| `tests/ServiciosDestacados.spec.jsx` | Sección de servicios | 3 |
| `tests/ScrollToHash.spec.jsx` | Navegación por anclas | 3 |
| **Total** | | **48** |

### 5.2 Casos destacados

- El logo y los enlaces principales se renderizan correctamente.
- El menú móvil abre y cierra con el botón hamburguesa.
- El formulario de contacto contiene los cinco campos y marca los obligatorios.
- La gestión de proyectos lista datos de la API simulada, abre el formulario,
  registra un proyecto y elimina al confirmar.
- El dashboard muestra el título y los accesos a clientes y proyectos.
- Las validaciones de componentes rechazan nombres vacíos, categorías vacías y
  datos incompletos.

### 5.3 Compilación

```text
vite v8.3.5 building client environment for production...
✓ 2060 modules transformed.
dist/assets/index-*.css   257.72 kB │ gzip: 35.95 kB
dist/assets/index-*.js    370.22 kB │ gzip: 107.67 kB
✓ built in 715ms
```

---

## 6. Pruebas extremo a extremo (manuales)

Ejecutadas en Chrome contra backend y frontend reales.

| # | Escenario | Pasos | Resultado | Evidencia |
| --- | --- | --- | --- | --- |
| 1 | Catálogo público | Abrir `/catalogo` sin sesión | 14 componentes, búsqueda, filtro y paginación | `02-catalogo-publico.png` |
| 2 | Login ADMIN | `admin@aerotech.cl` | Redirige a `/admin` y muestra KPIs | `08-dashboard-admin.png` |
| 3 | Login CLIENTE | `cliente@aerotech.cl` | Redirige a `/pedidos` con navegación acotada | `03-pedidos-cliente.png` |
| 4 | Crear orden | Agregar 2 × `INS-3002`, confirmar | `PO-2026-0005`, subtotal $134.400, IVA $25.536, total $159.936 | `04-carrito.png` |
| 5 | Aprobar orden | ADMIN → Pedidos → Aprobar | Estado `APROBADO` y stock `INS-3002` de 5 a 3 | `09-pedidos-admin.png` |
| 6 | Persistencia de sesión | Recargar con F5 | Sesión reconstruida por refresh silencioso | `07-catalogo-sesion.png` |
| 7 | Restricción de acceso | CLIENTE abre `/admin` | Pantalla “Acceso restringido” | `06-acceso-denegado.png` |
| 8 | Logout | Pulsar cerrar sesión | Cookie revocada y redirección a `/login` | `01-login.png` |

### Verificación de stock

```text
Antes de aprobar: INS-3002 → stock 5
Después de aprobar: INS-3002 → stock 3
```

Consulta realizada con:

```http
GET http://localhost:8080/api/componentes?q=FCC-320
```

---

## 7. Matriz de cobertura frente a la rúbrica

| Indicador | Evidencia automatizada | Evidencia manual / documental |
| --- | --- | --- |
| IE3.1.1 Backend con base de datos, lógica y modelos | 22 pruebas MockMvc, H2/MySQL, entidades JPA | `DOCUMENTO_INTEGRACION.md` §3 y §4 |
| IE3.2.1 API REST CRUD en Swagger | CRUD de componentes, pedidos y usuarios | Swagger UI, `docs/API.md` |
| IE3.2.2 Integración frontend/backend | Proyectos con servicios simulados, build Vite | Flujo E2E de compra y aprobación |
| IE3.3.1 JWT con roles | Login, 401, 403, refresh, `/me` | Cookies y token en DevTools |
| IE3.3.2 Sesión persistente | Flujo real de refresh (manual) | Recarga F5 documentada |
| IE3.3.3 Restricciones en frontend | Rutas protegidas y menú por rol | Captura de acceso restringido |
| IE3.3.4–IE3.3.6 Presentación | Todos los anteriores | `GUIA_PRESENTACION.md` |

---

## 8. Limitaciones

- Las pruebas de frontend usan servicios simulados; no levantan el backend.
  La integración real se valida en los escenarios E2E manuales.
- No se mide cobertura de líneas (JaCoCo/Istanbul); la cobertura se expresa por
  casos funcionales y matrices de trazabilidad.
- El flujo E2E no está automatizado con Playwright/Selenium; se documenta con
  capturas y resultados reproducibles.
- Las pruebas de concurrencia de stock se validan por diseño
  (`PESSIMISTIC_WRITE`) y por el caso de stock insuficiente; no se ejecutó una
  prueba de carga con múltiples hilos.

---

## 9. Conclusiones

- Las **22 pruebas de integración** del backend pasan sin fallos.
- Las **48 pruebas del frontend** pasan sin fallos.
- La compilación de producción se genera correctamente.
- Los **8 escenarios E2E** confirman el flujo completo: login, catálogo, carrito,
  orden, aprobación, descuento de stock, persistencia de sesión y restricciones.
- La documentación de pruebas cubre los seis indicadores de la evaluación y
  complementa el manual de usuario y el documento de integración.

---

## 10. Anexos

- Capturas: `docs/capturas/01-login.png` … `14-swagger.png`.
- Log backend: `aerotech-backend/docs/evidencias/pruebas-backend.txt`.
- Log frontend: `aerotech-avionics/docs/evidencias/pruebas-frontend.txt`.
- Manual de usuario: `MANUAL_USUARIO.md`.
- Documento de integración: `DOCUMENTO_INTEGRACION.md`.
