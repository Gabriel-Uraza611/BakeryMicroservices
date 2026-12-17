# Bitácora del proyecto — BakeryMicroservices

Registro de los hitos del proyecto, pensado para entender qué hace la aplicación,
cómo se usa y en qué orden se ha construido. Los detalles técnicos de implementación
viven en `AGENTS.md` y en el código; aquí prima la visión funcional.

---

## Qué es la aplicación

Sistema de gestión para una panadería. Permite que los empleados registren y cobren
pedidos, y que el negocio consulte sus ventas, productos y sobrantes del día.

La aplicación se organiza en tres microservicios de negocio más un punto de entrada
único y un frontend:

- **users-service:** usuarios, roles, inicio de sesión y permisos.
- **catalog-service:** tipos de producto, productos y precios.
- **orders-service:** jornada, pedidos, ítems, sobrantes y estadísticas.
- **api-gateway:** puerta de entrada única para el frontend.
- **frontend:** interfaz web en React + Vite.

Cada servicio es dueño de su propia información y se apoya en PostgreSQL (Neon).
El cliente nunca calcula los precios finales: el backend es la fuente de verdad.

### Roles y flujo general de uso

1. **Inicio de sesión:** el empleado entra con su usuario y contraseña. El sistema
   valida las credenciales y entrega una credencial temporal (token JWT) que lo
   identifica y dice qué rol tiene.
2. **Según el rol:**
   - **ADMIN:** administra usuarios y roles, gestiona productos y precios, y consulta
     estadísticas y el comportamiento del negocio entre días.
   - **CASHIER:** atiende la caja. Trabaja únicamente con la jornada actual, crea
     pedidos, agrega productos, cobra en efectivo, cancela pedidos y registra
     sobrantes.
3. **Pedidos:** cada pedido nace abierto (`OPEN`), se puede modificar mientras no se
   pague, pasa a pagado (`PAID`) cuando el cliente paga en efectivo y puede terminar
   cancelado (`CANCELLED`). Existen tres tipos: local (`DINE_IN`, con número de mesa),
   para llevar (`TAKEAWAY`) y domicilio (`DELIVERY`, con costo de envío configurable).
4. **Jornada:** el día de trabajo se abre y se cierra desde la caja. El cierre exige
   escribir la frase de confirmación y, una vez cerrada la jornada, no se admiten
   pedidos nuevos en ella.
5. **Estadísticas:** solo cuentan los pedidos pagados; los cancelados dejan de sumar
   automáticamente.

---

## Hitos

### M0 — Base del proyecto

- Repositorio en GitHub con la estructura inicial del proyecto.
- Documentación del dominio, reglas de negocio, datos semilla, arquitectura y
  decisiones técnicas en `AGENTS.md`.
- Definición de la arquitectura: 3 microservicios de negocio, API Gateway y frontend
  React + Vite.
- Elección de la base de datos: PostgreSQL gestionado en Neon, con una base separada
  para cada microservicio (`users_db`, `catalog_db`, `orders_db`).
- Variables de entorno centralizadas: credenciales reales fuera del repositorio
  (`.env`) y plantilla de ejemplo en `.env.example`.
- Aclaración de que el despliegue con Docker se hará al final, cuando los servicios
  ya existan y estén probados.

### M1 — `users-service` completo

**Checkpoint:** tag `v0.1.0-users-service` sobre el commit `4d5a239`.

Es el primer microservicio funcional del proyecto. Provee la identidad de los
empleados y las reglas de quién puede hacer qué, por lo que se construyó antes que
los demás: los otros servicios dependerán de esta información para autorizar
operaciones.

#### Funcionalidades entregadas

- **Base de datos propia (`users_db`):**
  - Tabla de roles con `ADMIN` y `CASHIER`.
  - Tabla de usuarios con nombre, nombre de usuario único, contraseña cifrada
    (BCrypt), estado activo/inactivo y rol asignado.
  - Datos iniciales cargados: los dos roles y cinco usuarios de prueba, con sus
    contraseñas almacenadas de forma segura.
  - El esquema se valida contra la base al arrancar, para evitar desajustes entre el
    código y las tablas reales.

- **Inicio de sesión:**
  - `POST /api/auth/login` con usuario y contraseña.
  - Si las credenciales son correctas, responde con un token JWT y los datos básicos
    del usuario (incluido su rol).
  - Si el usuario no existe, está inactivo o la contraseña es incorrecta, responde
    con un error genérico, sin revelar cuál de las tres cosas falló.

- **Registro público:**
  - `POST /api/auth/register` permite crear un usuario nuevo sin estar autenticado.
  - Por seguridad, todo usuario registrado por esta vía siempre recibe el rol
    `CASHIER`; nunca puede autoasignarse `ADMIN`.

- **Gestión de usuarios (solo ADMIN):**
  - Listar todos los usuarios.
  - Consultar un usuario por id.
  - Crear un usuario indicando nombre, usuario, contraseña y rol.
  - Actualizar nombre, nombre de usuario, estado activo y rol. La contraseña no se
    modifica por esta vía.
  - Eliminar un usuario.
  - Validaciones: no se permiten nombres de usuario duplicados ni referencias a roles
    inexistentes.

- **Consulta de roles (solo ADMIN):**
  - Listar los roles disponibles y consultar un rol por id.

- **Seguridad de las rutas:**
  - Solo el inicio de sesión y el registro público están abiertos sin token.
  - Las rutas de usuarios y roles requieren estar autenticado y tener rol `ADMIN`.
  - Un `CASHIER` autenticado recibe acceso denegado si intenta administrar usuarios
    o roles.
  - Cada petición protegida valida la firma y vigencia del token; además comprueba
    que el usuario siga activo y toma su rol actual desde la base de datos.
  - Las peticiones sin token, con token inválido o expirado reciben `401`; las que no
    tienen permisos suficientes reciben `403`; ambas con una respuesta JSON clara.

- **Manejo ordenado de errores:**
  - `400` para datos inválidos o solicitudes mal formadas.
  - `404` cuando un usuario o rol no existe.
  - `409` cuando hay conflictos, como un nombre de usuario repetido.
  - `401` y `403` para problemas de autenticación y autorización.

- **Calidad y verificación:**
  - Pruebas unitarias para la generación/validación de tokens, el inicio de sesión,
    el registro y la actualización de usuarios sin alterar contraseñas.
  - Verificación de extremo a extremo contra la base real en Neon: login de ambos
    roles, accesos permitidos y denegados, registro público, cambio de datos, borrado
    de usuarios y rechazo de tokens inválidos.
  - Compilación y empaquetado del servicio sin errores.

#### Lo que todavía no incluye

- `catalog-service` y `orders-service`.
- El API Gateway y el frontend.
- El `Dockerfile` y la orquestación con `docker-compose`.
- El documento PDF final y las capturas de entrega.

### M2 — `catalog-service` completo

**Checkpoint:** tag `v0.2.0-catalog-service` sobre el commit `160c539`.

Es el servicio que administra el catálogo de la panadería: los tipos de producto, los
productos disponibles y sus precios actuales. `orders-service` lo consultará para
validar productos y obtener el precio vigente al registrar un pedido.

#### Funcionalidades entregadas

- **Base de datos propia (`catalog_db`):**
  - Tablas `product_types` y `products`, con relación de un tipo a muchos productos.
  - Nombre de tipo único y nombre de producto único a nivel global.
  - Precio del producto obligatorio y mayor que cero.
  - Sin columna de estado activo/inactivo: los productos existen mientras estén en el
    catálogo; los pedidos históricos conservarán su propio snapshot de nombre y precio.
  - Datos iniciales: 6 tipos de producto y 34 productos con precios en COP.

- **Gestión de tipos de producto (solo ADMIN):**
  - Listar y consultar tipos de producto.
  - Crear, actualizar y eliminar tipos.
  - Validaciones de nombre obligatorio, nombre duplicado y tipo inexistente.
  - No se permite eliminar un tipo que todavía tiene productos asociados.

- **Gestión de productos (solo ADMIN para escritura):**
  - Listar productos con filtros opcionales por `typeId` y búsqueda por nombre
    (`search`).
  - Consultar un producto por id.
  - Crear, actualizar y eliminar productos.
  - Validaciones de nombre único, tipo existente, precio positivo y producto
    inexistente.
  - Las respuestas incluyen el tipo del producto (`typeId`, `typeName`) sin exponer
    entidades JPA.

- **Seguridad JWT y autorización por rol:**
  - `catalog-service` valida los tokens emitidos por `users-service` usando una firma
    HS256 con el mismo `JWT_SECRET`; no consulta la base de usuarios.
  - `GET /api/product-types/**` y `GET /api/products/**` requieren un usuario
    autenticado, sea `ADMIN` o `CASHIER`.
  - Crear, actualizar y eliminar productos o tipos requiere rol `ADMIN`.
  - Peticiones sin token, con token inválido o expirado reciben `401`; peticiones sin
    permisos suficientes reciben `403`; ambas con respuesta JSON clara.
  - Configuración stateless: cada petición se autentica con su token.

- **Regla horaria de cambio de precios:**
  - El precio de un producto existente solo puede cambiarse fuera de la jornada
    laboral (`06:00–20:00` por defecto, zona `America/Bogota`), incluso por el `ADMIN`.
  - Un cambio de precio dentro de la jornada responde `409` y no modifica el producto.
  - Crear un producto con su precio inicial está permitido en cualquier horario.
  - Actualizar nombre o tipo sin cambiar el precio está permitido en cualquier horario.
  - El reloj y la ventana horaria son configurables (`JORNADA_START`,
    `JORNADA_END`, `TZ`) y se inyectan para permitir pruebas deterministas.

- **Manejo ordenado de errores:**
  - `400` para datos inválidos o solicitudes mal formadas.
  - `404` cuando un producto o tipo no existe.
  - `409` para conflictos de nombre, eliminación de tipo con productos o cambio de
    precio dentro de la jornada.
  - `401` y `403` para problemas de autenticación y autorización.

- **Calidad y verificación:**
  - Pruebas unitarias de servicios de productos y tipos, regla horaria y filtro JWT.
  - Verificación de extremo a extremo contra Neon y con tokens reales de
    `users-service`: lectura con ambos roles, escritura denegada a `CASHIER`, CRUD
    completo con `ADMIN`, filtros, errores `400/401/403/404/409` y cambio de precio
    bloqueado con jornada forzada.
  - Compilación y empaquetado del servicio sin errores.

#### Lo que todavía no incluye

- `orders-service`.
- El API Gateway y el frontend.
- El `Dockerfile` y la orquestación con `docker-compose`.
- El documento PDF final y las capturas de entrega.

---

## Flujo de construcción del hito M1

| Momento | Qué se hizo |
|---|---|
| 1.0 | Se creó la base de datos `users_db` en Neon con las tablas `roles` y `users`, los roles `ADMIN` y `CASHIER`, y los cinco usuarios iniciales con sus contraseñas cifradas. |
| 1.1 | Se montó el dominio y la persistencia del servicio: proyecto Spring Boot, entidades, repositorios, DTOs y configuración de la conexión con validación del esquema. |
| 1.2 | Se construyó la API REST de usuarios y roles: CRUD de usuarios, consulta de roles, validaciones, manejo de errores y almacenamiento de contraseñas con BCrypt. |
| 1.3 | Se implementaron el inicio de sesión, el registro público, los tokens JWT y la autorización por rol para proteger las rutas administrativas. |
| 1.4 | Se agregaron las pruebas unitarias, se verificó el flujo completo contra Neon y se publicó el checkpoint M1 con su tag. |

---

## Flujo de construcción del hito M2

| Momento | Qué se hizo |
|---|---|
| 2.0 | Se creó la base `catalog_db` en Neon con las tablas `product_types` y `products`, y se cargaron los 6 tipos y 34 productos iniciales. |
| 2.1 | Se montó el dominio y la persistencia: proyecto Spring Boot, entidades, repositorios, DTOs y configuración de la conexión con validación del esquema. |
| 2.2 | Se construyó la API REST de tipos de producto y productos, con filtros, validaciones, manejo de errores y pruebas de servicios. Se eliminó por completo el estado activo/inactivo de productos, incluida su columna en Neon. |
| 2.3 | Se agregó la seguridad JWT con autorización por rol, y la regla que impide cambiar precios dentro de la jornada laboral. |
| 2.4 | Se agregaron las pruebas unitarias, se verificó el flujo completo contra Neon con ambos roles y tokens reales, y se publicó el checkpoint M2 con su tag. |

---

## Checkpoints

| Hito | Tag | Commit | Estado |
|---|---|---|---|
| M0 — Base del proyecto | — | `0aed4c3` | Completado |
| M1 — `users-service` completo | `v0.1.0-users-service` | `4d5a239` | Completado |
| M2 — `catalog-service` completo | `v0.2.0-catalog-service` | `160c539` | Completado |

Los tags permiten volver a mirar o comparar el estado exacto del proyecto en cada
hito sin depender de la memoria de la rama `main`.
