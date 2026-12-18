# BakeryMicroservices

Sistema de gestión para panadería basado en microservicios. Proyecto final de Desarrollo de Software III.

MVP académico de ingeniería de software.

## Requisitos

- Java 25
- Node.js y npm
- Docker y Docker Compose
- Archivo `.env` en la raíz (copiar desde `.env.example`)

## Backend

```bash
./back_init
```

Inicia `users-service`, `catalog-service`, `orders-service` y `api-gateway`. Los logs quedan en `.run/logs/`. Usa `Ctrl+C` para detenerlos.

Opciones:

```bash
./back_init --build
./back_init --stop
./back_init --help
```

## Frontend

En otra terminal:

```bash
./front_init
```

Disponible en `http://localhost:5173`. Instala dependencias si falta `node_modules`.

## Ejecutar con Docker Compose

Docker Compose levanta los cuatro servicios Java y el frontend. Las bases de datos
PostgreSQL siguen siendo las bases remotas de Neon configuradas en `.env`.

1. Copia `.env.example` a `.env` y completa las credenciales de Neon y el secreto JWT.
2. Desde la raíz del repositorio, construye e inicia el sistema:

   ```bash
   docker compose up --build
   ```

3. Abre `http://localhost:5173`. El API Gateway queda disponible en
   `http://localhost:8080`.
4. Para detener los contenedores, ejecuta:

   ```bash
   docker compose down
   ```

Los servicios internos se comunican por los nombres de servicio de Compose. No se
publican sus puertos directamente en el host; el frontend consume el gateway.

## Acceso de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Admin | `JesuCristo` | `YoSoyElSalvador` |
| Admin | `PablitoElBasado` | `LaTumbaEstaVacia` |
| Cajero | `PedroElCasado` | `CortareOrejas123` |
| Cajero | `JuanElAmado` | `EnElPrincipioOmg` |
| Cajero | `TomasitoElIncredulito` | `VerParaCreer` |

Los cajeros solo pueden iniciar sesión desde las 06:00.
