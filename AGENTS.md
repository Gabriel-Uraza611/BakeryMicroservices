# AGENTS.md — BakeryMicroservices

Sistema de gestión para una panadería. Proyecto final de **Desarrollo de Software III**
Este archivo es la fuente de contexto para cualquier sesión
futura de trabajo: contiene el dominio, la arquitectura acordada, los datos semilla y
las reglas de trabajo.

---
## 1. Dominio y reglas de negocio (idea de negocio)

### 1.1 Propósito
Aplicación para que los empleados registren pedidos y para que la panadería pueda
consultar las ventas, revisar el inventario (sobrantes) y conocer cómo se comporta el
negocio a lo largo del tiempo.

### 1.2 Usuarios y roles
- **CAJERO (`CASHIER` en código):** registra y administra los pedidos durante la jornada.
  Trabaja solo en la jornada actual; no puede elegir otros días desde la interfaz de caja.
  No ve estadísticas ni cambia precios.
- **ADMIN (`ADMIN`):** administra usuarios, productos/tipos y precios; consulta
  estadísticas y navega entre días. También puede operar la caja, los pedidos, los
  sobrantes y el cierre de jornada cuando lo necesite, usando las mismas reglas que el
  cajero. El panel de administración tendrá secciones de pedidos, inventario,
  estadísticas y usuarios.

### 1.3 Gestión de pedidos
1. El cajero crea un pedido desde la interfaz de caja.
2. Añade productos y cantidades. La interfaz permite **filtrar por tipo de producto**,
   buscar productos y aumentar/disminuir cantidades.
3. El sistema calcula el total a partir de los productos y sus precios.
4. El pedido queda abierto y puede modificarse mientras no se haya pagado.
5. Cuando el cliente paga (solo en efectivo), el pedido queda cerrado (`PAID`). Si
   después solicita otros productos, se registra un pedido nuevo.
6. El cajero puede registrar varios pedidos abiertos a la vez.
7. **Estados de un pedido: únicamente `OPEN`, `PAID`, `CANCELLED`** (abierto, pagado,
   cancelado).
   - `OPEN` abarca todo el tiempo desde que se pidió hasta que se paga.
   - `PAID` cuando el cliente paga.
   - `CANCELLED` cuando el cliente se arrepiente o no quiere comprar (antes o después de
     pagar).
8. **Tipos de pedido:** `DINE_IN` (local, requiere número de mesa), `TAKEAWAY` (para
   llevar) y `DELIVERY` (domicilio). A domicilio se suma un **costo fijo configurable
   (6.000 por defecto)**.
9. **Regla de mesa:** una mesa solo puede tener un pedido `OPEN` a la vez mientras esté
   ocupada con esa cuenta. Todo lo que se pida para esa mesa se agrega al mismo pedido;
   solo se genera otro pedido para la mesa cuando cambia de cliente (es decir, cuando el
   anterior se cerró/pagó o canceló). Pedidos para llevar, a domicilio o de alguien que
   compra justo antes de marcharse se registran a nombre de **"Particular"** (sin mesa).
10. **Cancelación:** si el cliente no quiere comprar o se arrepiente después de pagar, el
    cajero marca el pedido como `CANCELLED`. Automáticamente ese pedido deja de contar en
    las estadísticas/fondo del día (las estadísticas solo cuentan `PAID`, por lo que el
    descuento es automático).
11. **Precio de producto:** solo el `ADMIN` puede cambiarlo, y solo **fuera del horario de
    la jornada** (06:00–20:00 por defecto; fuera de ese rango).
12. Todos los pagos son en efectivo.

### 1.4 Productos y tipos de producto
Cada producto tiene: identificador único, nombre, precio y un **tipo** (tabla
`product_types`). Los tipos definitivos son los del seed:

- `parva` — pandebono, churro, almohabana, buñuelo, empanada, rosca, croissant,
  dedo de queso, arepa con queso, pan de yuca
- `desayunos` — omelet, perico, huevos rancheros
- `jugos` — lulo, maracuya, piña, mango, fresa, mora
- `limonadas` — normal, de coco, con aguapanela
- `otras bebidas` — cerveza, milo, cafe, chocolate
- `pan` — baguette, campesino, aliñado, queso, blandito, integral, de la abuela, chocha

Los productos no tienen estado activo/inactivo: se asume que todos están siempre
disponibles para la venta mientras existan en el catálogo. Si un producto deja de
ofrecerse, se elimina del catálogo; los pedidos históricos no se afectan porque
guardan su propio snapshot de nombre y precio.


### 1.5 Jornada (`WORKDAY` en código)
- **Acceso del cajero:** solo puede iniciar sesión desde las 06:00. Antes de esa hora
  el login se rechaza con `403` y el mensaje **"Tendrás acceso a las 6:00am"**, sin
  emitir token. El frontend muestra ese mensaje en el mismo lugar donde muestra el error
  de contraseña incorrecta.
- **Inicio automático para cajero:** al iniciar sesión después de las 06:00, si la
  jornada de hoy no existe, el frontend llama automáticamente a
  `POST /api/workdays/current/start` y la crea abierta. Si ya está abierta, entra a la
  misma jornada. No se muestra un botón de inicio al cajero.
- **Cierre y salida automática:** al cerrar la jornada, el cajero se desloguea
  automáticamente y no puede volver a iniciar sesión ese día; el login se rechaza con
  `403` y el mensaje **"Espera hasta la siguiente jornada"**. Al día siguiente, antes de
  las 06:00, el mensaje cambia a **"Tendrás acceso a las 6:00am"**; desde las 06:00 el
  login se permite y el frontend inicia la nueva jornada.
- **Acceso del admin:** puede iniciar sesión a cualquier hora, pero el módulo de caja
  del panel lateral permanece bloqueado hasta las 06:00. Al hacer clic desde las 06:00,
  si la jornada de hoy no existe, aparece la ventana emergente **"Iniciar jornada"**;
  si ya está abierta, entra directamente; si está cerrada, no puede entrar.
- **Expulsión del módulo de caja:** cuando la jornada se cierra (por cajero o admin),
  cualquier usuario que esté dentro del módulo de caja es sacado automáticamente; el
  cajero se desloguea y el admin vuelve a su panel con un aviso.
- **Implementación:** estas reglas se calculan y aplican en `orders-service` con el
  reloj del sistema y se reflejan en el frontend mediante polling. `orders-service`
  expone `GET /api/workdays/login-access` (público, de solo lectura) con el estado de
  acceso del día. Después de validar usuario y contraseña, `users-service` consulta ese
  endpoint solo cuando el rol es `CASHIER`; si la respuesta es denegada, responde `403`
  con el mensaje correspondiente y no emite token. Si `orders-service` no está
  disponible, el login de cajero falla con error y no se permite el acceso. El login de
  `ADMIN` no consulta ese endpoint. Las operaciones de caja siguen validando en
  `orders-service` que exista una jornada abierta.
- La jornada se crea para la fecha actual, no para una fecha enviada por el usuario.
  Solo puede existir una por día; una jornada cerrada no se reabre el mismo día.
- Botón **"Cerrar jornada"** en la interfaz.
- Al pulsarlo se abre un modal de confirmación que pide escribir exactamente
  **`CERRAR JORNADA`** para confirmar. Esa frase es la clave/código de confirmación.
- El cierre solo se habilita después de la hora estipulada de cierre (20:00 por defecto)
  y exige que **no quede ningún pedido `OPEN`**: todos deben estar `PAID` o `CANCELLED`.
  Si hay pedidos abiertos, el cierre se rechaza y la interfaz muestra la advertencia.
- Al cerrar la jornada no se admiten pedidos nuevos en ella ni cambios de estado de
  pedidos. Las operaciones sobre el estado de un pedido (`PAID`, `CANCELLED`) solo se
  permiten dentro de la jornada abierta correspondiente; ni siquiera el `ADMIN` puede
  modificar el pasado de una jornada cerrada.
- Horario de jornada configurable: `06:00`–`20:00`.
- Zona horaria: `America/Bogota`. La fecha/hora actual se toma del reloj del sistema
  (`LocalDateTime.now()` / `LocalTime.now()`), con `TZ=America/Bogota` en los contenedores.

### 1.6 Interfaz de caja
- La caja muestra los pedidos de la jornada como tarjetas/notas en vista general,
  organizadas en una cuadrícula que crece y permite desplazamiento vertical.
- El cajero entra directo a la caja: la jornada se inicia automáticamente al iniciar
  sesión después de las 06:00. El admin ve el módulo de caja bloqueado hasta las 06:00
  y, si no hay jornada, al entrar se le ofrece la ventana **"Iniciar jornada"**.
- Cada tarjeta muestra información resumida, incluido el total del pedido.
- Al abrir una tarjeta se consultan sus detalles.
- Botón «+ Pedido» para iniciar un pedido nuevo.
- Los pedidos se distinguen visualmente por tipo: local, para llevar o domicilio.
- La vista general puede ordenar por total, de mayor a menor.
- La fecha y la hora se asignan automáticamente.
- El cajero trabaja en la jornada actual y no elige otros días.
- Al crear pedido: filtro por tipo de producto, búsqueda y ajuste de cantidades.
- La vista de pedidos se actualiza periódicamente por polling mientras está abierta, para
  que la caja y el panel de administración vean el mismo estado sin WebSockets.
- El panel de administración incluye las secciones de pedidos (jornada actual),
  inventario (productos y precios), estadísticas y administración de usuarios.

### 1.7 Estadísticas (solo `ADMIN`)
- Cantidad total de productos vendidos.
- Unidades vendidas por producto.
- Productos más y menos vendidos.
- Frecuencia de productos repetidos entre pedidos: para cada producto, en cuántos
  pedidos `PAID` distintos aparece y cuántas unidades suma. Se agrupa por producto, no
  por tipo.
- Comparaciones de ventas entre días y consulta histórica por fecha de jornada.
- Cantidad de pedidos por franjas horarias (horas de mayor actividad).
- Las estadísticas solo cuentan pedidos `PAID`; los `CANCELLED` se descuentan solos.
- El cajero no tiene acceso a esta sección; el admin la consulta desde su panel y puede
  navegar por el calendario de jornadas guardadas.

### 1.8 Sobrantes
- El cajero (o el encargado al final del día) registra los **sobrantes manualmente** al
  final del día, ligados a la jornada. Forman parte de la revisión diaria del negocio.

### 1.9 Fuera de alcance
- Registro de producción y cálculo automático de consumo de materias primas.
- Inventario de materias primas / movimientos de stock / recetas.
- Pasarelas de pago distintas a efectivo.

---

## 2. Arquitectura acordada

### 2.1 Microservicios (3 de negocio + gateway + frontend)
| Componente | Responsabilidad | Base de datos | Tablas |
|---|---|---|---|
| `users-service` | Autenticación JWT y roles `ADMIN`/`CASHIER` | `users_db` | `roles`, `users` |
| `catalog-service` | Tipos de producto, productos y precios | `catalog_db` | `product_types`, `products` |
| `orders-service` | Jornada, pedidos, ítems, mesas, cancelaciones, sobrantes y estadísticas | `orders_db` | `workdays`, `orders`, `order_items`, `leftovers` |
| `api-gateway` | Punto de entrada único (no cuenta como microservicio de negocio) | — | — |
| `frontend` | React + Vite: login, caja, productos, estadísticas, sobrantes | — | — |

### 2.2 Regla de propiedad de datos
- Cada microservicio es dueño de su base de datos lógica.
- **Opción A confirmada (solo Neon):** las 3 bases viven en el proyecto gestionado de
  Neon llamado `Bakery`, branch `production`: `users_db`, `catalog_db` y `orders_db`.
  No se levantan contenedores PostgreSQL locales en `docker-compose`; los servicios se
  conectan a Neon por variables de entorno. Credenciales reales solo en `.env`
  (ignorado por git); `.env.example` contiene placeholders.
- Conexión a Neon por JDBC con `sslmode=require`; host, puerto, usuario y contraseña se
  toman de variables `USERS_DB_*`, `CATALOG_DB_*` y `ORDERS_DB_*`.
- Ningún servicio consulta tablas de otro servicio ni existen FK entre bases de datos
  distintas.
- `orders-service` guarda `product_id` y `cashier_id` como identificadores externos (sin
  FK) y copia en `order_items` un snapshot de `product_name`, `type_name` y `unit_price`
  para conservar historial y calcular estadísticas sin depender de `catalog-service`.
- Comunicación HTTP entre servicios:
  - `orders-service` → `catalog-service` al crear un pedido/ítem, para validar que el
    producto exista y obtener su precio vigente.
  - `users-service` → `orders-service` (`GET /api/workdays/login-access`) al iniciar
    sesión un `CASHIER`, para decidir si el login se permite según la jornada.
  El frontend nunca fija el precio final; el total se calcula en backend.
- **Cálculo de totales en un solo lugar:** en `orders-service`, una única función/servicio
  calcula `subtotal = quantity * unit_price` por ítem y
  `total = sum(subtotals) + delivery_fee` del pedido. Los campos se persisten como
  redundancia aceptada (historial/rendimiento), pero nunca se recalculan desde el
  frontend ni en varios sitios; se actualizan en la misma transacción que modifica ítems.
- **Historial de precios:** no se guarda historial de cambios de precio por producto en
  `catalog-service` (no es requerido). Los pedidos ya conservan el precio vendido en el
  snapshot de `order_items`; si en el futuro se necesita auditoría de cambios del
  catálogo, se añade aparte.

### 2.3 Comunicación y seguridad
- `users-service` emite JWT firmado en el login con el rol como claim.
- Los servicios protegidos validan firma/expiración y autorizan por rol:
  - `ADMIN`: estadísticas, gestión de usuarios, CRUD de productos/tipos, cambio de
    precio y también operación de caja/pedidos/sobrantes/cierre de jornada.
  - `CASHIER`: caja/pedidos, sobrantes y cierre de jornada; sin acceso a estadísticas
    ni a la administración de usuarios.
- Contraseñas con BCrypt (`PasswordEncoder`); nunca se devuelve el hash en respuestas.
- El seed inserta hashes BCrypt (no texto plano).
- `api-gateway` enruta por prefijo hacia cada servicio; el frontend solo conoce el gateway.
- CORS configurado para el origen del frontend.
- **Idioma del código:** todo el código y el esquema (entidades, tablas, columnas, enums,
  clases, campos, endpoints, DTOs, variables, commits, comentarios de código) se escribe
  **en inglés**. Las explicaciones al usuario y la documentación se mantienen en español.
  Los textos de UI en español (por ejemplo el valor `"Particular"` del label) son datos
  de negocio, no nombres de código.

### 2.4 Puertos y rutas (Borrador de Paso 0 — se ajusta al generar cada servicio)
- Host: `frontend` 5173 (dev) / 3000→80 (contenedor), `api-gateway` 8080.
- Internos (red Docker): `users-service` 8081, `catalog-service` 8082,
  `orders-service` 8083. Las bases de datos son externas en Neon (puerto 5432 vía
  variables de entorno).
- Rutas del gateway:
  - `/api/auth/**`, `/api/users/**`, `/api/roles/**` → `users-service`
  - `/api/product-types/**`, `/api/products/**` → `catalog-service`
  - `/api/workdays/**`, `/api/orders/**`, `/api/leftovers/**`, `/api/stats/**` → `orders-service`

### 2.5 Modelo de datos (borrador que se concreta en cada servicio)

**users-service (`users_db`)**

```mermaid
erDiagram
    ROLES {
        bigint id PK
        varchar name "ADMIN | CASHIER, unique"
    }
    USERS {
        bigint id PK
        varchar name
        varchar username "unique; login"
        varchar password_hash "BCrypt"
        boolean active
        bigint role_id FK
    }
    ROLES ||--o{ USERS : "assigned to"
```

Nota: no se almacena `email`. El login es con `username`; si la UI necesita mostrar un
correo se deriva como `<username>@bakery`.

**catalog-service (`catalog_db`)**

```mermaid
erDiagram
    PRODUCT_TYPES {
        bigint id PK
        varchar name "unique"
    }
    PRODUCTS {
        bigint id PK
        varchar name
        numeric price "current price"
        bigint type_id FK
    }
    PRODUCT_TYPES ||--o{ PRODUCTS : "classifies"
```

**orders-service (`orders_db`)**

```mermaid
erDiagram
    WORKDAYS {
        bigint id PK
        date date "unique per day"
        timestamp opened_at
        timestamp closed_at "nullable"
        bigint closed_by "external users-service id (no FK)"
        varchar state "OPEN | CLOSED"
    }
    ORDERS {
        bigint id PK
        bigint workday_id FK
        bigint cashier_id "external users-service id (no FK)"
        varchar order_type "DINE_IN | TAKEAWAY | DELIVERY"
        int table_number "nullable; required when DINE_IN"
        varchar customer_label "NULL for DINE_IN; 'Particular' for TAKEAWAY/DELIVERY"
        varchar state "OPEN | PAID | CANCELLED"
        numeric delivery_fee "configured fee for DELIVERY, 0 otherwise"
        numeric total "sum(subtotals) + delivery_fee"
        timestamp created_at
        timestamp paid_at "nullable; set only in PAID"
        timestamp cancelled_at "nullable; set only in CANCELLED"
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint product_id "external catalog-service id (no FK)"
        varchar product_name "snapshot"
        varchar type_name "snapshot"
        int quantity
        numeric unit_price "snapshot"
        numeric subtotal "quantity * unit_price"
    }
    LEFTOVERS {
        bigint id PK
        bigint workday_id FK
        bigint product_id "external catalog-service id (no FK)"
        varchar product_name "snapshot"
        int quantity
        varchar note "nullable"
    }
    WORKDAYS ||--o{ ORDERS : "contains"
    ORDERS ||--|{ ORDER_ITEMS : "has"
    WORKDAYS ||--o{ LEFTOVERS : "records"
```

Notas sobre campos y reglas:
- `orders.cashier_id` y `workdays.closed_by` son el `id` del usuario autenticado en
  `users-service` (viene en el JWT), guardado como id externo sin FK por pertenecer a otra
  base de datos. Sirven para trazabilidad (quién registró el pedido y quién cerró la
  jornada).
- `customer_label`: en `DINE_IN` es `NULL` (la mesa está en `table_number`); en
  `TAKEAWAY` y `DELIVERY` es `"Particular"` según la regla de negocio.
- `delivery_fee`: valor tomado de configuración (`DELIVERY_FEE`, 6.000 por defecto) y
  copiado al pedido en creación para conservar el historial; solo aplica a `DELIVERY`.
- `subtotal` y `total`: se calculan en un único lugar del backend (ver 2.2).
- `paid_at` / `cancelled_at`: se rigen por el `state`. En `CANCELLED`, `cancelled_at` es
  obligatorio y `paid_at` conserva el momento del pago si el arrepentimiento fue después
  de pagar (puede ser `NULL` si se canceló antes de pagar).
- Los snapshots (`product_name`, `type_name`, `unit_price`) permiten historial y
  estadísticas locales sin consultar la BD de `catalog-service`.

### 2.5.1 Restricciones de integridad (se aplican en `init.sql` / migraciones, no solo en la app)

- `orders`:
  - `CHECK` de `state IN ('OPEN','PAID','CANCELLED')`.
  - `CHECK`: `DINE_IN` ⇒ `table_number IS NOT NULL`; `TAKEAWAY`/`DELIVERY` ⇒
    `table_number IS NULL`.
  - `CHECK`: `delivery_fee > 0` solo si `order_type = 'DELIVERY'`; en los demás casos
    `delivery_fee = 0`. (El monto configurable se valida en aplicación/config, el CHECK
    solo exige la semántica.)
  - `CHECK` de auditoría de estados:
    `OPEN` ⇒ `paid_at IS NULL AND cancelled_at IS NULL`;
    `PAID` ⇒ `paid_at IS NOT NULL AND cancelled_at IS NULL`;
    `CANCELLED` ⇒ `cancelled_at IS NOT NULL`.
  - Índice único parcial: solo un pedido `OPEN` por `table_number` para `DINE_IN`
    (regla de mesa).
- `order_items`:
  - `CHECK` `quantity > 0`, `unit_price >= 0`, `subtotal > 0`.
- `workdays`:
  - `date` único; como máximo una jornada en estado `OPEN`.
  - `CHECK` de estado: `OPEN` ⇒ `closed_at IS NULL AND closed_by IS NULL`;
    `CLOSED` ⇒ `closed_at IS NOT NULL AND closed_by IS NOT NULL`.
- `leftovers`:
  - `UNIQUE (workday_id, product_id)` (no registrar dos veces el mismo producto en una
    jornada).
  - `CHECK` `quantity > 0`.
- `products`: `CHECK` `price > 0`; `product_types.name` único; `products.name` único
  global (confirmado). Sin columna `active`: los productos siempre están disponibles.
- `users`: `username` único; `roles.name` único.

### 2.6 Endpoints previstos (MVP; se concretan por servicio)
- **users:** `POST /api/auth/login`, `POST /api/auth/register`, CRUD `/api/users`,
  `GET /api/roles`.
- **catalog:** CRUD `/api/product-types`, CRUD `/api/products`
  (`GET /api/products?typeId=&search=`).
- **orders:** `GET/POST /api/orders`, `GET /api/orders/{id}`,
  `POST /api/orders/{id}/items`, `PUT/PATCH/DELETE
  /api/orders/{orderId}/items/{itemId}`, `PATCH /api/orders/{id}/pay`,
  `PATCH /api/orders/{id}/cancel`,
  `GET /api/orders?workdayId=&state=&sort=total,desc`,
  `GET /api/workdays/current`, `GET /api/workdays/access`,
  `POST /api/workdays/current/start`, `POST /api/workdays/current/close`,
  CRUD/listado `/api/leftovers`, endpoints `/api/stats/**` (solo `ADMIN`).

---

## 3. Datos semilla (registro)

El archivo `seedData` original se registra aquí y luego se elimina del repo. Los
`INSERT` de los scripts init guardarán las contraseñas como **hash BCrypt**, nunca en
texto plano; las contraseñas de abajo son credenciales de prueba académicas.

### 3.1 Usuarios
Login con `username`. Si la UI muestra correo: `<username>@bakery` (no se almacena en BD).

| Rol (BD) | Username | Password (prueba) |
|---|---|---|
| `ADMIN` | `JesuCristo` | `YoSoyElSalvador` |
| `CASHIER` | `PedroElCasado` | `CortareOrejas123` |
| `CASHIER` | `JuanElAmado` | `EnElPrincipioOmg` |
| `ADMIN` | `PablitoElBasado` | `LaTumbaEstaVacia` |
| `CASHIER` | `TomasitoElIncredulito` | `VerParaCreer` |

### 3.2 Tipos de producto y productos con precio
Precios asignados dentro de los rangos acordados: parva 2.000–5.000; desayunos
9.000–12.000; bebidas y panes 4.000–8.000. Todos los productos están siempre disponibles.

| Tipo | Producto | Precio (COP) |
|---|---|---|
| parva | pandebono | 2500 |
| parva | churro | 2500 |
| parva | almohabana | 2500 |
| parva | buñuelo | 2000 |
| parva | empanada | 3000 |
| parva | rosca | 3500 |
| parva | croissant | 3500 |
| parva | dedo de queso | 3000 |
| parva | arepa con queso | 3500 |
| parva | pan de yuca | 2500 |
| desayunos | omelet | 10000 |
| desayunos | perico | 9000 |
| desayunos | huevos rancheros | 11000 |
| jugos | lulo | 5000 |
| jugos | maracuya | 5000 |
| jugos | piña | 5000 |
| jugos | mango | 5000 |
| jugos | fresa | 5500 |
| jugos | mora | 5000 |
| limonadas | normal | 4000 |
| limonadas | de coco | 6000 |
| limonadas | con aguapanela | 6000 |
| otras bebidas | cerveza | 5000 |
| otras bebidas | milo | 4500 |
| otras bebidas | cafe | 4000 |
| otras bebidas | chocolate | 4500 |
| pan | baguette | 5000 |
| pan | campesino | 5000 |
| pan | aliñado | 5000 |
| pan | queso | 5500 |
| pan | blandito | 4000 |
| pan | integral | 5000 |
| pan | de la abuela | 6000 |
| pan | chocha | 5000 |

### 3.3 Parámetros confirmados
- Costo fijo de domicilio: **6.000** (configurable vía `DELIVERY_FEE`).
- Frase/clave de cierre de jornada: **`CERRAR JORNADA`**.
- Zona horaria: **`America/Bogota`**.
- Horario de jornada: **06:00–20:00**.
- Pago: solo efectivo.
- Estados de pedido: **`OPEN`, `PAID`, `CANCELLED`**.
- Tipos de pedido: **`DINE_IN`, `TAKEAWAY`, `DELIVERY`**.

---

## 4. Requisitos obligatorios del PDF del profesor

- Java + Spring Boot, Spring Web, Spring Data JPA, PostgreSQL, Docker, Git/GitHub.
- Frontend: Thymeleaf o React/Vue/Angular. Se elige **React + Vite**.
- **Mínimo 3 microservicios**, cada uno en contenedor separado.
- **API Gateway** obligatorio; Service Discovery y Circuit Breaker opcionales.
- Patrón **DTO + Service + Repository**.
- **Mínimo 4 tablas, al menos 2 con llaves foráneas.** (Aquí hay 8 tablas con varias FK.)
- **CRUD completo en al menos 3 de las 4 entidades** (`users`, `products`,
  `product_types`; además `orders` y `leftovers` con operaciones).
- API REST 100% funcional; frontend con listado, formulario de registro y menú de
  navegación.
- Dockerfile por microservicio y `docker-compose.yml` que levante todo con
  `docker compose up`.
- Script `.sql` con datos iniciales o `data.sql`.
- Entregables: repo GitHub, `docker-compose.yml` funcionando, PDF y capturas.
- Documento PDF con: descripción del problema, objetivo general, objetivos específicos,
  justificación, patrón de microservicio, arquitectura general con diagrama y
  conclusiones.
- Evaluación 5.0: entidades/JPA 1.0, API+CRUD 1.0, microservicios 1.0, Docker 1.0,
  PDF+entregables 1.0.

---

## 5. Reglas de trabajo (obligatorias para el agente)

1. **Trabajar por partes pequeñas.** No lanzar todo el proyecto de una vez. Dentro de cada
   servicio, dividir como mínimo en:
   - dominio y persistencia (entidades, repositorios, DTOs, configuración de BD, init SQL),
   - API (controladores, endpoints, validación/errores),
   - lógica de negocio + seguridad + pruebas.
   Detenerse al final de cada parte y esperar revisión/aprobación del usuario antes de
   continuar.
2. **Explicar cada cambio:** qué se hizo, por qué, y por qué corresponde a ese momento del
   desarrollo (por qué no antes ni después). Explicar también los endpoints y decisiones.
3. **Orden de senior:**
   - Paso 0: repo, `.gitignore`, `.env.example`, estructura base y este `AGENTS.md`.
   - Paso 1: `users-service` completo (primero porque provee JWT/roles a los demás).
   - Paso 2: `catalog-service`.
   - Paso 3: `orders-service`.
   - Paso 4: `api-gateway` (cuando existan endpoints reales).
   - Paso 5: `frontend` (con APIs ya probadas).
   - Paso 6: integración total con `docker-compose` (3 Postgres + servicios + gateway +
     frontend).
   - Paso 7: documentación/PDF y capturas.
4. **No salirse del alcance.** Nada de materias primas, stock, estados extra, etc. Si un
   requisito es ambiguo, preguntar antes de asumir.
5. **Una hebra de escritura enfocada.** Tocar solo los archivos de la parte actual;
   preservar cambios ajenos; no tocar archivos fuera del repo.
6. **No hacer commit ni push** salvo pedido explícito del usuario.
7. **Pruebas:** aplicar test-first para cambios de comportamiento con pruebas
   deterministas; ejecutar primero las pruebas enfocadas; dejar scratch fuera del worktree
   (`mktemp -d`) y no dejar temporales en el repo. Verificar `git status --short` antes de
   cerrar cada parte.
8. **Secretos:** nunca guardar contraseñas reales ni secretos en el repo; usar
   `.env.example` con placeholders. Las credenciales del seed son de prueba.
9. **Idioma:** todo el código y el esquema **en inglés** (ver 2.3); respuestas y
   documentación en español.
10. **Versiones:** Java 25 (`/usr/lib/jvm/java-25-openjdk`). Maven se maneja con
    **Maven Wrapper (`mvnw`)** en cada servicio; no hay `mvn` instalado en el sistema.
    Antes de generar proyectos, verificar compatibilidad real entre Java 25, la versión
    estable de Spring Boot y Spring Cloud Gateway. No mezclar versiones al azar.
11. **Arquitectura de paquetes** por servicio: `config`, `controller`, `dto/request`,
    `dto/response`, `entity`, `exception`, `mapper`, `repository`, `security`, `service`,
    `service/impl` (y `client` en `orders-service`). Reglas de negocio fuera de los
    controladores.
12. **Errores HTTP coherentes:** 200/201/204/400/404/409. Manejador global con
    `@RestControllerAdvice`.

---

## 6. Decisiones técnicas confirmadas

- Java 25 + Spring Boot (versión estable compatible a verificar) + Maven Wrapper.
- Spring Web, Spring Data JPA, PostgreSQL, Spring Validation, Spring Security + JWT
  mínimo, Spring Cloud Gateway para el gateway.
- **Base de datos (Opción A confirmada):** PostgreSQL gestionado en Neon, proyecto
  `Bakery`, branch `production`, con 3 bases separadas (`users_db`, `catalog_db`,
  `orders_db`). Sin contenedores PostgreSQL locales en `docker-compose`.
- Conexión Neon por JDBC con `sslmode=require`; credenciales reales solo en `.env`
  (ignorado por git) y placeholders en `.env.example`.
- React + Vite para el frontend.
- Fecha/hora del sistema con `TZ=America/Bogota`; inyectar `Clock` para pruebas.
- Actualización compartida de la caja/panel admin por polling periódico en el frontend;
  sin WebSockets en el MVP. El backend sigue siendo la fuente de verdad.
- El horario y estado de la jornada se calculan en `orders-service`. Para el login de
  `CASHIER`, `users-service` consulta `GET /api/workdays/login-access` después de
  validar credenciales; el login de `ADMIN` no depende de `orders-service`. El frontend
  usa `GET /api/workdays/access` para bloquear el módulo de caja y refrescar el estado.
- DTOs separados de entidades; nunca exponer entidades JPA.
- Seed con `init.sql` por base (o `data.sql`/`CommandLineRunner`) con contraseñas
  hasheadas en BCrypt.
- Todo el código y esquema en inglés (ver 2.3).
- Estructura raíz del repo:
  ```
  BakeryMicroservices/
  ├── users-service/
  ├── catalog-service/
  ├── orders-service/
  ├── api-gateway/
  ├── frontend/
  ├── database/
  │   ├── users-db/
  │   ├── catalog-db/
  │   └── orders-db/
  ├── docs/
  ├── docker-compose.yml
  ├── .env.example
  ├── .gitignore
  ├── AGENTS.md
  └── README.md
  ```

---

## 7. Estado actual del proyecto

- **Paso 0:** repo, `AGENTS.md`, `.gitignore`, `.env.example` y estructura base.
- **Paso 1.1 (completado):** `users-service` dominio y persistencia: Spring Boot 4.2.0 +
  Java 25 + Maven Wrapper, entidades `Role`/`User`, repositorios, DTOs,
  `application.yml` con `sslmode` y `database/users-db/init.sql`.
- **Neon (Opción A):** proyecto `Bakery` (branch `production`) con `users_db`,
  `catalog_db` y `orders_db`; `users_db` inicializada con roles y usuarios seed; conexión
  JDBC validada con `ddl-auto=validate`. Credenciales reales solo en `.env`
  (git-ignored).
- **Paso 1.2 (completado):** API REST de `users-service` (`/api/users`, `/api/roles`),
  validación, `GlobalExceptionHandler`, mappers, servicios CRUD con BCrypt y
  `SecurityConfig` temporal permisivo.
- **Paso 1.3 (completado):** `users-service` autenticación JWT: `POST /api/auth/login`
  y `POST /api/auth/register` (registro público crea `CASHIER`), `JwtService` HS256 con
  `JWT_SECRET`/`JWT_EXPIRATION_MINUTES` (claims `sub`, `uid`, `role`), filtro Bearer que
  valida firma/expiración y consulta usuario activo en BD, `SecurityConfig` stateless
  (`/api/auth/login` y `/api/auth/register` públicos; `/api/users/**` y `/api/roles/**`
  solo `ADMIN`), respuestas JSON 401/403, y pruebas unitarias (`JwtServiceTest`,
  `AuthServiceImplTest`, `UserServiceImplTest`). `PUT /api/users/{id}` no modifica la
  contraseña; solo nombre, username, estado y rol.
- **Paso 2.1 (completado):** `catalog-service` dominio y persistencia: proyecto Spring
  Boot 4.2.0 + Java 25 + Maven Wrapper, entidades `ProductType`/`Product`,
  repositorios, DTOs, `application.yml` con `sslmode` y `database/catalog-db/init.sql`
  (6 tipos y 34 productos) ejecutado en Neon con `ddl-auto=validate`.
- **Paso 2.2 (completado):** API REST de `catalog-service` (`/api/product-types`,
  `/api/products` con filtros `typeId` y `search`), validaciones, manejo global de
  errores, mappers y pruebas unitarias de servicios. Los productos no tienen estado
  activo/inactivo (decisión confirmada: siempre disponibles).
- **Paso 2.3 (completado):** seguridad JWT y regla horaria en `catalog-service`:
  `JwtDecoder` HS256 con `JWT_SECRET` compartido, `JwtAuthenticationFilter` con token
  Bearer y claim `role`, `SecurityConfig` stateless. `GET /api/product-types/**` y
  `GET /api/products/**` requieren usuario autenticado (`ADMIN` o `CASHIER`); crear,
  actualizar y eliminar requieren `ADMIN`; respuestas JSON 401/403. `PriceChangePolicy`
  usa `Clock` en la zona configurable (`TZ`, por defecto `America/Bogota`) y ventana
  `WORKDAY_START`/`WORKDAY_END` (06:00–20:00 por defecto): cambiar el precio de un
  producto existente dentro de la jornada responde 409 sin modificar datos; crear un
  producto con precio inicial y actualizar sin cambiar el precio están permitidos en
  cualquier horario. Pruebas unitarias y verificación e2e con tokens reales, ambos roles
  y ventana horaria forzada.
- **Cierre del hito M2 (completado):** `docs/BITACORA.md` documenta la funcionalidad y
  el flujo del hito; checkpoint publicado con tag `v0.2.0-catalog-service` sobre el
  commit `160c539`.
- **Paso 3.1 (completado):** `orders-service` dominio y persistencia: proyecto Spring
  Boot 4.2.0 + Java 25 + Maven Wrapper, entidades `Workday`, `Order`, `OrderItem` y
  `Leftover`, enums de estado/tipo, repositorios, `application.yml` y
  `database/orders-db/init.sql` con restricciones e índices. Esquema ejecutado en Neon
  y validado al arrancar con `ddl-auto=validate`.
- **Paso 3.2 (implementado, pendiente de revisión):** `orders-service` con seguridad JWT,
  endpoints públicos/autenticados de jornada (`login-access`, `access`, `current`,
  `start`, `close`), CRUD de pedidos e ítems, pago y cancelación; `users-service`
  valida el acceso del cajero contra `GET /api/workdays/login-access` antes de emitir
  token. Pruebas unitarias en verde y verificación e2e del bloqueo antes de las 06:00,
  login de admin, `401` sin token y listado vacío.
- **Paso 3.3 (implementado, pendiente de revisión):** `orders-service` con CRUD/listado
  de sobrantes (`/api/leftovers`) ligados a la jornada abierta y snapshot de producto
  desde `catalog-service`, y estadísticas por jornada (`/api/stats/summary`,
  `/api/stats/workdays`) solo para `ADMIN`: totales de pedidos `PAID`, unidades y
  frecuencia por producto, más/menos vendido, promedio por pedido, ventas por hora y
  comparación histórica por fechas. Pruebas unitarias en verde y verificación e2e de
  lectura de estadísticas y reglas de sobrantes sobre jornada cerrada/sin jornada.
- **Paso 4 (api-gateway implementado, pendiente de revisión):** proyecto Spring Boot
  4.2.0 + Spring Cloud 2026.0.0 (Gateway Server WebFlux 5.1.0), puerto `8080`, rutas por
  prefijo hacia `users-service`, `catalog-service` y `orders-service`, CORS para
  `FRONTEND_URL` y pruebas de enrutamiento/preflight. El frontend solo debe conocer
  `http://localhost:8080`; los servicios siguen validando JWT y roles.
- **Paso 5.1 (login frontend implementado, pendiente de revisión):** scaffold React 19 +
  Vite 8 + TypeScript 7 + Tailwind CSS 4 en `frontend/`, componentes base al estilo
  shadcn/ui, Motion, Lucide, React Hook Form + Zod, Zustand con sesión persistida,
  Sonner y TanStack Query. Login contra `VITE_API_URL` (gateway), mensajes de error
  (`401`, `403` de jornada y fallo de red), auto-inicio de jornada para `CASHIER`,
  redirección por rol a `/caja` o `/admin` y rutas protegidas. Pendiente construir caja,
  panel admin, estadísticas y sobrantes.
- **Paso 5.2 (sidebar de administración implementado, pendiente de revisión):** layout
  colapsado con iconos para Caja, Inventario, Estadísticas y Usuarios, tooltips, estado
  activo, cierre de sesión y rutas anidadas `/admin/*` con `/admin/inventario` como
  sección inicial. El contenido de las secciones es provisional hasta definir el
  inventario y los demás módulos.
- Pendiente: **Paso 5.3+** — `frontend` de inventario, caja, estadísticas y usuarios,
  construido de forma iterativa con revisión del usuario.
- **Paso 6 (Docker Compose implementado, pendiente de revisión):** Dockerfiles
  multi-stage para los cuatro servicios Java y el frontend, `docker-compose.yml` con
  red interna, gateway y frontend publicados, `.dockerignore` y Nginx con fallback para
  React Router. Las bases siguen siendo las remotas de Neon configuradas en `.env`.
