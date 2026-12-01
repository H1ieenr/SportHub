import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';

import { ProductService } from '../../../../core/services/catalog/product/product.service';
import { Product } from '../../../../core/models/catalog/product/product.model';
import { ProductStatus } from '../../../../core/models/common/enum.model';
import {
  initialListPageState,
  applyPagedResult,
  ListPageState,
} from '../../../../core/models/common/list-page-state.model';

import { ConfirmDialogService } from '../../../../shared/service/confirm-dialog.service';
import { AlertService } from '../../../../shared/service/alert.service';
import { DecimalPipe } from '@angular/common';

import { IconDirective, IconService } from '@ant-design/icons-angular';
import { EyeFill, EditFill, DeleteFill, PlusCircleFill } from '@ant-design/icons-angular/icons';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    PageHeaderComponent,
    LoadingComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PaginationComponent,
    DecimalPipe,
    IconDirective,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnDestroy {
  private readonly productService = inject(ProductService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly alert = inject(AlertService);
  private readonly router = inject(Router);
  private readonly searchSubject = new Subject<string>();
  private readonly iconService = inject(IconService);

  readonly state = signal<ListPageState<Product>>(initialListPageState<Product>());

  readonly totalProductCount = signal<number | null>(null);
  readonly activeProductCount = signal<number | null>(null);
  readonly draftProductCount = signal<number | null>(null);

  readonly ProductStatus = ProductStatus;

  private statusFilter: ProductStatus | undefined;

  constructor() {
    this.iconService.addIcon(EyeFill, EditFill, DeleteFill, PlusCircleFill);
    this.loadData();
    this.loadStats();

    this.searchSubject.pipe(debounceTime(400), distinctUntilChanged()).subscribe((searchText) => {
      this.state.update((current) => ({
        ...current,
        searchText,
        pageNumber: 1,
      }));

      this.loadData();
    });
  }

  loadData(): void {
    const current = this.state();

    this.state.set({
      ...current,
      loading: true,
      errorMessage: null,
    });

    this.productService
      .getList({
        page_number: current.pageNumber,
        page_size: current.pageSize,
        search_text: current.searchText || undefined,
        status: this.statusFilter,
      })
      .subscribe({
        next: (result) => {
          this.state.update((state) => ({
            ...applyPagedResult(state, result),
            loading: false,
          }));
        },
        error: (error) => {
          this.state.update((state) => ({
            ...state,
            loading: false,
            errorMessage: error?.error?.message || 'Không tải được danh sách sản phẩm.',
          }));
        },
      });
  }

  onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  onStatusChange(value: string): void {
    this.statusFilter = value ? (Number(value) as ProductStatus) : undefined;

    this.state.update((state) => ({
      ...state,
      pageNumber: 1,
    }));

    this.loadData();
  }

  onPageChange(page: number): void {
    this.state.update((state) => ({
      ...state,
      pageNumber: page,
    }));

    this.loadData();
  }

  onRetry(): void {
    this.loadData();
  }

  onAddClick(): void {
    this.router.navigate(['/product/new']);
  }

  onViewClick(product: Product): void {
    this.router.navigate(['/product', product.id]);
  }

  onEditClick(product: Product): void {
    this.router.navigate(['/product', product.id, 'edit']);
  }

  async onDeleteClick(product: Product): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: `Bạn có chắc muốn xoá sản phẩm "${product.name}"?`,
    });

    if (!confirmed) return;

    this.productService.delete(product.id).subscribe({
      next: (result) => {
        if (result.is_success) {
          this.alert.success(result.message || 'Xoá sản phẩm thành công.');
          this.loadData();
          this.loadStats();
        } else {
          this.alert.error(result.message || 'Xoá sản phẩm thất bại.');
        }
      },
      error: (error) => {
        this.alert.error(error?.error?.message || 'Đã có lỗi khi xoá sản phẩm.');
      },
    });
  }

  onToggleFeatured(product: Product): void {
    this.productService.toggleFeatured(product.id).subscribe({
      next: (result) => {
        if (result.is_success) {
          this.alert.success(result.message || 'Đã cập nhật sản phẩm nổi bật.');
          this.loadData();
        } else {
          this.alert.error(result.message || 'Cập nhật thất bại.');
        }
      },
      error: (error) => {
        this.alert.error(error?.error?.message || 'Không cập nhật được sản phẩm nổi bật.');
      },
    });
  }

  statusLabel(status: ProductStatus): string {
    switch (status) {
      case ProductStatus.Draft:
        return 'Bản nháp';
      case ProductStatus.Active:
        return 'Đang bán';
      case ProductStatus.Inactive:
        return 'Ngừng bán';
      case ProductStatus.Discontinued:
        return 'Ngừng kinh doanh';
      default:
        return 'Không xác định';
    }
  }

  private loadStats(): void {
    this.productService.getList({ page_number: 1, page_size: 1 }).subscribe({
      next: (result) => this.totalProductCount.set(result.total_count),
    });

    this.productService
      .getList({
        page_number: 1,
        page_size: 1,
        status: ProductStatus.Active,
      })
      .subscribe({
        next: (result) => this.activeProductCount.set(result.total_count),
      });

    this.productService
      .getList({
        page_number: 1,
        page_size: 1,
        status: ProductStatus.Draft,
      })
      .subscribe({
        next: (result) => this.draftProductCount.set(result.total_count),
      });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
  }
}
