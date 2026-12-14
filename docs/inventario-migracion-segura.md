# Extensión de inventario: precondiciones

La extensión nueva es aditiva y está en `backend/src/database/migrations/1795080000000-InventoryRecipesReceipts.ts`.

## Reconciliación observada

- El esquema activo inspeccionado usa claves enteras y coincide con los modelos TypeORM actuales para productos, compras, detalles de compra, movimientos de inventario y usuarios.
- La migración inicial del repositorio describe claves UUID y nombres que no corresponden al esquema activo. No debe ejecutarse sobre esa base sin reconciliar primero el historial de migraciones y todas sus dependencias.
- La restricción activa de `compra.estado_compra` admite `BORRADOR`, `CONFIRMADA` y `CANCELADA`; la extensión respeta esos valores. Una compra parcialmente recibida permanece en `BORRADOR` y se identifica por cantidades solicitadas/recibidas.
- El inventario existente no tenía un indicador que distinguiera cero contado de stock no configurado. Por eso la migración agrega `stock_configurado` con `false`; el sistema no convierte los ceros existentes en agotados.

## Contenido

La migración agrega unidades y estado de configuración a productos, metadatos de proveedor/compra, cantidades recibidas, movimientos con unidad y tablas versionadas de recetas y recepciones. No elimina tablas, columnas ni registros. Su preflight detiene la ejecución antes de modificar datos si no reconoce las claves enteras esperadas. La reversión está bloqueada intencionalmente para preservar el historial operativo.

## Pendiente antes de aplicar

1. Crear un respaldo verificable de la base activa.
2. Restaurarlo como base aislada.
3. Revisar en esa copia el historial real de migraciones de TypeORM y confirmar que la migración inicial obsoleta no se ejecute sobre el esquema activo.
4. Ejecutar la extensión en la copia y validar claves foráneas, restricciones y datos existentes.
5. Solo después planificar su aplicación a la base activa en una ventana autorizada.

Esta entrega no ejecutó migraciones sobre la base activa ni modificó sus datos. Hasta aplicar y validar la migración, los endpoints de recetas, resumen de inventario y recepción responden con una indicación explícita de dependencia; el catálogo mantiene disponibilidad como pendiente en lugar de inventar cantidades.
