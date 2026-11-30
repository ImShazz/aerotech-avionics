# Guía de Presentación — Evaluación Parcial N° 3

**Proyecto:** AeroTech Avionics — Portal B2B de aviónica  
**Asignatura:** DSY1104 — Desarrollo Fullstack II  
**Duración sugerida:** 15 a 20 minutos + preguntas

Esta guía ordena la demostración en vivo y relaciona cada momento con los
indicadores de la rúbrica. El equipo puede repartir los bloques entre sus
integrantes, pero **cada estudiante debe poder explicar la solución completa**.

---

## Preparación previa (5 minutos antes)

1. Backend en ejecución:

   ```bash
   cd aerotech-backend
   mvnw.cmd spring-boot:run
   ```

2. Frontend en ejecución:

   ```bash
   cd aerotech-avionics
   npm run dev
   ```

3. Pestañas abiertas:
   - `http://localhost:5173/catalogo`
   - `http://localhost:5173/login`
   - `http://localhost:8080/swagger-ui.html`
   - `http://localhost:8080/h2-console`

4. Verificar que las tres cuentas demo inicien sesión.

5. Tener a mano:
   - `DOCUMENTO_INTEGRACION.md`
   - `MANUAL_USUARIO.md`
   - Repositorios GitHub.

> Recomendación: usar una ventana de incógnito para la demo de sesión y evitar
> cookies de pruebas anteriores.

---

## Guion sugerido

### Bloque 1 — Contexto y arquitectura (2 min)

**Indicador:** IE3.1.2 / IE3.2.3

- Presentar el caso: portal B2B de componentes de aviónica para empresas del
  sector aeroespacial y de defensa.
- Mostrar el diagrama de arquitectura del documento de integración.
- Explicar la separación: React (presentación), Spring Boot (API y negocio),
  JPA (persistencia), H2/MySQL (datos).

**Frase clave:**

> “El frontend nunca calcula precios ni stock de forma definitiva: el backend es
> la fuente de verdad y valida cada operación.”

---

### Bloque 2 — Backend, base de datos y lógica de negocio (4 min)

**Indicador:** IE3.1.1 / IE3.1.2

1. Abrir la consola H2 y mostrar las tablas `CLIENTE`, `COMPONENTE`, `PEDIDO`,
   `DETALLE_PEDIDO`, `PROYECTO`, `USUARIO`, `REFRESH_TOKEN`.
2. Mostrar una fila de `COMPONENTE` y una de `PEDIDO`.
3. Explicar las reglas:
   - stock validado al crear y descontado al aprobar,
   - precios congelados en el detalle,
   - IVA 19% calculado con `BigDecimal`,
   - numeración `PO-AAAA-NNNN`,
   - transiciones de estado.
4. Abrir `PedidoService` y mostrar el método de aprobación y el bloqueo
   pesimista.

**Pregunta probable:** ¿Qué pasa si dos usuarios compran el último componente?
**Respuesta:** el repositorio usa `PESSIMISTIC_WRITE`; la segunda transacción
espera y luego valida el stock actualizado, evitando sobreventa.

---

### Bloque 3 — API REST y Swagger (3 min)

**Indicador:** IE3.2.1 / IE3.2.3

1. Abrir Swagger UI.
2. Mostrar los grupos: Autenticación, Componentes, Clientes, Proyectos, Pedidos,
   Usuarios, Dashboard.
3. Ejecutar en vivo:
   - `GET /api/componentes` (público),
   - `POST /api/auth/login` (obtener token),
   - `GET /api/dashboard/resumen` con **Authorize**.
4. Mostrar un error `401` sin token y un `403` con rol insuficiente.
5. Explicar los códigos `200/201/204/400/401/403/404/409`.

**Frase clave:**

> “Los endpoints están documentados con OpenAPI y se pueden probar desde el
> navegador, sin Postman.”

---

### Bloque 4 — Integración frontend/backend (3 min)

**Indicador:** IE3.2.2 / IE3.2.4

1. Abrir el catálogo público y mostrar que los datos vienen de la API
   (pestaña Network del navegador: `GET /api/componentes`).
2. Iniciar sesión como CLIENTE.
3. Agregar dos unidades de `FCC-320` al carrito y generar la orden.
4. Mostrar la respuesta `201` y el número `PO-2026-000X`.
5. Explicar la capa `services/`: `api.js`, `authService.js`,
   `pedidoService.js`.
6. Mostrar que el total mostrado coincide con el calculado por el servidor.

**Pregunta probable:** ¿Cómo evitan el problema de CORS?
**Respuesta:** En desarrollo Vite hace proxy de `/api` a `localhost:8080`, así
el navegador ve un solo origen. En producción se recomienda publicar frontend y
API bajo el mismo dominio.

---

### Bloque 5 — JWT y roles (3 min)

**Indicador:** IE3.3.1 / IE3.3.4

1. Mostrar en DevTools → Application → Cookies la cookie
   `aerotech_refresh`: `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`.
2. Explicar que el access token vive solo en memoria y no aparece en
   `localStorage`.
3. Mostrar el payload del JWT (rol, expiración) sin revelar la firma.
4. Iniciar sesión como CLIENTE e intentar abrir `/admin/usuarios`: la interfaz
   muestra acceso restringido.
5. Probar en Swagger `GET /api/usuarios` con token de CLIENTE: respuesta `403`.
6. Iniciar sesión como VENDEDOR y mostrar que tampoco ve Usuarios, pero sí
   Clientes y Pedidos.

**Frase clave:**

> “La restricción visual mejora la experiencia, pero la seguridad real está en
> el backend con `@PreAuthorize` y validaciones de pertenencia.”

---

### Bloque 6 — Sesión persistente (2 min)

**Indicador:** IE3.3.2 / IE3.3.5

1. Iniciar sesión como ADMIN.
2. Recargar con F5.
3. Mostrar que la sesión se mantiene y el panel carga sin volver al login.
4. En Network, mostrar `POST /api/auth/refresh` al recargar y la nueva cookie.
5. Explicar la rotación: el token anterior se revoca y se emite uno nuevo.
6. Cerrar sesión y mostrar que la cookie desaparece.

**Pregunta probable:** ¿Por qué no guardan el JWT en `localStorage`?
**Respuesta:** porque es accesible para JavaScript y vulnerable a XSS. El access
token en memoria y el refresh token en cookie `HttpOnly` reducen la superficie
de ataque.

---

### Bloque 7 — Restricciones en el frontend (2 min)

**Indicador:** IE3.3.3 / IE3.3.6

1. Comparar la barra de navegación de los tres roles.
2. Mostrar `ProtectedRoute` y la configuración de rutas en `App.jsx`.
3. Como CLIENTE, comprobar que:
   - no ve Usuarios, Clientes ni Panel;
   - solo puede cancelar pedidos pendientes;
   - sus proyectos son de solo lectura.
4. Como ADMIN, mostrar el CRUD de usuarios y la desactivación de cuentas.
5. Explicar que un usuario desactivado no puede iniciar sesión.

---

### Bloque 8 — Cierre (1 min)

**Indicadores:** todos.

Resumir:

- Backend conectado a base de datos con reglas de negocio.
- API REST CRUD documentada en Swagger.
- Integración mediante una capa de servicios mantenible.
- JWT con roles y refresh rotativo.
- Sesión persistente y segura.
- Restricciones en frontend reforzadas en backend.
- Pruebas automatizadas y verificación manual del flujo completo.

---

## Reparto sugerido para tres integrantes

| Integrante | Bloques | Enfoque |
| --- | --- | --- |
| Moisés Pontigo | 1, 2, 8 | Arquitectura, modelo de datos y lógica de negocio. |
| Matías Muñoz | 3, 4 | API REST, Swagger e integración frontend/backend. |
| Vicente Bahamondes | 5, 6, 7 | JWT, sesión, roles y restricciones de acceso. |

Cada integrante debe ensayar también los bloques de sus compañeros para
responder preguntas transversales.

---

## Preguntas frecuentes del docente

### ¿Dónde está la lógica de negocio?

En `service/` (`PedidoService`, `ComponenteService`, `ClienteService`,
`ProyectoService`, `UsuarioService`, `AuthService`, `DashboardService`). Los
controladores solo reciben DTOs y delegan.

### ¿Cómo garantizan la integridad del stock?

Dos capas:

1. Validación al crear la orden.
2. Bloqueo pesimista y descuento dentro de la transacción de aprobación.

Si el stock no alcanza, se lanza una excepción de negocio y la transacción se
revierte.

### ¿Cómo se protegen las contraseñas?

Con `BCryptPasswordEncoder`. La contraseña nunca se devuelve en las respuestas
ni se registra en logs.

### ¿Qué pasa si expira el access token?

El cliente HTTP recibe `401`, llama a `/api/auth/refresh`, obtiene un nuevo
access token y reintenta **una vez** la petición original. Si el refresh falla,
limpia la sesión y redirige al login.

### ¿Cómo detectan el reuso de un refresh token?

Cada refresh token se guarda como hash SHA-256 y se marca como revocado al
rotarlo. Si llega un token ya revocado, se revocan todos los tokens del usuario
y se fuerza un nuevo login.

### ¿Por qué H2 y no MySQL?

H2 en archivo simplifica la corrección local (no requiere instalar un motor).
El perfil `aws` y las variables de entorno permiten usar MySQL/RDS sin cambiar
el código.

### ¿Cómo probaron la integración?

- 22 pruebas MockMvc en el backend.
- Suite de Vitest en el frontend.
- Verificación manual del flujo completo: login → catálogo → carrito → orden →
  aprobación → descuento de stock → recarga de sesión → logout.

---

## Checklist antes de presentar

- [ ] Backend y frontend responden.
- [ ] Swagger abre y muestra todos los tags.
- [ ] Las tres cuentas demo inician sesión.
- [ ] El catálogo muestra 14 componentes.
- [ ] Existe al menos una orden pendiente para aprobar en vivo.
- [ ] La recarga de página mantiene la sesión.
- [ ] Las capturas del manual están disponibles.
- [ ] Los repositorios están públicos y actualizados.
- [ ] El equipo conoce las credenciales y la ubicación de cada archivo clave.

---

## Enlaces

- Frontend: <https://github.com/ImShazz/aerotech-avionics>
- Backend: <https://github.com/ImShazz/aerotech-backend>
- Documento de integración: [`DOCUMENTO_INTEGRACION.md`](DOCUMENTO_INTEGRACION.md)
- Manual de usuario: [`MANUAL_USUARIO.md`](MANUAL_USUARIO.md)
