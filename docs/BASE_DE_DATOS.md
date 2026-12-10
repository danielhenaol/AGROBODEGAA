# Base de datos de AGROBODEGA

Motor: **PostgreSQL en Supabase** (plan gratuito, conexión por *session pooler*).
Solo el backend habla con la base. El frontend nunca se conecta a ella directamente.

## Quién crea cada tabla

| Tabla(s) | Las crea | Para qué |
|---|---|---|
| Catálogos: `message_catalog`, `notification_template`, `app_parameter`, `expense_category` | **Flyway** (migraciones `V1`–`V5` en `backend/src/main/resources/db/migration`) | Textos, plantillas de correo, parámetros y categorías de gasto que se pueden cambiar sin tocar el código |
| Negocio: `farmer`, `trader`, `product_base`, `product_classification`, `lot`, `entry_movement`, `entry_charge`, `exit_movement`, `exit_charge`, `expense` | **Hibernate** (`ddl-auto=update`), a partir de las entidades Java | Los datos del día a día de la bodega |

Regla de oro de Flyway: una migración ya aplicada **no se edita nunca**; los cambios van en una migración nueva (`V6`, `V7`...). Tampoco se escribe `${` en el SQL, porque Flyway lo toma como variable.

## Diagrama

```mermaid
erDiagram
    product_base ||--o{ product_classification : "tiene"
    product_classification ||--o{ lot : "clasifica"
    farmer ||--o{ lot : "entrega"
    farmer ||--o{ entry_movement : "entrega"
    product_classification ||--o{ entry_movement : "clasifica"
    entry_movement ||--o{ entry_charge : "genera comisión"
    lot ||--o{ exit_movement : "se descuenta con"
    trader ||--o{ exit_movement : "compra"
    exit_movement ||--o{ exit_charge : "genera comisión"
    expense_category ||--o{ expense : "agrupa (por code)"
```

## Tablas del negocio

- **product_base**: el producto (Papa, Cebolla...). Nombre único.
- **product_classification**: la clasificación de un producto (Primera, Segunda...). Pertenece a un `product_base`.
- **farmer** (cosechero) y **trader** (negociante): nombre, apellido y teléfono único.
- **lot**: **es el inventario.** Una fila por combinación producto + clasificación + cosechero + número de lote, con la `quantity` de bultos disponibles ahora. Nace con la primera entrada y sube con las siguientes; baja con cada salida.
- **entry_movement**: cada línea de una entrada (cosechero, clasificación, lote, bultos, precio por bulto, total, fecha y hora `occurred_at`). Las líneas de un mismo registro comparten `entry_group_id`; así una entrada con varios productos es un solo registro y un solo correo.
- **exit_movement**: cada línea de una salida. Siempre apunta a un `lot` (por eso no se puede sacar lo que no entró) y a un `trader`. Comparte `exit_group_id` igual que las entradas.
- **entry_charge / exit_charge**: la comisión cobrada por cada línea (`ENTRY_COMMISSION` / `EXIT_COMMISSION`). La suma de estas comisiones es el **ingreso** del reporte económico.
- **expense**: gastos de la bodega (categoría, descripción, valor, fecha y hora, quién lo registró).

## Tablas de catálogo (configurables)

- **message_catalog**: mensajes de error y éxito. El código lanza `BusinessException("CODIGO")` y el texto sale de aquí.
- **notification_template**: plantillas de correo con variables `{{asi}}`.
- **app_parameter**: parámetros: `ENTRY_COMMISSION_RATE` (0.05), `EXIT_COMMISSION_RATE` (0.03), `OWNER_EMAIL`, `APP_TIMEZONE`, `LOW_STOCK_BULTOS`.
- **expense_category**: categorías de gasto (nómina, servicios, arriendo...).

## Cómo fluyen los datos

1. **Entrada**: se guardan las líneas en `entry_movement`, se crea o incrementa el `lot`, se guarda la comisión en `entry_charge` y se envía un correo al propietario.
2. **Salida**: se bloquea el `lot` (bloqueo pesimista, para que dos salidas simultáneas no vendan el mismo bulto), se descuenta la cantidad, se guarda en `exit_movement` y `exit_charge` y se envía el correo.
3. **Reportes**: suman comisiones y gastos del periodo; todo se calcula en la zona horaria de la bodega (`America/Bogota`).

## Seguridad

- Supabase expone las tablas del esquema `public` por su API pública. Por eso todas las tablas tienen **RLS activado sin políticas**: con la clave pública no se puede leer nada. El backend entra con el rol `postgres`, que ignora RLS, así que no se afecta (migraciones `V1`, `V5` y `V6`).
- La contraseña de la base vive solo en las variables de entorno de Render, nunca en el repositorio.

## Plan gratuito: lo que hay que saber

- Supabase **pausa el proyecto tras ~1 semana sin actividad**. Se reanuda desde su panel y los datos se conservan. Si está pausado, el backend no arranca y Render lo muestra como *Failed service*.
- Haz copias de seguridad desde el panel de Supabase de vez en cuando.
