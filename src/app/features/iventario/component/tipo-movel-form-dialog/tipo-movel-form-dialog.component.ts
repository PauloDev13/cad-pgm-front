import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InventarioStore } from '../../state/inventario.store';
import { TipoMovelFormModel, TipoMovelRequest, TipoMovelResponse } from '../../models/tipo-movel.model';
import { initialTipoMovelModel, tipoMovelSchema } from '../../utils/inventario-form.schemas';
import { form, FormField, submit } from '@angular/forms/signals';
import { FieldWrapperComponent } from '../../../../shared/layout/component/field-wrapper/field-wrapper.component';

@Component({
  selector: 'app-tipo-movel-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    FormField,
    FieldWrapperComponent
  ],
  template: `
    <div class="flex justify-between items-center px-6 pt-4 pb-2 border-b border-gray-300">
      <h2 mat-dialog-title class="!font-bold !text-xl !text-blue-700 !m-0 !p-0 !flex !items-center gap-2">
        <mat-icon>{{ isEdit ? 'edit' : 'category' }}</mat-icon>
        {{ isEdit ? 'Editar Tipo de Bem' : 'Novo Tipo de Bem' }}
      </h2>
      <button
        mat-icon-button
        mat-dialog-close
        class="!w-8 !h-8 !flex !items-center !justify-center !bg-blue-600 hover:!bg-blue-500 !text-white !rounded-full"
      >
        <mat-icon class="!scale-90">close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="!px-6 !pt-4 !pb-2 flex flex-col gap-3">
      <form autocomplete="off" class="flex flex-col gap-2">
        <app-field-wrapper [field]="tipoForm.nome()">
          <p class="mb-1.5 text-sm text-gray-600">Nome do Tipo de Bem</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Nome</mat-label>
            <input
              matInput
              maxlength="100"
              [formField]="tipoForm.nome"
              placeholder="Ex: Cadeira Giratória, Mesa em L, Armário"
            />
          </mat-form-field>
        </app-field-wrapper>

        <app-field-wrapper [field]="tipoForm.descricao()">
          <p class="mb-1.5 text-sm text-gray-600">Descrição (Opcional)</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Descrição</mat-label>
            <textarea
              matInput
              rows="3"
              maxlength="255"
              [formField]="tipoForm.descricao"
              placeholder="Breve detalhamento sobre esta categoria de mobiliário"
            ></textarea>
          </mat-form-field>
        </app-field-wrapper>

        <div class="flex items-center pt-1 pb-2">
          <mat-slide-toggle
            color="primary"
            labelPosition="after"
            [checked]="tipoForm.ativo().value()"
            (change)="tipoForm.ativo().value.set($event.checked)"
          >
            <span class="text-sm font-medium text-gray-700">Tipo de Bem Ativo</span>
          </mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="!px-6 !py-3 bg-gray-50 !border-t !border-gray-300">
      <button mat-button type="button" mat-dialog-close class="!rounded-3xl">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        class="disabled:!bg-gray-200 disabled:!text-gray-400 !rounded-3xl !bg-blue-600 !text-white"
        [disabled]="tipoForm().invalid() || isSubmitting()"
        (click)="salvar()"
      >
        {{ isSubmitting() ? 'Salvando...' : (isEdit ? 'Salvar Alterações' : 'Cadastrar') }}
      </button>
    </mat-dialog-actions>
  `
})
export class TipoMovelFormDialogComponent implements OnInit {
  readonly isSubmitting = signal(false);
  protected readonly store = inject(InventarioStore);
  private readonly dialogRef = inject(MatDialogRef<TipoMovelFormDialogComponent>);
  private readonly data = inject<TipoMovelResponse | null>(MAT_DIALOG_DATA);
  readonly isEdit = !!(this.data && this.data.id);
  private readonly formModel = signal<TipoMovelFormModel>(
    { ...initialTipoMovelModel }
  );
  readonly tipoForm = form<TipoMovelFormModel>(this.formModel, tipoMovelSchema);

  ngOnInit() {
    if (this.data?.id) {
      this.formModel.set({
        nome: this.data.nome,
        descricao: this.data.descricao ?? '',
        ativo: this.data.ativo
      });
    } else {
      this.formModel.set({ ...initialTipoMovelModel });
    }
  }

  async salvar() {
    await submit(this.tipoForm, async (formValues) => {
      const raw = formValues().value();
      const payload: TipoMovelRequest = {
        nome: raw.nome.trim(),
        descricao: raw.descricao.trim() || null,
        ativo: raw.ativo
      };

      this.isSubmitting.set(true);
      this.store.salvarTipoMovel({
        isEdit: this.isEdit,
        id: this.data?.id,
        payload,
        onSuccess: () => {
          this.isSubmitting.set(false);
          this.dialogRef.close(true);
        }
      });
    });
  }
}
