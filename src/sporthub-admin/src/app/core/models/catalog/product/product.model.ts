import { ProductStatus } from "../../common/enum.model";
import { ProductVariant } from "./product-variant.model";
import { ProductImage } from "./product-image.model";
import { PaginationParams } from "../../common/api-response.model";

export interface Product {
    id: number;
    category_id: number;
    brand_id: number | null;
    name: string;
    slug: string;
    description: string | null;
    base_price: number;
    status: ProductStatus;
    is_featured: boolean;
    category_name: string | null;
    category_slug: string | null;
    brand_name: string | null;
    variants: ProductVariant[];
    images: ProductImage[];
    created_date: string;
    created_by: number;
    updated_date: string | null;
    updated_by: number;
}

export interface CreateProductPayload {
  category_id: number;
  brand_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  base_price: number;
  status: ProductStatus;
  is_featured: boolean;
}

export interface UpdateProductPayload extends CreateProductPayload {
  id: number;
}

export interface ProductGetByIdResponse extends Product {
  options: ProductOptionGroup[];
}

export interface ProductOptionGroup {
  option_definition_id: number;
  name: string;
  values: ProductOptionValueItem[];
}

export interface ProductOptionValueItem {
  option_value_id: number;
  value: string;
}

export interface ProductListParams extends PaginationParams {
  status?: ProductStatus | null;
  is_featured?: boolean | null;
}

export interface ProductListNoPagingParams {
  status?: ProductStatus | null;
  search_text?: string;
  is_featured?: boolean | null;
}