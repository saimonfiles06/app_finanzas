# app_finanzas

Aplicación web de gestión de finanzas personales: controla tus bancos, ingresos, gastos, presupuestos, objetivos de ahorro e inversiones desde un solo sitio.

## Cómo empezar

1. Abre el enlace de la aplicación.
2. Pulsa **Crear Cuenta** e introduce tu correo y una contraseña de al menos 8 caracteres.
3. Si la aplicación te lo pide, confirma la cuenta desde el correo que recibas.
4. Inicia sesión con tu correo y contraseña. Si la olvidas, pulsa **¿Olvidaste tu contraseña?** y recibirás un enlace para crear una nueva.
5. Empieza creando tus **bancos** y **categorías**; después podrás registrar movimientos en el **historial**.

## Secciones

| Grupo | Sección | Qué hace |
| --- | --- | --- |
| Día a día | Resumen | Ingresos, gastos y balance de un mes o un año, con gráficos |
| Día a día | Ingresos y gastos | Análisis del periodo: comparación con el anterior, medias diarias, tasa de ahorro y reparto por categorías, con filtro por banco |
| Día a día | Historial | Alta, edición y borrado de ingresos y gastos |
| Planificación | Presupuestos | Límites de gasto por categoría (mensuales o anuales) y cuánto llevas gastado |
| Planificación | Objetivos | Objetivos de ahorro y aportaciones a cada uno |
| Planificación | Inversiones | Inversiones asociadas a un banco |
| Configuración | Categorías | Categorías de ingresos y de gastos |
| Configuración | Bancos | Cuentas, saldos, ajustes de saldo y traspasos entre cuentas |
| Configuración | Cuenta | Cambio de contraseña y modo claro u oscuro |

## Funcionalidades

- **Cuenta:** registro, inicio y cierre de sesión, recuperación de contraseña por correo, cambio de contraseña y modo claro u oscuro (la preferencia se guarda en tu cuenta).
- **Bancos:** alta de bancos con saldo inicial y fecha, e indicación de si admiten ingresos, gastos o ambos. El saldo actual se calcula a partir de todos los movimientos.
- **Ajuste de saldo:** si el saldo real de tu banco no coincide con el de la aplicación, indícalo y se crea un movimiento de ajuste por la diferencia.
- **Traspasos:** mueve dinero entre dos bancos; se pueden editar y eliminar.
- **Archivar un banco:** un banco solo se puede eliminar cuando su saldo es 0 €. El banco deja de aparecer, pero se conservan sus registros.
- **Categorías:** creación y eliminación de categorías para clasificar tus movimientos.
- **Historial:** registro de ingresos y gastos con banco, categoría, importe, fecha y descripción.
- **Presupuestos:** límite por categoría de gasto y periodo, con lo gastado hasta ahora.
- **Objetivos:** objetivos de ahorro con cantidad y fecha, y aportaciones a cada uno. Cada cuenta incluye un fondo de emergencia.
- **Inversiones:** registro de inversiones asociadas a un banco, con importe, fecha y descripción.
- **Resumen y análisis:** indicadores y gráficos por mes o por año.

## Reglas importantes

- Un banco no puede quedar con saldo negativo por un gasto, un traspaso, la edición o el borrado de un movimiento, ni por bajar su saldo inicial. La base de datos lo impide.
- Los **ajustes de saldo** sí pueden dejar la cuenta en negativo, porque reflejan un descubierto real.
- Las aportaciones a objetivos y las inversiones salen del saldo del banco elegido.
- Los datos de cada usuario son privados: nadie más puede verlos ni modificarlos.

## Tecnologías

- **Frontend:** [React](https://react.dev/) y [Vite](https://vite.dev/)
- **Backend y base de datos:** [Supabase](https://supabase.com/) (autenticación y PostgreSQL)
- **Alojamiento del frontend:** [Vercel](https://vercel.com/)


## Despliegue

El proyecto se despliega en Vercel desde la rama `main`:

- **Framework:** Vite
- **Comando de build:** `npm run build`
- **Carpeta de salida:** `dist`
- **Variables de entorno:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`