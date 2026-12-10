import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ManutencaoSalaStore } from '../../state/manutencao-sala.store';
import { SalaResponseDTO } from '../../models/manutencao-catalogo.model';
import { form, FormField, submit } from '@angular/forms/signals';
import { SalaFormModel, SalaRequestDTO } from '../../models/manutencao-sala.model';
import { formModel, initialSalaFormModel, salaSchema } from '../../utils/sala-form.schema';
import { FieldWrapperComponent } from '../../../../shared/layout/component/field-wrapper/field-wrapper.component';

@Component({
  selector: 'app-sala-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    FieldWrapperComponent,
    FormField
  ],
  template: `
    <div class="flex justify-between items-center px-6 pt-4 pb-2 border-b border-gray-300">
      <h2
        mat-dialog-title
        class="!font-bold !text-xl !text-blue-700 !m-0 !p-0 !flex !items-center gap-2"
      >
        <mat-icon>{{ isEdit ? 'edit' : 'meeting_room' }}</mat-icon>
        {{ isEdit ? 'Editar Sala' : 'Nova Sala' }}
      </h2>
      <button
        mat-icon-button
        type="button"
        mat-dialog-close
        aria-label="Fechar janela"
        class="!w-8 !h-8 !flex !items-center !justify-center !bg-blue-600 hover:!bg-blue-500 !text-white !rounded-full"
      >
        <mat-icon class="!scale-90">close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="!px-6 !pt-4 !pb-2 flex flex-col gap-2">
      <form autocomplete="off" class="flex flex-col gap-1">
        <!-- Nome / Identificação -->
        <app-field-wrapper [field]="salaForm.numeroIdentificacao()">
          <p class="mb-1.5 text-sm text-gray-600">Nome / Identificação da Sala</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Identificação da Sala</mat-label>
            <input
              matInput
              [formField]="salaForm.numeroIdentificacao"
              placeholder="Ex: Sala 101, Auditório, Protocolo"
            />
          </mat-form-field>
        </app-field-wrapper>

        <!-- Andar -->
        <app-field-wrapper [field]="salaForm.andar()">
          <p class="mb-1.5 text-sm text-gray-600">Andar</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Selecione o Andar</mat-label>
            <mat-select [formField]="salaForm.andar" placeholder="Selecione o Andar">
              @for (andar of store.andares(); track andar.codigo) {
                <mat-option [value]="andar.codigo">{{ andar.rotulo }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </app-field-wrapper>

        <!-- Descrição -->
        <app-field-wrapper [field]="salaForm.descricao()">
          <p class="mb-1.5 text-sm text-gray-600">Descrição (Opcional)</p>
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Descrição</mat-label>
            <textarea
              matInput
              rows="3"
              [formField]="salaForm.descricao"
              placeholder="Breve detalhamento ou setor de referência da sala"
            ></textarea>
          </mat-form-field>
        </app-field-wrapper>

        <!-- Status -->
        <div class="flex items-center pt-1 pb-2">
          <mat-slide-toggle
            color="primary"
            labelPosition="after"
            [checked]="salaForm.ativo().value()"
            (change)="salaForm.ativo().value.set($event.checked)"
          >
            <span class="text-sm font-medium text-gray-700">Sala Ativa</span>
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
        [disabled]="salaForm().invalid() || store.isSubmitting()"
        (click)="salvar()"
      >
        {{ store.isSubmitting() ? 'Salvando...' : (isEdit ? 'Salvar Alterações' : 'Cadastrar') }}
      </button>
    </mat-dialog-actions>
  `
})
export class SalaFormDialogComponent implements OnInit {
  // private readonly formModel = signal<SalaFormModel>({ ...initialSalaFormModel });
  readonly salaForm = form<SalaFormModel>(formModel, salaSchema);
  protected readonly store = inject(ManutencaoSalaStore);
  private readonly dialogRef = inject(MatDialogRef<SalaFormDialogComponent>);
  private readonly data = inject<SalaResponseDTO | null>(MAT_DIALOG_DATA);
  readonly isEdit = !!(this.data && this.data.id);

  ngOnInit() {
    this.store.ensureAndares();

    if (this.data?.id) {
      formModel.set({
        numeroIdentificacao: this.data.numeroIdentificacao,
        andar: this.data.andar,
        descricao: this.data.descricao ?? '',
        ativo: this.data.ativo
      });
    } else {
      formModel.set({ ...initialSalaFormModel });
    }
  }

  async salvar() {
    await submit(this.salaForm, async (formValues) => {
      const raw = formValues().value();
      if (!raw.andar) return;

      const payload: SalaRequestDTO = {
        numeroIdentificacao: raw.numeroIdentificacao.trim(),
        andar: raw.andar,
        descricao: raw.descricao.trim() || null,
        ativo: raw.ativo
      };

      this.store.salvarSala({
        isEdit: this.isEdit,
        id: this.data?.id,
        payload,
        onSuccess: () => this.dialogRef.close(true)
      });
    });
  }
}
