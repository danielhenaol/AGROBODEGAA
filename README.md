# AGROBODEGA

![CI](https://github.com/danielhenaol/AGROBODEGAA/actions/workflows/ci.yml/badge.svg)

Sistema web para administrar una **bodega agrícola mayorista**: entradas y salidas de producto
por bultos, inventario por lotes, gastos y reportes económicos. Lo usan dos personas, el
**administrador de la bodega** y el **propietario**, y cada una ve lo que le corresponde.

**Demo:** https://agrobodegaa.pages.dev (acceso solo por invitación)

> Proyecto de portafolio construido **100 % con servicios gratuitos**.

## Qué hace

- **Entradas**: un cosechero entrega varios productos y clasificaciones en un solo registro; suma bultos a su lote.
- **Salidas**: solo se puede sacar lo que hay en bodega (regla de negocio validada con bloqueo en la base de datos).
- **Inventario** en tiempo real, por producto o por lote, con alerta de stock bajo.
- **Gastos** de la bodega (nómina, servicios, arriendo...), registrados por ambos roles.
- **Reportes económicos** (solo propietario): ingresos, gastos, utilidad, rankings, CSV e impresión.
- **Correos automáticos** al propietario cuando el administrador registra una entrada, salida o gasto.
- Funciona en **computador y celular**.

## Arquitectura

```mermaid
flowchart LR
    U[Navegador<br/>React + Vite] -->|HTTPS + token JWT| GW
    U -->|inicio de sesión| A0[Auth0<br/>login y roles]

    subgraph Render["Render (plan gratuito)"]
        GW[API Gateway<br/>Spring Cloud Gateway<br/>CORS y cabeceras]
        BE[Backend<br/>Spring Boot 3 · Java 21<br/>reglas de negocio]
        NS[Notification service<br/>plantillas y envío]
    end

    GW -->|/api/**| BE
    BE -->|valida el token| A0
    BE -->|JDBC| DB[(Supabase<br/>PostgreSQL)]
    NS -->|plantillas| DB
    BE -->|X-Internal-Token| NS
    NS -->|correo| R[Resend]

    CF[Cloudflare Pages] -.sirve.-> U
    GH[GitHub Actions<br/>CI + ping cada 3 días] -.-> BE
```

| Pieza | Tecnología | Dónde vive |
|---|---|---|
| Frontend | React 19, Vite, Recharts | Cloudflare Pages |
| Gateway | Spring Cloud Gateway | Render |
| Backend | Java 21, Spring Boot 3.5, JPA, Flyway | Render (Docker) |
| Notificaciones | Spring Boot, plantillas `{{variable}}`, Resend | Render (Docker) |
| Base de datos | PostgreSQL | Supabase |
| Login y roles | Auth0 (OWNER, WAREHOUSE_ADMIN) | Auth0 |
| CI/CD | GitHub Actions + autodeploy de Render | GitHub |

### Flujo de una salida

```mermaid
sequenceDiagram
    participant W as Navegador
    participant G as Gateway
    participant B as Backend
    participant D as Supabase
    participant N as Notificaciones
    W->>G: POST /api/v1/exits (token)
    G->>B: reenvía la petición
    B->>B: valida token y rol
    B->>D: bloquea el lote y verifica existencias
    B->>D: descuenta bultos y guarda la salida
    B->>N: avisa al propietario (X-Internal-Token)
    N-->>B: correo enviado
    B-->>W: salida registrada
```

## Seguridad

- **Auth0** autentica y entrega un token con el rol; no hay registro público.
- El **backend valida el token** en cada petición: 401 sin token y 403 si el rol no alcanza.
  Reportes, eliminar gastos y la documentación Swagger son solo del propietario.
- El servicio de notificaciones **no es público**: solo el backend lo llama, con un token interno.
- Todas las tablas de Supabase tienen **RLS activado** (la API pública de Supabase no ve nada).
- Las claves viven en variables de entorno de Render, nunca en el repositorio.
- Interruptor de emergencia: `SECURITY_ENFORCE=false` en el backend deja la API abierta (solo para diagnóstico).

## Base de datos

Explicada con diagrama en [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md). Las migraciones están en
`backend/src/main/resources/db/migration` (Flyway): una migración aplicada no se edita, se agrega otra.

## Estructura del repositorio

| Carpeta | Descripción |
|---|---|
| `frontend/` | Aplicación web (React + Vite) |
| `api-gateway/` | Punto de entrada único: enrutamiento, CORS y cabeceras de seguridad |
| `backend/` | API de negocio |
| `notification-service/` | Plantillas y envío de correos |
| `docs/` | Documentación (base de datos) |
| `render.yaml` | Despliegue en Render (Blueprint) |
| `.github/workflows/` | CI y tarea que evita que Supabase se pause |

## Cómo correrlo

Compilar y probar los tres servicios Java:

```
mvn clean verify
```

Frontend:

```
cd frontend
npm ci
npm run dev
```

Variables principales (se configuran en Render y en Cloudflare Pages, no se suben al repositorio):

| Servicio | Variables |
|---|---|
| Backend | `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `INTERNAL_TOKEN`, `NOTIFICATION_SERVICE_URL`, `DB_POOL_SIZE`, `AUTH0_ISSUER_URI`, `AUTH0_AUDIENCE`, `SECURITY_ENFORCE` |
| Notificaciones | credenciales de base de datos, `INTERNAL_TOKEN`, clave de Resend |
| Gateway | `BACKEND_URL`, `CORS_ALLOWED_ORIGINS` |
| Frontend | `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`, `VITE_API_URL` |

## Límites del plan gratuito

- Los servicios de Render se duermen tras 15 minutos sin uso; despertar tarda 1 a 3 minutos
  (la pantalla lo avisa y reintenta sola).
- Supabase pausa el proyecto tras ~1 semana sin actividad. Una tarea de GitHub Actions
  consulta el backend cada 3 días para evitarlo.
