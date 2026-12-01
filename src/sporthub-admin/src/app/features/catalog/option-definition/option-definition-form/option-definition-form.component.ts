import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { OptionDefinitionService } from '../../../../core/services/catalog/category/option-definition/option-definition.service';
import { OptionValueService } from '../../../../core/services/catalog/category/option-value/option-value.service';
import { OptionDefinition } from '../../../../core/models/catalog/category/option-definition/option-definition.model';
import {
  CreateOptionValueItem,
  OptionValue,
} from '../../../../core/models/catalog/category/option-value/option-value.model';
import { AlertService } from '../../../../shared/service/alert.service';
import { ConfirmDialogService } from '../../../../shared/service/confirm-dialog.service';

export type OptionDefinitionFormMode = 'create' | 'edit' | 'view';

@Component({
  selector: 'app-option-definition-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './option-definition-form.component.html',
  styleUrl: './option-definition-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OptionDefinitionFormComponent implements OnInit {
  readonly activeModal = inject(NgbActiveModal);

  private readonly fb = inject(FormBuilder);
  private readonly definitionService = inject(OptionDefinitionService);
  private readonly valueService = inject(OptionValueService);
  private readonly alertService = inject(AlertService);
  private readonly confirmDialogService = inject(ConfirmDialogService);

  readonly editingValueId = signal<number | null>(null);
  readonly editingPendingValueIndex = signal<number | null>(null);
  readonly editValueText = signal('');
  readonly valueSaving = signal(false);

  mode: OptionDefinitionFormMode = 'create';
  definition: OptionDefinition | null = null;

  definitionId: number | null = null;

  readonly isViewMode = computed(() => this.mode === 'view');
  readonly submitting = signal(false);
  readonly optionValues = signal<OptionValue[]>([]);
  readonly pendingValues = signal<CreateOptionValueItem[]>([]);
  readonly newValueText = signal('');

  readonly form = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    is_active: [true],
  });

  get title(): string {
    if (this.mode === 'create') return 'Tạo Option Definition';
    if (this.mode === 'view') return 'Chi tiết Option Definition';
    return 'Cập nhật Option Definition';
  }

  ngOnInit(): void {
    if (this.definition) {
      this.definitionId = this.definition.id;
      this.form.patchValue({
        code: this.definition.code,
        name: this.definition.name,
        is_active: this.definition.is_active,
      });

      this.optionValues.set(
        [...(this.definition.option_values ?? [])].sort(
          (a, b) => a.display_order - b.display_order,
        ),
      );
    }

    if (this.mode !== 'create') {
      this.form.controls.code.disable();
    }

    if (this.isViewMode()) {
      this.form.disable();
    }
  }

  onAddValue(): void {
    const value = this.newValueText().trim();
    if (!value) return;

    const currentValues = [
      ...this.optionValues().map((item) => item.value),
      ...this.pendingValues().map((item) => item.value),
    ];

    if (currentValues.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) {
      this.alertService.error('Giá trị này đã có trong Definition.');
      return;
    }

    const displayOrder = currentValues.length + 1;

    if (!this.definitionId) {
      this.pendingValues.update((items) => [...items, { value, display_order: displayOrder }]);
      this.newValueText.set('');
      return;
    }

    this.valueService
      .create({
        option_definition_id: this.definitionId,
        create_option_values: [{ value, display_order: displayOrder }],
      })
      .subscribe({
        next: (result) => {
          if (!result.is_success) {
            this.alertService.error(result.message || 'Không thêm được giá trị.');
            return;
          }

          const created = result.data.filter((item) => item.success);

          this.optionValues.update((items) => [
            ...items,
            ...created.map((item) => ({
              id: item.id,
              option_definition_id: this.definitionId!,
              value: item.value,
              display_order: displayOrder,
            })),
          ]);

          const failed = result.data.find((item) => !item.success);
          if (failed) {
            this.alertService.error(failed.message || 'Không thêm được giá trị.');
          } else {
            this.newValueText.set('');
            this.alertService.success('Đã thêm giá trị.');
          }
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Không thêm được giá trị.');
        },
      });
  }

  onEditValue(item: OptionValue): void {
    const nextValue = window.prompt('Nhập giá trị mới:', item.value)?.trim();
    if (!nextValue || nextValue === item.value) return;

    this.valueService
      .update({
        id: item.id,
        value: nextValue,
        display_order: item.display_order,
      })
      .subscribe({
        next: (result) => {
          if (!result.is_success) {
            this.alertService.error(result.message || 'Không sửa được giá trị.');
            return;
          }

          this.optionValues.update((items) =>
            items.map((current) =>
              current.id === item.id ? { ...current, value: result.data.value } : current,
            ),
          );

          this.alertService.success('Đã cập nhật giá trị.');
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Không sửa được giá trị.');
        },
      });
  }

  async onDeleteValue(item: OptionValue): Promise<void> {
    const confirmed = await this.confirmDialogService.confirm({
      title: 'Xoá Option Value',
      message: `Bạn có chắc muốn xoá "${item.value}"?`,
      confirmText: 'Xoá',
      cancelText: 'Huỷ',
    });

    if (!confirmed) return;

    this.valueService.delete(item.id).subscribe({
      next: (result) => {
        if (!result.is_success) {
          this.alertService.error(result.message || 'Không xoá được giá trị.');
          return;
        }

        this.optionValues.update((items) => items.filter((current) => current.id !== item.id));

        this.alertService.success('Đã xoá giá trị.');
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Không xoá được giá trị.');
      },
    });
  }

  onEditPendingValue(index: number): void {
    const current = this.pendingValues()[index];
    if (!current) return;

    const nextValue = window.prompt('Nhập giá trị mới:', current.value)?.trim();
    if (!nextValue) return;

    this.pendingValues.update((items) =>
      items.map((item, i) => (i === index ? { ...item, value: nextValue } : item)),
    );
  }

  onDeletePendingValue(index: number): void {
    this.pendingValues.update((items) =>
      items.filter((_, i) => i !== index).map((item, i) => ({ ...item, display_order: i + 1 })),
    );
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const raw = this.form.getRawValue();

    if (this.mode === 'edit' && this.definitionId) {
      this.definitionService
        .update({
          id: this.definitionId,
          code: raw.code,
          name: raw.name,
          is_active: raw.is_active,
        })
        .subscribe({
          next: (result) => {
            this.submitting.set(false);

            if (!result.is_success) {
              this.alertService.error(result.message || 'Không cập nhật được.');
              return;
            }

            this.alertService.success('Đã cập nhật Option Definition.');
            this.activeModal.close(true);
          },
          error: (err) => {
            this.submitting.set(false);
            this.alertService.error(err?.error?.message || 'Không cập nhật được Definition.');
          },
        });

      return;
    }

    this.definitionService
      .create({
        code: raw.code,
        name: raw.name,
        create_option_values: this.pendingValues().map((item, index) => ({
          value: item.value,
          display_order: index + 1,
        })),
      })
      .subscribe({
        next: (result) => {
          this.submitting.set(false);

          if (!result.is_success) {
            this.alertService.error(result.message || 'Không tạo được Definition.');
            return;
          }

          this.alertService.success('Đã tạo Option Definition.');
          this.activeModal.close(true);
        },
        error: (err) => {
          this.submitting.set(false);
          this.alertService.error(err?.error?.message || 'Không tạo được Definition.');
        },
      });
  }

  onCancel(): void {
    if (this.submitting()) return;
    this.activeModal.dismiss();
  }

  startEditValue(item: OptionValue): void {
    this.editingValueId.set(item.id);
    this.editingPendingValueIndex.set(null);
    this.editValueText.set(item.value);
  }

  startEditPendingValue(index: number): void {
    const item = this.pendingValues()[index];
    if (!item) return;

    this.editingValueId.set(null);
    this.editingPendingValueIndex.set(index);
    this.editValueText.set(item.value);
  }

  cancelValueEdit(): void {
    this.editingValueId.set(null);
    this.editingPendingValueIndex.set(null);
    this.editValueText.set('');
  }

  private hasDuplicateValue(
    value: string,
    excludeValueId?: number,
    excludePendingIndex?: number,
  ): boolean {
    const normalized = value.trim().toLocaleLowerCase();

    const existsInSavedValues = this.optionValues().some(
      (item) => item.id !== excludeValueId && item.value.trim().toLocaleLowerCase() === normalized,
    );

    const existsInPendingValues = this.pendingValues().some(
      (item, index) =>
        index !== excludePendingIndex && item.value.trim().toLocaleLowerCase() === normalized,
    );

    return existsInSavedValues || existsInPendingValues;
  }

  saveEditValue(item: OptionValue): void {
    const value = this.editValueText().trim();

    if (!value) {
      this.alertService.error('Giá trị không được để trống.');
      return;
    }

    if (this.hasDuplicateValue(value, item.id)) {
      this.alertService.error('Giá trị này đã có trong Definition.');
      return;
    }

    if (value === item.value) {
      this.cancelValueEdit();
      return;
    }

    this.valueSaving.set(true);

    this.valueService
      .update({
        id: item.id,
        value,
        display_order: item.display_order,
      })
      .subscribe({
        next: (result) => {
          this.valueSaving.set(false);

          if (!result.is_success) {
            this.alertService.error(result.message || 'Không sửa được giá trị.');
            return;
          }

          this.optionValues.update((items) =>
            items.map((current) =>
              current.id === item.id ? { ...current, value: result.data.value } : current,
            ),
          );

          this.cancelValueEdit();
          this.alertService.success('Đã cập nhật giá trị.');
        },
        error: (err) => {
          this.valueSaving.set(false);
          this.alertService.error(err?.error?.message || 'Không sửa được giá trị.');
        },
      });
  }

  saveEditPendingValue(index: number): void {
    const value = this.editValueText().trim();

    if (!value) {
      this.alertService.error('Giá trị không được để trống.');
      return;
    }

    if (this.hasDuplicateValue(value, undefined, index)) {
      this.alertService.error('Giá trị này đã có trong Definition.');
      return;
    }

    this.pendingValues.update((items) =>
      items.map((item, i) => (i === index ? { ...item, value } : item)),
    );

    this.cancelValueEdit();
  }
}
