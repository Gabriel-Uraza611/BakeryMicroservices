# BakeryMicroservices

Sistema de gestión para panadería basado en microservicios. Proyecto final de Desarrollo de Software III.

MVP académico de ingeniería de software.

## Requisitos

- Java 25
- Node.js y npm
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

## Acceso de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Admin | `JesuCristo` | `YoSoyElSalvador` |
| Admin | `PablitoElBasado` | `LaTumbaEstaVacia` |
| Cajero | `PedroElCasado` | `CortareOrejas123` |
| Cajero | `JuanElAmado` | `EnElPrincipioOmg` |
| Cajero | `TomasitoElIncredulito` | `VerParaCreer` |

Los cajeros solo pueden iniciar sesión desde las 06:00.
