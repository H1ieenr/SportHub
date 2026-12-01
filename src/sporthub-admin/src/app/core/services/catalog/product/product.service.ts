import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  OperationResult,
  PagedResult,
  PaginationParams,
} from '../../../../core/models/common/api-response.model';
import {
  Product,
  CreateProductPayload,
  ProductGetByIdResponse,
  UpdateProductPayload,
  ProductListNoPagingParams,
  ProductListParams
} from '../../../models/catalog/product/product.model';
import { ProductStatus } from '../../../models/common/enum.model';
import { environment } from '../../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/sporthub/admin/product`;

  getList(params: ProductListParams): Observable<PagedResult<Product>> {
    let httpParams = new HttpParams()
      .set('page_number', String(params.page_number))
      .set('page_size', String(params.page_size));

    if (params.sort_by) {
      httpParams = httpParams.set('sort_by', params.sort_by);
    }

    if (params.sort_dir) {
      httpParams = httpParams.set('sort_dir', params.sort_dir);
    }

    if (params.search_text) {
      httpParams = httpParams.set('search_text', params.search_text);
    }

    if (params.status !== undefined && params.status !== null) {
      httpParams = httpParams.set('status', String(params.status));
    }

    if (params.is_featured !== undefined && params.is_featured !== null) {
      httpParams = httpParams.set('is_featured', String(params.is_featured));
    }

    return this.http
      .get<OperationResult<PagedResult<Product>>>(`${this.apiUrl}/list`, {
        params: httpParams,
      })
      .pipe(map((response) => response.data));
  }

  getAll(params: ProductListNoPagingParams = {}): Observable<Product[]> {
    let httpParams = new HttpParams();

    if (params.search_text) {
      httpParams = httpParams.set('search_text', params.search_text);
    }

    if (params.status !== undefined && params.status !== null) {
      httpParams = httpParams.set('status', String(params.status));
    }

    if (params.is_featured !== undefined && params.is_featured !== null) {
      httpParams = httpParams.set('is_featured', String(params.is_featured));
    }

    return this.http
      .get<OperationResult<Product[]>>(`${this.apiUrl}/list-nopaging`, {
        params: httpParams,
      })
      .pipe(map((response) => response.data));
  }

  getView(id: number): Observable<ProductGetByIdResponse> {
    const params = new HttpParams().set('id', String(id));

    return this.http
      .get<OperationResult<ProductGetByIdResponse>>(`${this.apiUrl}/view`, {
        params,
      })
      .pipe(map((response) => response.data));
  }

  create(payload: CreateProductPayload): Observable<OperationResult<Product>> {
    return this.http.post<OperationResult<Product>>(`${this.apiUrl}/create`, payload);
  }

  update(payload: UpdateProductPayload): Observable<OperationResult<Product>> {
    return this.http.post<OperationResult<Product>>(`${this.apiUrl}/update`, payload);
  }

  delete(id: number): Observable<OperationResult<boolean>> {
    return this.http.post<OperationResult<boolean>>(`${this.apiUrl}/delete`, { id });
  }

  toggleFeatured(id: number): Observable<OperationResult<boolean>> {
    return this.http.post<OperationResult<boolean>>(`${this.apiUrl}/feature`, { id });
  }
}
