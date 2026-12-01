export enum InventoryTransactionType {
  Receive = 1,
  AdjustIncrease = 2,
  AdjustDecrease = 3,
  Reserve = 4,
  Release = 5,
  Ship = 6,
  Return = 7
}

export interface InventoryItem {
  id: number;
  product_variant_id: number;
  sku: string;
  variant_name: string;
  product_id: number;
  product_name: string;
  quantity_on_hand: number;
  reserved_quantity: number;
  available_quantity: number;
  reorder_level: number;
  is_low_stock: boolean;
}

export interface ChangeStockPayload {
  product_variant_id: number;
  type: InventoryTransactionType;
  quantity: number;
  note: string | null;
}

export interface UpdateReorderLevelPayload {
  product_variant_id: number;
  reorder_level: number;
}

export interface InventoryTransaction {
  id: number;
  type: InventoryTransactionType;
  quantity: number;
  reference_type: string | null;
  reference_id: number | null;
  note: string | null;
  created_date: string;
  created_by: number;
}