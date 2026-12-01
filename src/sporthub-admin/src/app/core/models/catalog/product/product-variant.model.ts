import { ProductVariantOptionValue } from "./product-variant-option-value.model";
import { ProductImage } from "./product-image.model";

export interface ProductVariant {
    id: number;
    product_id: number;
    sku: string;
    name: string;
    cost_price: number;
    sale_price: number;
    is_active: boolean;
    value_json: unknown | null;

    option_values: ProductVariantOptionValue[];
    images: ProductImage[];
}

export interface CreateProductVariantPayload {
  product_id: number;
  sku: string;
  name: string;
  cost_price: number;
  sale_price: number;
  is_active: boolean;
  value_json: unknown | null;
  option_values: CreateProductVariantOptionValue[];

  initial_quantity: number;
  reorder_level: number;
}

export interface CreateProductVariantOptionValue {
  option_definition_id: number;
  option_value_id: number;
}

export interface CreateBatchProductVariantPayload {
  product_id: number;
  product_variants: CreateBatchProductVariantItem[];
}

export type CreateBatchProductVariantItem =
  Omit<CreateProductVariantPayload, 'product_id'>;

export interface UpdateProductVariantPayload
  extends CreateProductVariantPayload {
  id: number;
}