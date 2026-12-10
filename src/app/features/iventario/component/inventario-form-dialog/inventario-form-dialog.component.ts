import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { InventarioFormModel, InventarioRequest, InventarioResponse } from '../../models/inventario.model';
import { InventarioStore } from '../../state/inventario.store';
import { InventarioService } from '../../services/inventario.service';
import { CaracteristicaService } from '../../services/caracteristica.service';
import { ManutencaoLocalizacaoService } from '../../../manutencao/services/manutencao-localizacao.service';
import { NotificationService } from '../../../../shared/service/NotificationSnackbar.service';
import { ErrorHandlerService } from '../../../../shared/service/error-handler.service';
import { CustomDeleteService } from '../../../../shared/service/custom-delete.service';
import { initialInventarioModel, inventarioSchema } from '../../utils/inventario-form.schemas';
import { form, FormField, submit } from '@angular/forms/signals';
import { AndarCodigo, SalaOption } from '../../models/inventario-enums.model';
import { DescricaoCaracteristicaResponse } from '../../models/caracteristica.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { FieldWrapperComponent } from '../../../../shared/layout/component/field-wrapper/field-wrapper.component';
import {
  CustomAutocompleteComponent
} from '../../../../shared/components/custom-autocomplete/custom-autocomplete.component';
import { InventarioFotoPreviewComponent } from '../inventario-foto-preview/inventario-foto-preview.component';
import { NgxMaskDirective } from 'ngx-mask';

@Component({
  selector: 'app-inventario-form-dialog',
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
    FieldWrapperComponent,
    FormField,
    CustomAutocompleteComponent,
    InventarioFotoPreviewComponent,
    NgxMaskDirective
  ],
  template: `
    <div class="flex justify-between items-center px-6 pt-4 pb-2 border-b border-gray-200">
      <h2 mat-dialog-title class="!font-bold !text-xl !text-blue-700 !m-0 !p-0 !flex !items-center gap-2">
        <mat-icon>{{ editingId() ? 'edit' : 'inventory' }}</mat-icon>
        {{ editingId() ? 'Editar Item Patrimonial' : 'Cadastrar Item Patrimonial' }}
      </h2>
      <button
        mat-icon-button
        mat-dialog-close
        class="!w-8 !h-8 !flex !items-center !justify-center !bg-blue-600 hover:!bg-blue-500 !text-white !rounded-full"
      >
        <mat-icon class="!scale-90">close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="!px-6 !py-4 !max-h-[78vh] custom-scrollbar">
      @if (avisoEntidadeInativa()) {
        <div
          class="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs flex items-center gap-2">
          <mat-icon class="!text-base">warning</mat-icon>
          <span>{{ avisoEntidadeInativa() }}</span>
        </div>
      }

      <form autocomplete="off" class="flex flex-col gap-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <app-field-wrapper [field]="itemForm.numeroTombo()">
            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Número do Tombo</mat-label>
              <input
                matInput
                mask="9999999999"
                (blur)="formatarNumeroTombo()"
                [formField]="itemForm.numeroTombo"
                placeholder="Ex: 0000000123"
              />
            </mat-form-field>
          </app-field-wrapper>

          <app-field-wrapper [field]="itemForm.estadoConservacao()">
            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Estado de Conservação</mat-label>
              <mat-select [formField]="itemForm.estadoConservacao" placeholder="Selecione o estado">
                @for (est of store.estadosConservacao(); track est.codigo) {
                  <mat-option [value]="est.codigo">{{ est.rotulo }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </app-field-wrapper>
        </div>

        <!-- Cascata 1: Tipo de Bem -> Característica -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <app-field-wrapper [field]="itemForm.tipoMovelId()">
            <app-custom-autocomplete
              [formField]="itemForm.tipoMovelId"
              [options]="store.tiposAtivosDropdown()"
              valueKey="id"
              displayKey="nome"
              label="Tipo de Bem"
              placeholder="Selecione o Tipo de Bem"
              (selectionChange)="onTipoMovelChange($event)"
              [clearable]="true"
            />
          </app-field-wrapper>

          <app-field-wrapper [field]="itemForm.descricaoCaracteristicaId()">
            <app-custom-autocomplete
              [formField]="itemForm.descricaoCaracteristicaId"
              [options]="caracteristicasDisponiveis()"
              valueKey="id"
              displayKey="descricao"
              label="Característica"
              placeholder="Selecione a Característica"
              [clearable]="true"
            />
            @if (semCaracteristicasParaTipo()) {
              <p class="text-[11px] text-amber-700 mt-1 px-1 m-0">
                Nenhuma característica ativa para este tipo. Cadastre na aba Características.
              </p>
            }
          </app-field-wrapper>
        </div>

        <!-- Cascata 2: Andar -> Sala -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <app-field-wrapper [field]="itemForm.andar()">
            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Andar</mat-label>
              <mat-select
                [formField]="itemForm.andar"
                (selectionChange)="onAndarChange($event.value)"
                placeholder="Selecione o Andar"
              >
                @for (andar of store.andares(); track andar.codigo) {
                  <mat-option [value]="andar.codigo">{{ andar.rotulo }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </app-field-wrapper>

          <app-field-wrapper [field]="itemForm.salaId()">
            <app-custom-autocomplete
              [formField]="itemForm.salaId"
              [options]="salasDisponiveis()"
              valueKey="id"
              displayKey="numeroIdentificacao"
              label="Sala"
              placeholder="Selecione a Sala"
              [clearable]="true"
            />
          </app-field-wrapper>
        </div>

        <app-field-wrapper [field]="itemForm.observacao()">
          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
            <mat-label>Observação (Opcional)</mat-label>
            <textarea matInput rows="3" [formField]="itemForm.observacao"></textarea>
          </mat-form-field>
        </app-field-wrapper>

        <div>
          <span class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Foto do Mobiliário
          </span>
          <app-inventario-foto-preview
            [itemId]="editingId()"
            [possuiFoto]="possuiFotoAtual()"
            [refreshKey]="fotoRefreshKey()"
            (fileSelected)="selectedFile.set($event)"
            (removeFotoRequested)="removerFotoExistente()"
          />
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="!px-6 !py-3 bg-gray-50 !border-t !border-gray-200">
      <button mat-button type="button" (click)="fechar()" class="!rounded-3xl">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        class="!rounded-3xl !bg-blue-600 !text-white disabled:!bg-gray-200 disabled:!text-gray-400"
        [disabled]="itemForm().invalid() || isSubmitting()"
        (click)="salvar()"
      >
        {{ isSubmitting() ? 'Salvando...' : (editingId() ? 'Salvar Alterações' : 'Cadastrar') }}
      </button>
    </mat-dialog-actions>
  `
})
export class InventarioFormDialogComponent implements OnInit {
  // Signals
  readonly fotoRefreshKey = signal<number>(0);
  readonly selectedFile = signal<File | null>(null);
  readonly isSubmitting = signal<boolean>(false);
  readonly houveMutacao = signal<boolean>(false);
  readonly avisoEntidadeInativa = signal<string | null>(null);
  readonly caracteristicasDisponiveis = signal<DescricaoCaracteristicaResponse[]>([]);
  readonly semCaracteristicasParaTipo = signal<boolean>(false);
  readonly salasDisponiveis = signal<SalaOption[]>([]);
  protected readonly store = inject(InventarioStore);
  // Injeção de dependências
  private readonly dialogRef = inject(MatDialogRef<InventarioFormDialogComponent>);
  private readonly data = inject<InventarioResponse | null>(MAT_DIALOG_DATA);
  readonly editingId = signal<number | null>(this.data?.id ?? null);
  readonly possuiFotoAtual = signal<boolean>(this.data?.possuiFoto ?? false);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inventarioService = inject(InventarioService);
  private readonly caracteristicaService = inject(CaracteristicaService);
  private readonly localizacaoService = inject(ManutencaoLocalizacaoService);
  private readonly notificationService = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly confirmService = inject(CustomDeleteService);
  // Forms
  private readonly formModel = signal<InventarioFormModel>(
    { ...initialInventarioModel }
  );
  readonly itemForm = form(this.formModel, inventarioSchema);

  ngOnInit() {
    this.store.ensureTiposAtivos();
    this.store.ensureAndares();
    this.store.ensureEstadosConservacao();

    if (this.data) {
      this.hidratarEdicao(this.data);
    }
  }

  onTipoMovelChange(tipoMovelId: number | null) {
    // Limpa imediatamente o combo filho e a lista anterior
    this.itemForm.descricaoCaracteristicaId().value.set(null);
    this.caracteristicasDisponiveis.set([]);
    this.semCaracteristicasParaTipo.set(false);

    if (!tipoMovelId) return;

    this.caracteristicaService
      .listarAtivasPorTipo(tipoMovelId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          this.caracteristicasDisponiveis.set(lista);
          this.semCaracteristicasParaTipo.set(lista.length === 0);
        },
        error: (err) => this.errorHandler.handle(err, 'Características')
      });
  }

  onAndarChange(andar: AndarCodigo | null) {
    // Limpa imediatamente a sala e a lista anterior
    this.itemForm.salaId().value.set(null);
    this.salasDisponiveis.set([]);

    if (!andar) return;

    this.localizacaoService
      .listarSalasPorAndar(andar)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (salas) => this.salasDisponiveis.set(salas),
        error: (err) => this.errorHandler.handle(err, 'Salas')
      });
  }

  async salvar() {
    await submit(this.itemForm, async (formValues) => {
      const raw = formValues().value();
      const payload: InventarioRequest = {
        numeroTombo: this.formatarNumeroTombo(),
        tipoMovelId: raw.tipoMovelId!,
        descricaoCaracteristicaId: raw.descricaoCaracteristicaId!,
        andar: raw.andar!,
        salaId: raw.salaId!,
        estadoConservacao: raw.estadoConservacao!,
        observacao: raw.observacao.trim() || null
      };

      const idAtual = this.editingId();
      const isEdit = idAtual !== null;
      const req$ = isEdit
        ? this.inventarioService.atualizar(idAtual, payload)
        : this.inventarioService.criar(payload);

      this.isSubmitting.set(true);
      req$
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.isSubmitting.set(false))
        )
        .subscribe({
          next: (saved) => {
            this.houveMutacao.set(true);
            const foto = this.selectedFile();

            if (foto) {
              this.enviarFotoPosSave(saved.id, isEdit);
              return;
            }

            this.notificationService.success(
              `Item patrimonial ${isEdit ? 'atualizado' : 'cadastrado'} com sucesso!`,
              'Inventário'
            );
            this.dialogRef.close(true);
          },
          error: (err) => this.errorHandler.handle(err, isEdit ? 'Atualizar Bem' : 'Cadastrar Bem')
        });
    });
  }

  async removerFotoExistente() {
    const id = this.editingId();
    if (!id) return;

    const confirmado = await this.confirmService.confirm({
      title: 'Remover foto',
      message: 'Deseja remover permanentemente a foto deste item patrimonial?'
    });
    if (!confirmado) return;

    this.inventarioService
      .removerFoto(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.possuiFotoAtual.set(false);
          this.houveMutacao.set(true);
          this.fotoRefreshKey.update((k) => k + 1);
          this.notificationService.success('Foto removida com sucesso!', 'Inventário');
        },
        error: (err) => this.errorHandler.handle(err, 'Remover Foto')
      });
  }

  fechar() {
    this.dialogRef.close(this.houveMutacao());
  }

  // Inclui zeros a esquerda do número digitado até completar dez dígitos
  formatarNumeroTombo(): string {
    const field = this.itemForm.numeroTombo();
    const value = field.value().trim();

    if (!value) return '';

    const numeroFormatado = value.padStart(10, '0');

    field.value.set(numeroFormatado);

    return numeroFormatado;
  }

  private hidratarEdicao(item: InventarioResponse) {
    // Carrega listas cascateadas antes de hidratar o formModel (evita apagar os IDs salvos)
    forkJoin({
      caracteristicas: this.caracteristicaService.listarAtivasPorTipo(item.tipoMovelId),
      salas: this.localizacaoService.listarSalasPorAndar(item.andar)
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ caracteristicas, salas }) => {
          this.caracteristicasDisponiveis.set(caracteristicas);
          this.salasDisponiveis.set(salas);

          this.formModel.set({
            numeroTombo: item.numeroTombo,
            tipoMovelId: item.tipoMovelId,
            descricaoCaracteristicaId: item.descricaoCaracteristicaId,
            andar: item.andar,
            salaId: item.salaId,
            estadoConservacao: item.estadoConservacao,
            observacao: item.observacao ?? ''
          });

          const caracAtiva = caracteristicas.some((c) => c.id === item.descricaoCaracteristicaId);
          const salaAtiva = salas.some((s) => s.id === item.salaId);

          if (!caracAtiva || !salaAtiva) {
            this.avisoEntidadeInativa.set(
              'A característica ou sala vinculada anteriormente encontra-se inativa. Selecione uma opção ativa antes de salvar.'
            );
          }
        },
        error: (err) => this.errorHandler.handle(err, 'Carregar Edição')
      });
  }

  private enviarFotoPosSave(itemId: number, isEdit: boolean) {
    const file = this.selectedFile();

    if (!file) return;

    this.isSubmitting.set(true);
    this.inventarioService
      .uploadFoto(itemId, file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => {
          this.notificationService.success(
            `Item ${isEdit ? 'atualizado' : 'cadastrado'} e foto enviada com sucesso!`,
            'Inventário'
          );
          this.dialogRef.close(true);
        },
        error: (err) => {
          // Promove imediatamente para modo edição evitando duplicação de POST
          this.editingId.set(itemId);
          this.errorHandler.handle(err, 'Upload da Foto');
          this.notificationService.warning(
            'Os dados do bem foram salvos, mas o envio da foto falhou. Selecione outra foto ou feche para continuar.',
            'Envio Parcial'
          );
        }
      });
  }
}
