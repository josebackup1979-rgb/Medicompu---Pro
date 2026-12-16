export type DocType = 'DNI' | 'RUC';
export type OrderKind = 'mantenimiento' | 'reparacion' | 'software' | 'venta';
export type EquipmentType = 'laptop' | 'pc' | 'impresora' | 'otro';
export type OrderStatus = 'en_proceso' | 'listo' | 'entregado';
export type ItemCategory = 'servicio' | 'software' | 'repuesto' | 'suministro' | 'accesorio';
export type WarrantyKind = 'mano_de_obra' | 'repuestos';

export interface Client {
  id: string;
  docType: DocType;
  docNumber: string;
  name: string; // nombre completo o razón social
  phone: string; // WhatsApp
  email: string;
  createdAt: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  price: number;
  active: boolean;
}

export interface OrderItem {
  id: string;
  catalogId?: string;
  name: string;
  category: ItemCategory;
  qty: number;
  unitPrice: number;
}

export interface Equipment {
  type: EquipmentType;
  brand: string;
  model: string;
  serial: string;
  accessories: string;
}

export interface Observation {
  id: string;
  at: string;
  text: string;
}

export interface Report {
  actions: string;
  recommendations: string;
  closedAt: string;
}

export interface Warranty {
  id: string;
  kind: WarrantyKind;
  startDate: string; // YYYY-MM-DD
  days: number;
  coverage: string;
}

export interface Notification {
  at: string;
  via: 'whatsapp' | 'email';
}

export interface Order {
  id: string;
  code: string;
  clientId: string;
  kind: OrderKind;
  equipment: Equipment | null; // null en ventas directas
  issue: string; // falla o pedido
  items: OrderItem[];
  status: OrderStatus;
  observations: Observation[];
  report: Report | null;
  warranties: Warranty[];
  notifications: Notification[];
  createdAt: string;
  updatedAt: string;
  readyAt?: string;
  deliveredAt?: string;
}

export interface Settings {
  businessName: string;
  phone: string;
  address: string;
  laborWarrantyDays: number;
  partsWarrantyDays: number;
}

export interface DB {
  version: 1;
  counters: Record<string, number>; // correlativo por año
  clients: Client[];
  orders: Order[];
  catalog: CatalogItem[];
  settings: Settings;
}
