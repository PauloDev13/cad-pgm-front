import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { caracteristicaSchema, initialCaracteristicaModel } from '../../utils/inventario-form.schemas';
import { InventarioStore } from '../../state/inventario.store';
import {
  CaracteristicaFormModel,
  DescricaoCaracteristicaRequest,
  DescricaoCaracteristicaResponse
} from '../../models/caracteristica.model';
import { form, FormField, submit } from '@angular/forms/signals';
import {
  CustomAutocompleteComponent
} from '../../../../shared/components/custom-autocomplete/custom-autocomplete.component';
import { FieldWrapperComponent } from '../../../../shared/layout/component/field-wrapper/field-wrapper.component';

export interface CaracteristicaDialogData {
  caracteristica?: DescricaoCaracteristicaResponse;
  tipoMovelIdSelecionado?: number | null;
}

@Component({
  selector: 'app-caracteristica-form-dialog',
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
    CustomAutocompleteComponent,
    FormField,
    FieldWrapperComponent
  ],
  template: `
    <div class="flex justify-between items-center px-6 pt-4 pb-2 border-b border-gray-300">
      <h2 mat-dialog-title class="!font-bold !text-xl !text-blue-700 !m-0 !p-0 !flex !items-center gap-2">
        <mat-icon>{{ isEdit ? 'edit' : 'list_alt' }}</mat-icon>
        {{ isEdit ? 'Editar Característica' : 'Nova Característica' }}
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
      @if (avisoTipoInativo()) {
        <div
          class="mb-2 p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs flex items-center gap-2">
          <mat-icon class="!text-base">warning</mat-icon>
          <span>
            O Tipo de Bem "{{ data?.caracteristica?.tipoMovelNome }}" encontra-se inativo. Selecione um Tipo de Bem ativo para salvar.
          </span>
        </div>
      }

      <form autocomplete="off" class="flex flex-col gap-2">
        <app-field-wrapper [field]="caracForm.tipoMovelId()">
          <p class="mb-1.5 text-sm text-gray-600">Tipo de Bem Vinculado</p>
          <app-custom-autocomplete
            [formField]="caracForm.tipoMovelId"
            [options]="store.tiposAtivosDropdown()"
            valueKey="id"
            displayKey="nome"
            label="Tipo de Bem"
            placeholder="Pesquise ou selecione o Tipo de Bem"
            [clearable]="true"
          />
        </app-field-wrapper>

        <app-field-wrapper [field]="caracForm.descricao()">
          <p class="mb-1.5 text-sm text-gray-600">Descrição da Característica</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Descrição</mat-label>
            <input
              matInput
              maxlength="150"
              [formField]="caracForm.descricao"
              placeholder="Ex: Couro sintético preto com braços reguláveis"
            />
          </mat-form-field>
        </app-field-wrapper>

        <div class="flex items-center pt-1 pb-2">
          <mat-slide-toggle
            color="primary"
            labelPosition="after"
            [checked]="caracForm.ativo().value()"
            (change)="caracForm.ativo().value.set($event.checked)"
          >
            <span class="text-sm font-medium text-gray-700">Característica Ativa</span>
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
        [disabled]="caracForm().invalid() || isSubmitting()"
        (click)="salvar()"
      >
        {{ isSubmitting() ? 'Salvando...' : (isEdit ? 'Salvar Alterações' : 'Cadastrar') }}
      </button>
    </mat-dialog-actions>
  `,
  styles: ``
})
export class CaracteristicaFormDialogComponent implements OnInit {
  readonly isSubmitting = signal(false);
  protected readonly store = inject(InventarioStore);
  protected readonly data = inject<CaracteristicaDialogData | null>(MAT_DIALOG_DATA);

  readonly isEdit = !!(this.data && this.data.caracteristica?.id);
  readonly avisoTipoInativo = computed(() => {
    const tipoId = this.data?.caracteristica?.tipoMovelId;
    const ativos = this.store.tiposAtivosDropdown();
    if (!this.isEdit || !tipoId || ativos.length === 0) return false;
    return !ativos.some((t) => t.id === tipoId);
  });
  private readonly dialogRef = inject(MatDialogRef<CaracteristicaFormDialogComponent>);
  private readonly formModel = signal<CaracteristicaFormModel>(
    { ...initialCaracteristicaModel }
  );
  readonly caracForm = form<CaracteristicaFormModel>(this.formModel, caracteristicaSchema);

  ngOnInit() {
    this.store.ensureTiposAtivos();

    if (this.isEdit && this.data?.caracteristica) {
      this.formModel.set({
        tipoMovelId: this.data.caracteristica.tipoMovelId,
        descricao: this.data.caracteristica.descricao,
        ativo: this.data.caracteristica.ativo
      });
    } else {
      this.formModel.set({
        ...initialCaracteristicaModel,
        tipoMovelId: this.data?.tipoMovelIdSelecionado ?? null
      });
    }
  }

  async salvar() {
    await submit(this.caracForm, async (formValues) => {
      const raw = formValues().value();
      const payload: DescricaoCaracteristicaRequest = {
        tipoMovelId: raw.tipoMovelId!,
        descricao: raw.descricao.trim(),
        ativo: raw.ativo
      };

      this.isSubmitting.set(true);
      this.store.salvarCaracteristica({
        isEdit: this.isEdit,
        id: this.data?.caracteristica?.id,
        payload,
        onSuccess: () => {
          this.isSubmitting.set(false);
          this.dialogRef.close(true);
        }
      });
    });
  }
}
