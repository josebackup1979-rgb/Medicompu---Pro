import type { CatalogItem, ItemCategory } from './types';

/**
 * Catálogo inicial basado en el portafolio de Medicompu.
 * ⚠️ Los precios son REFERENCIALES: edítalos en la pantalla "Catálogo".
 */
const rows: Array<[ItemCategory, string, number]> = [
  // Mantenimiento y reparación
  ['servicio', 'Diagnóstico técnico', 30],
  ['servicio', 'Limpieza interna profunda (PC / Laptop)', 60],
  ['servicio', 'Cambio de pasta térmica (CPU / GPU)', 40],
  ['servicio', 'Optimización física y de rendimiento', 50],
  ['servicio', 'Mantenimiento preventivo completo', 90],
  ['servicio', 'Reemplazo de pantalla (mano de obra)', 80],
  ['servicio', 'Reemplazo de teclado (mano de obra)', 40],
  ['servicio', 'Reemplazo de batería (mano de obra)', 30],
  ['servicio', 'Reparación / cambio de bisagras', 70],
  ['servicio', 'Cambio de carcasa', 80],
  ['servicio', 'Cambio de conector de carga', 90],
  ['servicio', 'Migración de HDD a SSD', 60],
  ['servicio', 'Ampliación de memoria RAM (instalación)', 30],
  // Impresoras
  ['servicio', 'Limpieza y destape de cabezales', 50],
  ['servicio', 'Purga de mangueras (sistema continuo)', 40],
  ['servicio', 'Reset de almohadillas', 40],
  ['servicio', 'Solución de atasco de papel', 40],
  ['servicio', 'Cambio de rodillos de arrastre', 60],
  // Software
  ['software', 'Formateo e instalación de Windows', 60],
  ['software', 'Instalación de Linux', 70],
  ['software', 'Instalación y activación de ofimática', 30],
  ['software', 'Instalación de antivirus', 25],
  ['software', 'Instalación de controladores (drivers)', 25],
  ['software', 'Instalación de software especializado', 50],
  ['software', 'Respaldo preventivo de información (backup)', 40],
  ['software', 'Recuperación de información', 120],
  // Repuestos
  ['repuesto', 'Unidad SSD 240 GB', 120],
  ['repuesto', 'Unidad SSD 480 GB', 180],
  ['repuesto', 'Memoria RAM DDR4 8 GB', 120],
  ['repuesto', 'Cargador de laptop genérico', 60],
  ['repuesto', 'Cargador de laptop original', 120],
  ['repuesto', 'Batería para laptop', 150],
  ['repuesto', 'Teclado para laptop', 70],
  ['repuesto', 'Cable de datos / poder', 15],
  // Suministros de impresión
  ['suministro', 'Tinta en botella (unidad)', 25],
  ['suministro', 'Cartucho original', 90],
  ['suministro', 'Cartucho compatible', 45],
  ['suministro', 'Tóner compatible', 110],
  ['suministro', 'Papel especializado (paquete)', 20],
  // Accesorios y periféricos
  ['accesorio', 'Mouse', 20],
  ['accesorio', 'Teclado USB', 40],
  ['accesorio', 'Audífonos', 35],
  ['accesorio', 'Memoria USB 32 GB', 30],
  ['accesorio', 'Adaptador', 20],
  ['accesorio', 'Kit de mantenimiento preventivo', 35],
];

export function seedCatalog(): CatalogItem[] {
  return rows.map(([category, name, price], i) => ({
    id: `cat-${String(i + 1).padStart(3, '0')}`,
    name,
    category,
    price,
    active: true,
  }));
}
