# Manual de Usuario — Portal AeroTech Avionics

**Versión:** 1.0  
**Proyecto:** DSY1104 — Desarrollo Fullstack II  
**Última actualización:** noviembre de 2026

Este manual describe cómo usar el portal corporativo de AeroTech Avionics:
catálogo, carrito, órdenes de compra, proyectos y administración, según el rol
del usuario.

---

## Índice

1. [Requisitos y acceso](#1-requisitos-y-acceso)
2. [Inicio de sesión](#2-inicio-de-sesión)
3. [Catálogo público](#3-catálogo-público)
4. [Carrito y orden de compra](#4-carrito-y-orden-de-compra)
5. [Órdenes del cliente](#5-órdenes-del-cliente)
6. [Proyectos del cliente](#6-proyectos-del-cliente)
7. [Panel de administración](#7-panel-de-administración)
8. [Gestión de órdenes (staff)](#8-gestión-de-órdenes-staff)
9. [Gestión de componentes](#9-gestión-de-componentes)
10. [Gestión de clientes](#10-gestión-de-clientes)
11. [Gestión de proyectos](#11-gestión-de-proyectos)
12. [Gestión de usuarios](#12-gestión-de-usuarios)
13. [Cierre de sesión](#13-cierre-de-sesión)
14. [Preguntas frecuentes](#14-preguntas-frecuentes)

---

## 1. Requisitos y acceso

### Requisitos

- Navegador actualizado (Chrome, Edge o Firefox).
- Backend Spring Boot en ejecución en `http://localhost:8080`.
- Frontend en ejecución en `http://localhost:5173`.

### Credenciales de demostración

| Rol | Correo | Contraseña | Alcance |
| --- | --- | --- | --- |
| Administrador | `admin@aerotech.cl` | `Admin123!` | Todo el portal. |
| Vendedor | `vendedor@aerotech.cl` | `Vendedor123!` | Catálogo, clientes, proyectos y pedidos. |
| Cliente | `cliente@aerotech.cl` | `Cliente123!` | Catálogo, carrito, sus pedidos y proyectos. |

> El usuario cliente pertenece a la empresa **AeroSur Ingeniería**. Sus órdenes
> se asocian automáticamente a esa empresa.

---

## 2. Inicio de sesión

1. Abre `http://localhost:5173/login`.
2. Escribe tu correo corporativo y contraseña, o pulsa una de las **cuentas de
   demostración** para completar el formulario automáticamente.
3. Pulsa **Ingresar al portal**.

![Pantalla de inicio de sesión](docs/capturas/01-login.png)

### Comportamiento esperado

- **ADMIN y VENDEDOR** ingresan al panel `/admin`.
- **CLIENTE** ingresa directamente a sus órdenes (`/pedidos`).
- Si las credenciales son incorrectas, aparece un mensaje de error y no se
  crea sesión.
- Si ya tienes una sesión activa, el portal te redirige automáticamente.

### Persistencia de la sesión

Puedes recargar la página (F5) sin volver a escribir tus credenciales. El
portal renueva la sesión de forma silenciosa usando una cookie segura. Si la
sesión expiró o cerraste sesión, volverás al login.

![Catálogo con sesión iniciada](docs/capturas/07-catalogo-sesion.png)

---

## 3. Catálogo público

El catálogo es visible **sin iniciar sesión**.

1. Abre `http://localhost:5173/catalogo`.
2. Usa el buscador para filtrar por nombre, código o fabricante.
3. Selecciona una **categoría** para acotar los resultados.
4. Revisa precio, fabricante, estado y stock de cada componente.
5. Pulsa **Agregar** para sumar una unidad al carrito.

![Catálogo público](docs/capturas/02-catalogo-publico.png)

### Elementos de la tarjeta

| Elemento | Descripción |
| --- | --- |
| Código | SKU del componente, por ejemplo `INS-3002`. |
| Estado | Disponible, En mantenimiento, Agotado o Descontinuado. |
| Precio | Valor unitario en pesos chilenos (CLP). |
| Stock | Unidades disponibles. Se muestra en rojo si es crítico. |
| Agregar | Añade una unidad al carrito. Se deshabilita sin stock. |

### Reglas

- No se pueden agregar componentes agotados o descontinuados.
- La cantidad en el carrito nunca supera el stock mostrado.
- El contador del carrito se actualiza en la barra superior.
- El catálogo se pagina automáticamente (9 componentes por página).

---

## 4. Carrito y orden de compra

Para comprar debes haber iniciado sesión.

1. Agrega uno o más componentes desde el catálogo.
2. Pulsa **Ver orden de compra** o el ícono **Carrito**.
3. Ajusta cantidades con los botones **+** y **−**, o elimina con el basurero.
4. Revisa el resumen: subtotal, IVA 19% y total.
5. Agrega observaciones si lo necesitas (centro de costo, número de proyecto,
   requisitos de entrega).
6. Pulsa **Generar orden de compra**.

![Carrito y resumen de la orden](docs/capturas/04-carrito.png)

### Diferencias por rol

- **CLIENTE:** la orden se crea a nombre de su empresa. No debe elegir cliente.
- **ADMIN / VENDEDOR:** deben seleccionar la **empresa cliente** en el
  formulario.

### Resultado

El servidor:

1. Valida el stock de cada componente.
2. Congela el precio unitario.
3. Calcula subtotal, IVA y total.
4. Genera un número de orden `PO-AAAA-NNNN`.
5. Responde con la orden creada en estado **Pendiente**.

La pantalla de confirmación muestra el número de orden y los totales
recalculados por el servidor. El carrito se vacía automáticamente.

> Si el stock cambió mientras preparabas la orden, el servidor rechaza la
> operación y muestra un mensaje. Ajusta las cantidades e inténtalo de nuevo.

---

## 5. Órdenes del cliente

Abre **PEDIDOS** en la barra superior o visita `/pedidos`.

![Órdenes del cliente](docs/capturas/03-pedidos-cliente.png)

### Qué puedes hacer

- Ver todas las órdenes de tu empresa.
- Filtrar por estado.
- Buscar por número de orden.
- Pulsar **Ver detalle** para revisar componentes, cantidades, precios y
  totales.
- **Cancelar** una orden mientras esté en estado **Pendiente**.

### Estados de una orden

| Estado | Significado |
| --- | --- |
| Pendiente | Recién creada, esperando revisión comercial. |
| Aprobado | Aprobada por el equipo; el stock ya fue reservado. |
| Enviado | Despachada al cliente. |
| Entregado | Recibida por el cliente. |
| Rechazado | Rechazada por el equipo comercial. |
| Cancelado | Anulada por el cliente o el equipo. |

El cliente **no** puede aprobar, rechazar, enviar ni entregar órdenes. Esas
acciones son exclusivas del equipo interno.

---

## 6. Proyectos del cliente

Abre **PROYECTOS** en la barra superior o visita `/proyectos`.

![Proyectos del cliente](docs/capturas/05-proyectos-cliente.png)

El cliente ve únicamente los proyectos de su empresa, con:

- Nombre y descripción.
- Estado: Planificación, En ejecución, Finalizado o Cancelado.
- Presupuesto.
- Fechas de inicio y entrega.

La vista es de **solo lectura**: no se muestran botones de creación, edición ni
eliminación.

### Acceso restringido

Si un cliente intenta abrir una ruta interna como `/admin`, el portal muestra
una pantalla de acceso restringido. Esto ocurre porque su rol no tiene permisos.

![Acceso restringido para cliente](docs/capturas/06-acceso-denegado.png)

---

## 7. Panel de administración

Disponible para **ADMIN** y **VENDEDOR** en `/admin`.

![Panel de administración](docs/capturas/08-dashboard-admin.png)

### Indicadores (KPIs)

| Indicador | Descripción |
| --- | --- |
| Clientes corporativos | Empresas compradoras registradas. |
| Componentes en catálogo | SKUs disponibles para venta. |
| Stock crítico | Componentes en o bajo el stock mínimo. |
| Pedidos pendientes | Órdenes esperando aprobación. |
| Ventas del mes | Monto de órdenes aprobadas, enviadas o entregadas. |
| Proyectos activos | Programas en planificación o ejecución. |

### Accesos rápidos

- **Ver pedidos:** gestión de órdenes.
- **Ver proyectos:** administración de proyectos.
- **Ver clientes:** empresas compradoras.
- **Administrar catálogo:** componentes.
- **Administrar usuarios:** solo visible para ADMIN.
- **Ir al catálogo:** vista pública de compra.

> El **VENDEDOR** no ve el acceso a usuarios ni puede abrir `/admin/usuarios`.

---

## 8. Gestión de órdenes (staff)

Abre **PEDIDOS** y localiza la orden por número, cliente o estado.

![Gestión de órdenes](docs/capturas/09-pedidos-admin.png)

### Acciones disponibles

| Estado actual | Acciones |
| --- | --- |
| Pendiente | Aprobar, Rechazar, Cancelar. |
| Aprobado | Marcar enviado, Cancelar. |
| Enviado | Marcar entregado. |
| Entregado / Rechazado / Cancelado | Sin acciones. |

### Aprobar una orden

1. Pulsa **Aprobar**.
2. Confirma la acción en el diálogo.
3. El sistema descuenta el stock de cada componente.
4. La orden pasa a **Aprobado**.

### Rechazar o cancelar

1. Pulsa **Rechazar** o **Cancelar**.
2. Escribe un motivo (opcional).
3. Confirma.
4. Si la orden estaba aprobada, el stock se repone.

### Ver detalle

Pulsa **Ver detalle** para desplegar la tabla de componentes con:

- Código y nombre.
- Cantidad.
- Precio unitario congelado.
- Subtotal por línea.
- Subtotal general, IVA y total.

> Si intentas una transición no permitida, el servidor responde con un error y
> la orden no cambia de estado.

---

## 9. Gestión de componentes

Ruta: `/admin/componentes` (ADMIN y VENDEDOR).

![Gestión de componentes](docs/capturas/10-componentes.png)

### Buscar y filtrar

Puedes combinar:

- Texto libre (nombre, código o fabricante).
- Categoría.
- Estado.

Pulsa **Limpiar filtros** para restablecer la búsqueda.

### Registrar un componente

1. Pulsa **+ Registrar componente**.
2. Completa:
   - **Código:** identificador único, por ejemplo `NAV-1003`.
   - **Nombre:** descripción corta.
   - **Categoría:** Navegación, Comunicaciones, Instrumentación, UAV,
     Conectividad o Defensa.
   - **Fabricante.**
   - **Estado:** Disponible, En mantenimiento, Agotado o Descontinuado.
   - **Descripción.**
   - **Precio unitario (CLP):** mayor que cero.
   - **Stock disponible:** entero mayor o igual a cero.
   - **Stock mínimo:** umbral para alertas de stock crítico.
3. Pulsa **Registrar componente**.

### Editar

Pulsa **Editar** en la fila correspondiente, modifica los campos y guarda.

### Eliminar

Pulsa **Eliminar** y confirma. Si el componente participa en pedidos, el
sistema no permite eliminarlo; en ese caso, edítalo y marca el estado
**Descontinuado**.

### Validaciones

- Código y nombre son obligatorios.
- El código no puede repetirse.
- El precio debe ser mayor que cero.
- El stock y el stock mínimo deben ser enteros no negativos.

---

## 10. Gestión de clientes

Ruta: `/clientes` (ADMIN y VENDEDOR).

![Gestión de clientes](docs/capturas/11-clientes.png)

### Registrar un cliente

1. Pulsa **+ Nuevo cliente**.
2. Completa empresa, contacto, correo, teléfono, país y estado.
3. Pulsa **Guardar cliente**.

### Editar

Pulsa **Editar**, actualiza los datos y guarda.

### Eliminar

Pulsa **Eliminar** y confirma. No se puede eliminar un cliente con pedidos,
proyectos o usuarios asociados. Para deshabilitarlo sin perder historial,
cámbialo a estado **Inactivo**.

### Buscar

Usa el campo de búsqueda para filtrar por empresa, contacto o correo.

---

## 11. Gestión de proyectos

Ruta interna: `/admin/proyectos` (ADMIN y VENDEDOR).

![Gestión de proyectos](docs/capturas/12-proyectos-admin.png)

### Registrar un proyecto

1. Pulsa **+ Nuevo proyecto**.
2. Completa:
   - Nombre del proyecto.
   - Empresa cliente.
   - Descripción.
   - Estado.
   - Presupuesto (opcional).
   - Fecha de inicio y fecha de entrega (opcionales).
3. Pulsa **Guardar proyecto**.

### Validaciones

- El nombre es obligatorio.
- Debe seleccionarse una empresa cliente.
- La fecha de entrega no puede ser anterior a la fecha de inicio.

### Editar y eliminar

Usa los botones **Editar** y **Eliminar** de cada fila. Al eliminar, confirma la
acción en el diálogo.

---

## 12. Gestión de usuarios

Ruta: `/admin/usuarios` (solo **ADMIN**).

![Gestión de usuarios](docs/capturas/13-usuarios.png)

### Crear un usuario

1. Pulsa **+ Nuevo usuario**.
2. Completa:
   - Nombre completo.
   - Correo corporativo (único).
   - Rol: Administrador, Vendedor o Cliente.
   - Empresa: obligatoria si el rol es Cliente.
   - Contraseña: mínimo 8 caracteres.
3. Pulsa **Guardar usuario**.

### Editar un usuario

1. Pulsa **Editar**.
2. Modifica los datos.
3. La contraseña es opcional: si la dejas vacía, se conserva la actual.
4. Puedes marcar o desmarcar **Cuenta activa**.
5. Guarda los cambios.

### Desactivar

Pulsa **Desactivar** y confirma. La cuenta no se elimina: se conserva el
historial de pedidos y la auditoría. Un usuario desactivado no puede iniciar
sesión.

### Reglas

- No puedes desactivar tu propia cuenta.
- El correo debe ser único.
- Un usuario con rol Cliente debe estar vinculado a una empresa.
- Solo el ADMIN puede acceder a esta sección.

---

## 13. Cierre de sesión

1. Localiza tu nombre y rol en la barra superior.
2. Pulsa el botón con el ícono de salida (⏻).
3. El portal revoca la sesión en el servidor, elimina la cookie y te lleva al
   login.

Después del cierre de sesión, las rutas protegidas ya no son accesibles hasta
volver a iniciar sesión.

---

## 14. Preguntas frecuentes

### ¿Por qué no veo el menú Usuarios?

Solo el rol **ADMIN** puede administrar usuarios. Si eres VENDEDOR o CLIENTE, el
enlace no se muestra y la ruta responde con acceso restringido.

### ¿Por qué desapareció mi sesión al recargar?

La sesión debería mantenerse. Si vuelves al login, puede que el refresh token
haya expirado (7 días), que hayas cerrado sesión antes o que el backend no esté
disponible. Vuelve a iniciar sesión.

### ¿Por qué no puedo agregar un componente?

Revisa el estado y el stock. Los componentes agotados, descontinuados o sin
stock no se pueden agregar.

### ¿Por qué falló mi orden si el carrito mostraba stock?

El stock puede cambiar entre la consulta y la confirmación. El servidor vuelve a
validar y rechaza la operación si ya no alcanza. Actualiza el catálogo y ajusta
la cantidad.

### ¿Puedo eliminar un cliente o componente con historial?

No. El sistema protege la integridad referencial. Usa el estado **Inactivo** o
**Descontinuado** para ocultarlo sin perder historial.

### ¿Dónde veo la documentación de la API?

En <http://localhost:8080/swagger-ui.html>. Desde ahí puedes probar los
endpoints con el botón **Authorize** usando un access token.

![Swagger UI](docs/capturas/14-swagger.png)

---

## Soporte

- Frontend: <https://github.com/ImShazz/aerotech-avionics>
- Backend: <https://github.com/ImShazz/aerotech-backend>
- Documento técnico: [`DOCUMENTO_INTEGRACION.md`](DOCUMENTO_INTEGRACION.md)
