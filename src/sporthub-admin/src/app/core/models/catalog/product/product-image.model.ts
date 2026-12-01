export interface ProductImage {
    id: number;
    product_id: number;
    product_variant_id: number | null;
    image_url: string;
    display_order: number;
    is_primary: boolean;
}

export interface CreateProductImagePayload {
  product_id: number;
  product_variant_id: number | null;
  file_image: File;
  display_order: number;
  is_primary: boolean;
}

export interface CreateBatchProductImagePayload {
  product_id: number;
  product_variant_id: number | null;
  product_images: CreateBatchProductImageItem[];
}

export interface CreateBatchProductImageItem {
  file_image: File;
  display_order: number;
  is_primary: boolean;
}