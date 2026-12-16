import type {
  EquipmentType,
  ItemCategory,
  OrderKind,
  OrderStatus,
  WarrantyKind,
} from './types';

export const KIND_LABEL: Record<OrderKind, string> = {
  mantenimiento: 'Mantenimiento',
  reparacion: 'Reparación',
  software: 'Instalación de software',
  venta: 'Venta de suministros',
};

export const EQUIPMENT_LABEL: Record<EquipmentType, string> = {
  laptop: 'Laptop',
  pc: 'PC de escritorio',
  impresora: 'Impresora',
  otro: 'Otro',
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  en_proceso: 'En proceso',
  listo: 'Listo',
  entregado: 'Entregado',
};

export const CATEGORY_LABEL: Record<ItemCategory, string> = {
  servicio: 'Servicio técnico',
  software: 'Software',
  repuesto: 'Repuesto',
  suministro: 'Suministro',
  accesorio: 'Accesorio',
};

export const WARRANTY_LABEL: Record<WarrantyKind, string> = {
  mano_de_obra: 'Mano de obra',
  repuestos: 'Repuestos / suministros',
};

export const ACCESSORY_SUGGESTIONS = ['Cargador', 'Mochila', 'Cables', 'Mouse', 'Batería', 'Bandeja'];
