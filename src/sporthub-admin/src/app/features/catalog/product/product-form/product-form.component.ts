import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { signal } from '@angular/core';

import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { AlertService } from '../../../../shared/service/alert.service';

import { ProductService } from '../../../../core/services/catalog/product/product.service';
import { CategoryService } from '../../../../core/services/catalog/category/category.service';
import { BrandService } from '../../../../core/services/catalog/brand/brand.service';

import { ProductGetByIdResponse } from '../../../../core/models/catalog/product/product.model';
import { ProductStatus } from '../../../../core/models/common/enum.model';
import { Category } from '../../../../core/models/catalog/category/category.model';
import { Brand } from '../../../../core/models/catalog/brand/brand.model';

type ProductFormMode = 'create' | 'edit' | 'view';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PageHeaderComponent],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss',
})
export class ProductFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly brandService = inject(BrandService);
  private readonly alert = inject(AlertService);

  readonly loading = signal(false);

  readonly ProductStatus = ProductStatus;

  mode: ProductFormMode = 'create';
  productId: number | null = null;
  categories: Category[] = [];
  brands: Brand[] = [];

  submitting = false;
  private slugManuallyChanged = false;

  readonly form = this.fb.group({
    category_id: this.fb.control<number | null>(null, Validators.required),
    brand_id: this.fb.control<number | null>(null),
    name: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.required, Validators.maxLength(220)]],
    description: [''],
    base_price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    status: this.fb.control<ProductStatus>(ProductStatus.Draft, Validators.required),
    is_featured: [false],
  });

  get pageTitle(): string {
    if (this.mode === 'edit') return 'Chỉnh sửa sản phẩm';
    if (this.mode === 'view') return 'Chi tiết sản phẩm';
    return 'Thêm sản phẩm';
  }

  get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (id > 0) {
      this.productId = id;
      this.mode = this.router.url.endsWith('/edit') ? 'edit' : 'view';
    }

    if (this.isReadOnly) {
      this.form.disable();
    }

    this.loadOptions();

    if (this.productId) {
      this.loadProduct(this.productId);
    }
  }

  private loadOptions(): void {
    forkJoin({
      categories: this.categoryService.getAll({ active: true }),
      brands: this.brandService.getList({
        page_number: 1,
        page_size: 100,
        active: true,
      }),
    }).subscribe({
      next: ({ categories, brands }) => {
        this.categories = categories;
        this.brands = brands.results;
      },
      error: () => {
        this.alert.error('Không tải được danh mục hoặc thương hiệu.');
      },
    });
  }

  private loadProduct(id: number): void {
    this.loading.set(true);

    this.productService
      .getView(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (product) => {
          this.form.patchValue({
            category_id: product.category_id,
            brand_id: product.brand_id,
            name: product.name,
            slug: product.slug,
            description: product.description ?? '',
            base_price: product.base_price,
            status: product.status,
            is_featured: product.is_featured,
          });
        },
        error: (error) => {
          this.alert.error(error?.error?.message || 'Không tải được thông tin sản phẩm.');
        },
      });
  }

  onNameInput(): void {
    if (this.slugManuallyChanged) return;

    const name = this.form.controls.name.value ?? '';
    this.form.controls.slug.setValue(this.createSlug(name));
  }

  onSlugInput(): void {
    this.slugManuallyChanged = true;
  }

  private createSlug(value: string): string {
    return value
      .toLocaleLowerCase('vi')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onCancel(): void {
    this.router.navigate(['/product']);
  }

  onSubmit(): void {
    if (this.isReadOnly || this.submitting) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.warning('Bạn kiểm tra lại các trường bắt buộc nhé.');
      return;
    }

    const value = this.form.getRawValue();

    const payload = {
      category_id: Number(value.category_id),
      brand_id: value.brand_id ? Number(value.brand_id) : null,
      name: value.name!.trim(),
      slug: value.slug!.trim(),
      description: value.description?.trim() || null,
      base_price: Number(value.base_price),
      status: value.status!,
      is_featured: Boolean(value.is_featured),
    };

    this.submitting = true;

    const request$ =
      this.mode === 'edit' && this.productId
        ? this.productService.update({
            ...payload,
            id: this.productId,
          })
        : this.productService.create(payload);

    request$.subscribe({
      next: (result) => {
        this.submitting = false;

        if (!result.is_success) {
          this.alert.error(result.message || 'Lưu sản phẩm thất bại.');
          return;
        }

        this.alert.success(result.message || 'Lưu sản phẩm thành công.');
        this.router.navigate(['/product']);
      },
      error: (error) => {
        this.submitting = false;
        this.alert.error(error?.error?.message || 'Đã có lỗi khi lưu sản phẩm.');
      },
    });
  }
}
