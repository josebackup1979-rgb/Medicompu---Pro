# Medicompu · Control de atenciones

Plataforma web progresiva (PWA) para controlar las atenciones de Medicompu: recepción de equipos, taller, ventas de suministros, garantías y trazabilidad por **Código Único de Atención**.

Stack: **Vite + React 19 + TypeScript**, sin backend. Los datos se guardan en `localStorage` (como define el documento funcional) detrás de una capa de persistencia lista para migrar a la nube.

## Qué incluye (según el documento funcional)

| Paso del flujo | Dónde está en la app |
| --- | --- |
| 1. Identificación DNI/RUC | **Nueva atención → Cliente** (búsqueda instantánea por documento/nombre; alta con validación DNI 8 / RUC 11 dígitos, WhatsApp y correo; sin duplicados) |
| 2. Recepción + código único | **Nueva atención → Recepción** (tipo de atención, equipo, marca, modelo, serie, accesorios, falla). Emite `MC-AAAA-00001`, correlativo por año y sin repeticiones |
| 3. Servicios, repuestos y ventas | **Nueva atención → Servicios** y en el detalle de la atención (catálogo con autocompletado, subtotales y total automáticos) |
| 4. Estados | Toda atención nace **En proceso**; observaciones técnicas con fecha/hora |
| 5. Cierre, garantía y aviso | Detalle de la atención: informe técnico, garantías diferenciadas (mano de obra / repuestos), paso a **Listo** y aviso por **WhatsApp** o **correo** con código y monto |
| 6. Historial y garantías | **Consulta** (por código, DNI/RUC o nombre) y ficha del cliente (equipos, servicios, repuestos y vigencia de garantías) |
| Dashboard | **Panel**: en proceso, listos para entrega, ventas del día, garantías vigentes |
| Catálogo editable | **Catálogo** (servicios y suministros con precios base) |
| Informes PDF | Botón **Informe en PDF** en cada atención y página **Informe** (por rango de fechas): descargar, compartir (menú nativo del celular), WhatsApp o correo |
| Respaldo | **Ajustes**: exportar/importar JSON, exportar CSV, datos de ejemplo |

Extras: estado **Entregado** (cierra el ciclo después de “Listo”), impresión de la orden (🖨️), instalable en celular/PC y funcionamiento sin conexión.

> ⚠️ Los **precios del catálogo y los días de garantía (30 mano de obra / 90 repuestos)** son valores referenciales. Cámbialos en *Catálogo* y *Ajustes*.
>
> **Ventas del día** = suma del total de las atenciones que pasaron a “Listo” hoy.

> **Compartir el PDF:** en celulares compatibles, el botón *Compartir* abre el menú nativo con el PDF adjunto (WhatsApp, Gmail…). Los botones *WhatsApp* y *Correo* abren el mensaje ya redactado al cliente y descargan el PDF para adjuntarlo (WhatsApp y los enlaces de correo no permiten adjuntar archivos automáticamente desde una web).

## Ejecutar en local

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas unitarias (códigos, validaciones, garantías, respaldo)
npm run build      # typecheck + build de producción en /dist
```

Requiere Node 20 o superior.

## Subir a GitHub

```bash
git init
git add .
git commit -m "Medicompu: control de atenciones v1"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/medicompu-atenciones.git
git push -u origin main
```

El workflow `.github/workflows/ci.yml` ejecuta typecheck, pruebas y build en cada push/PR.

## Desplegar en Vercel

1. En [vercel.com/new](https://vercel.com/new) importa el repositorio de GitHub.
2. Vercel detecta **Vite** automáticamente (`vercel.json` ya define build `npm run build`, salida `dist` y la reescritura SPA para las rutas).
3. Pulsa **Deploy**. Cada `git push` a `main` se publica solo; los PR generan vistas previas.

Para instalarla como app: abre la URL en el celular → *Agregar a pantalla de inicio* (o el ícono de instalar en Chrome de escritorio).

## Importante sobre los datos

- Los datos viven **en el navegador del dispositivo** donde se usan: no se comparten entre PC y celular, y borrar los datos del sitio los elimina.
- Exporta un **respaldo JSON** con frecuencia (*Ajustes → Exportar respaldo*) e impórtalo en otro equipo para migrar.
- No hay inicio de sesión: quien abra la URL desde ese navegador ve los datos de ese dispositivo.

## Estructura

```
src/
  lib/
    types.ts        modelos (Cliente, Atención, Garantía, Catálogo…)
    storage.ts      interfaz DataStore + LocalStorageStore  ← punto de enganche a la nube
    store.tsx       estado global y reglas de negocio (altas, código único, cierre, garantías)
    orders.ts       totales, generación de código, vigencia de garantías
    validators.ts   DNI/RUC, celular, correo, enlaces de WhatsApp/mailto
    catalog.ts      catálogo inicial (editable)
    csv.ts, demo.ts exportaciones y datos de ejemplo
  components/       formulario de cliente, buscador, editor de conceptos…
  pages/            Panel, Nueva atención, Atenciones, Clientes, Consulta, Catálogo, Ajustes
public/             manifest PWA, service worker, íconos
```

## Siguiente paso recomendado: sincronización en la nube

Toda lectura/escritura pasa por la interfaz `DataStore` (`src/lib/storage.ts`). Para compartir datos entre equipos (mostrador + taller) implementa una clase con esa interfaz sobre Supabase, Firebase o una API propia, y pásala a `<DataProvider store={…}>` en `src/main.tsx`. Esto sumaría inicio de sesión por usuario/rol y evitaría la pérdida de datos por borrado del navegador.
