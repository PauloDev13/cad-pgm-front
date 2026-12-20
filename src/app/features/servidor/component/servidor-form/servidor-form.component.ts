import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
  untracked
} from '@angular/core';
import { ServidorService } from '../../services/servidor.service';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { BaseEntityDTO, ServidorRequestDTO, ServidorResponseDTO, TabId } from '../../models/servidor.model';
import { form, FormField } from '@angular/forms/signals';
import { finalize, switchMap } from 'rxjs';
import { AutocompleteComponent } from '../../../../shared/components/autocomplete/autocomplete.component';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { CustomSelectComponent } from '../../../../shared/components/custom-select/custom-select.component';
import { MatIconModule } from '@angular/material/icon';
import { NgxMaskDirective } from 'ngx-mask';
import { FieldWrapperComponent } from '../../../../shared/layout/component/field-wrapper/field-wrapper.component';
import { NotificationService } from '../../../../shared/service/NotificationSnackbar.service';
import { ErrorHandlerService } from '../../../../shared/service/error-handler.service';
import { DateTime } from 'luxon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { initialDataServidor, subscriptionSchema } from '../../utils/subscription-servidor';
import { ServidoresStore } from '../../store/servidor.store';
import { MatTabsModule } from '@angular/material/tabs';
import { DocumentManagerComponent } from '../document-manager-dialog/document-manager.component';
import { VinculosPermissoesComponent } from '../vinculos-permissoes/vinculos-permissoes.component';
import { AuthStore } from '../../../../core/auth/store/auth.store';
import { DominioService } from '../../services/dominio.service';

// Modelo do formulário: os IDs de relacionamento podem ficar null enquanto o usuário ainda não selecionou
export type FormModel = Required<Omit<ServidorRequestDTO,
  'cargoId' | 'setorId' | 'lotacaoId' | 'statusId' | 'vinculoId'>> & {
  cargoId: number | null;
  setorId: number | null;
  lotacaoId: number | null;
  statusId: number | null;
  vinculoId: number | null;
};

// Dados que chegam ao dialog (action/payload legado/id)
export interface ServidorFormDialogData {
  action?: string;
  payload?: ServidorResponseDTO;
  id?: number;
}

@Component({
  selector: 'app-cad-form.component',
  imports: [
    FormField,
    MatIconModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatAutocompleteModule,
    AutocompleteComponent,
    CustomSelectComponent,
    NgxMaskDirective,
    FieldWrapperComponent,
    MatTabsModule,
    DocumentManagerComponent,
    VinculosPermissoesComponent
  ],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex justify-between items-center pr-6 pt-0 pb-0 border-gray-300 border-b">
      <h2
        mat-dialog-title
        class="!font-bold !text-xl !text-blue-700 !pl-8 !m-0 !flex !items-center">
        <mat-icon class="!mr-1">{{ isEdit ? 'edit' : 'person_add' }}</mat-icon>
        @if (isReactivate) {
          Readmitir:<span class="pl-4 text-gray-600 font-medium">{{ payload?.nome }}</span>
        } @else if (isEdit) {
          Editar Servidor
        } @else {
          Novo Servidor
        }
      </h2>
      <button
        mat-icon-button
        mat-dialog-close
        class="!w-8 !h-8 !flex !items-center !justify-center !bg-blue-600 hover:!bg-blue-500
          !text-white !rounded-full"
      >
        <mat-icon class="!scale-90">close</mat-icon>
      </button>
    </div>
    <div class="flex flex-col w-full h-[calc(100dvh-120px)] max-h-[calc(100dvh-120px)]
                sm:h-[700px] sm:max-h-[92vh] overflow-hidden bg-white rounded-xl">
      <div class="flex-1 min-h-0 w-full overflow-hidden">
        <mat-tab-group
          [selectedIndex]="activeTabIndex()"
          (selectedIndexChange)="activeTabIndex.set($event)"
          animationDuration="0ms"
          class="w-full h-full min-h-0 p-2 custom-folder-tabs">
          <mat-tab label="Dados Pessoais e Funcionais">
            <mat-dialog-content class="!px-6 !pb-1 !pt-1 !mt-2">
              <form autocomplete="off" class="flex flex-col gap-4">
                <div>
                  <h3
                    class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 border-b
                           pb-1 mt-2">
                    Dados Pessoais
                  </h3>

                  <div class="flex flex-col gap-y-3">
                    <div class="flex flex-col sm:flex-row gap-3">
                      <!-- input de seleção da foto-->
                      <input
                        type="file"
                        #fileInput
                        class="hidden"
                        accept=".jpg,.jpeg,.png"
                        (change)="onSelectedPhoto($event)">

                      <div class="shrink-0 flex items-start justify-center sm:justify-start">
                        <div
                          class="w-[2.5cm] h-[3.5cm] rounded-xl border border-gray-300 overflow-hidden
                        relative shadow-sm bg-white group cursor-pointer transition-all
                         duration-300 hover:shadow-md hover:border-blue-400 active:scale-95"
                          (click)="fileInput.click()"
                          matTooltip="Clique para alterar a foto"
                        >
                          <img
                            [src]="photoUrl()"
                            alt="Foto do Servidor"
                            class="object-cover w-full h-full"
                          />
                          <div
                            class="hidden sm:flex absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100
                          transition-opacity duration-300 items-center justify-center">
                            <mat-icon class="!text-white scale-150">photo_camera</mat-icon>
                          </div>

                          <div
                            class="sm:hidden absolute bottom-0 inset-x-0 bg-black/50 py-0.5 flex
                           justify-center items-center">
                            <mat-icon class="!text-white scale-75 !m-0 !p-0">photo_camera</mat-icon>
                          </div>

                          @if (isUploadingPhoto()) {
                            <div class="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
                              <mat-spinner diameter="30"></mat-spinner>
                            </div>
                          }
                        </div>
                      </div>

                      <!-- Nome-->
                      <div class="flex-1 flex flex-col gap-y-3 justify-center">
                        <app-field-wrapper [field]="servidorForm.nome()">
                          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                            <mat-label>Nome Completo</mat-label>
                            <input matInput [formField]="servidorForm.nome" placeholder="Ex: João da Silva" />
                          </mat-form-field>
                        </app-field-wrapper>

                        <!-- Filiação-->
                        <app-field-wrapper [field]="servidorForm.filiacao()">
                          <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                            <mat-label>Filiação (Nome da Mãe/Pai)</mat-label>
                            <input matInput [formField]="servidorForm.filiacao" />
                          </mat-form-field>
                        </app-field-wrapper>
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-3">
                      <!-- CPF-->
                      <app-field-wrapper [field]="servidorForm.cpf()">
                        <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                          <mat-label>CPF</mat-label>
                          <input
                            matInput
                            [formField]="servidorForm.cpf"
                            placeholder="Somente números"
                            mask="000.000.000-00" />
                        </mat-form-field>
                      </app-field-wrapper>

                      <!-- Data Nascimento-->
                      <app-field-wrapper [field]="servidorForm.dataNascimento()">
                        <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                          <mat-label>Data de Nascimento</mat-label>
                          <input
                            matInput
                            class="text-right"
                            [formField]="servidorForm.dataNascimento"
                            mask="00/00/0000"
                            [dropSpecialCharacters]="false"
                            placeHolder="Data como 'DD/MM/YYYY'" />
                        </mat-form-field>
                      </app-field-wrapper>

                      <!-- gênero-->
                      <app-custom-select
                        label="Gênero"
                        placeholder="Selecione..."
                        [field]="servidorForm.genero()"
                        [options]="servidoresStore.generos()" />

                      <!-- Celular-->
                      <app-field-wrapper [field]="servidorForm.telefone()">
                        <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                          <mat-label>Celular</mat-label>
                          <input mask="(00) 0 0000-0000" matInput [formField]="servidorForm.telefone" />
                        </mat-form-field>
                      </app-field-wrapper>
                    </div>


                    <div class="grid grid-cols-1 md:grid-cols-2 gap-x-3">
                      <!-- E-mail pessoal-->
                      <app-field-wrapper [field]="servidorForm.emailPessoal()">
                        <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                          <mat-label>E-mail Pessoal</mat-label>
                          <input matInput [formField]="servidorForm.emailPessoal" type="email" />
                        </mat-form-field>
                      </app-field-wrapper>

                      <!-- E-mail institucional-->
                      <app-field-wrapper [field]="servidorForm.emailInstitucional()">
                        <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                          <mat-label>E-mail Institucional</mat-label>
                          <input matInput [formField]="servidorForm.emailInstitucional" type="email" />
                        </mat-form-field>
                      </app-field-wrapper>
                    </div>

                    <!-- Endereço-->
                    <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                      <mat-label>Endereço Completo</mat-label>
                      <input
                        matInput
                        [formField]="servidorForm.endereco"
                        placeholder="Rua, Número, Bairro, Cidade, UF, CEP" />
                    </mat-form-field>
                  </div>
                </div>

                <div>
                  <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 border-b
                    pb-1 mt-0">
                    Vínculo Funcional
                  </h3>

                  <div class="grid grid-cols-1 md:grid-cols-12 gap-x-3 mb-2">
                    <!-- Vínculo-->
                    <app-list-autocomplete
                      class="md:col-span-4"
                      [data]="servidoresStore.vinculos()"
                      label="Vínculo"
                      placeholder="Pesquisar..."
                      [selectedId]="servidorModel().vinculoId"
                      (selectedIdChange)="onAutocompleteChange('vinculoId', $event)"
                      [hasExternalError]="servidorForm.vinculoId().invalid()"
                      [errorMessage]="servidorForm.vinculoId().invalid()
                  ? servidorForm.vinculoId().errors()[0]?.message
                  : ''"
                      [externalTouched]="servidorForm.vinculoId().touched()" />

                    <!-- Matrícula-->
                    <app-field-wrapper
                      class="md:col-span-2"
                      [field]="servidorForm.matricula()">
                      <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                        <mat-label>Matrícula</mat-label>
                        @if (isTerceirizado) {
                          <input
                            matInput
                            [formField]="servidorForm.matricula"
                            placeholder="Ex: T032"
                          />

                        } @else {
                          <input
                            matInput
                            [formField]="servidorForm.matricula"
                            [mask]="'0.000-0||00.000-0||000.000-0||0000.000-0'"
                            [dropSpecialCharacters]="true"
                          />
                        }
                      </mat-form-field>
                    </app-field-wrapper>

                    <!-- Setor-->
                    <app-list-autocomplete
                      class="md:col-span-6"
                      [data]="servidoresStore.setores()"
                      label="Setor"
                      placeholder="Pesquisar..."
                      [selectedId]="servidorModel().setorId"
                      (selectedIdChange)="onAutocompleteChange('setorId', $event)"
                      [hasExternalError]="servidorForm.setorId().invalid()"
                      [errorMessage]="servidorForm.setorId().invalid()
                      ? servidorForm.setorId().errors()[0]?.message
                      : ''"
                      [externalTouched]="servidorForm.setorId().touched()" />
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-12 gap-x-3 mb-2">
                    <!-- Cargo-->
                    <app-list-autocomplete
                      class="md:col-span-5"
                      [data]="servidoresStore.cargos()"
                      label="Cargo"
                      placeholder="Pesquisar..."
                      [selectedId]="servidorModel().cargoId"
                      (selectedIdChange)="onAutocompleteChange('cargoId', $event)"
                      [hasExternalError]="servidorForm.cargoId().invalid()"
                      [errorMessage]="servidorForm.cargoId().invalid()
                  ? servidorForm.cargoId().errors()[0]?.message
                  : ''"
                      [externalTouched]="servidorForm.cargoId().touched()" />

                    <!-- Lotação-->
                    <app-custom-select
                      class="md:col-span-2"
                      label="Lotação"
                      placeholder="Selecione..."
                      [field]="servidorForm.lotacaoId()"
                      [options]="servidoresStore.lotacoes()" />

                    <!-- Se for usuário logado for ADMIN -->
                    @if (authStore.isAdmin()) {
                      <!-- Exibe os select Atividade e Status e libera para edição-->
                      <app-custom-select
                        class="md:col-span-2"
                        label="Atividade"
                        placeholder="Selecione..."
                        [field]="servidorForm.tipoAtividade()"
                        [options]="servidoresStore.atividades()" />

                      <app-custom-select
                        class="md:col-span-3"
                        label="Status"
                        placeholder="Selecione..."
                        [field]="servidorForm.statusId()"
                        [options]="listStatus()" />

                    } @else {
                      <!-- Se não, exibe o input Atividade com a informação e bloqueia para edição-->
                      <mat-form-field appearance="outline" class="md:col-span-2 w-full">
                        <mat-label>Atividade</mat-label>
                        <input
                          matInput
                          class="w-full bg-transparent border-none text-gray-800 font-medium
                          focus:outline-none focus:ring-0 cursor-default"
                          type="text"
                          readonly
                          [value]="servidorForm.tipoAtividade().value()"
                        />
                      </mat-form-field>

                      <!-- Se o Status for igual a (4) PENDENTE -->
                      @if (servidorForm.statusId().value() === 4) {
                        <!-- Exibe o input Status com a informação e bloqueia para edição -->
                        <mat-form-field appearance="outline" class="md:col-span-3 w-full">
                          <mat-label>Status</mat-label>
                          <input
                            matInput
                            class="w-full bg-transparent border-none text-gray-800 font-medium
                            focus:outline-none focus:ring-0 cursor-default"
                            type="text"
                            readonly
                            [value]="statusDescription()"
                          />
                        </mat-form-field>
                        <!-- Se não -->
                      } @else {
                        <!-- Exibe o select e libera para edição-->
                        <app-custom-select
                          class="md:col-span-3"
                          label="Status"
                          placeholder="Selecione..."
                          [field]="servidorForm.statusId()"
                          [options]="listStatus()" />
                      }
                    }
                  </div>
                </div>
              </form>
            </mat-dialog-content>
          </mat-tab>

          @if (authStore.isAdmin()) {
            <mat-tab label="Vínculos e Permissões" [disabled]="!currentServidorId()">
              <ng-template matTabContent>
                <div class="w-full h-full min-h-0 overflow-hidden p-2">
                  @if (currentServidorId()) {
                    <app-vinculos-permissoes
                      servidorName="{{ payload?.nome }}"
                      class="block w-full h-full"
                      [initialSistemas]="servidorModel().sistemaIds || []"
                      [initialProcuradores]="servidorModel().procuradorIds || []"
                      [initialAliases]="servidorModel().aliasIds || []"
                      (permissionsChanged)="atualizarPermissoesNoModeloPai($event)"
                    />
                  } @else {
                    <div class="flex flex-col items-center justify-center p-8 text-gray-500">
                      <mat-icon class="text-4xl mb-2">lock</mat-icon>
                      <p>Salve os dados do servidor para desbloquear o gerenciamento de permissões.</p>
                    </div>
                  }
                </div>
              </ng-template>
            </mat-tab>
          }

          <mat-tab label="Documentos" [disabled]="!currentServidorId()">
            <ng-template matTabContent>
              <div class="w-full h-full min-h-0 block bg-gray-50 rounded-3xl overflow-hidden">
                @if (currentServidorId()!) {
                  <app-document-manager
                    class="block w-full h-full"
                    servidorName="{{ payload?.nome }}"
                    [servidorId]="currentServidorId()!"
                  />
                } @else {
                  <div class="flex flex-col items-center justify-center p-8 text-gray-500">
                    <mat-icon class="text-4xl mb-2">lock</mat-icon>
                    <p>Salve os dados do servidor para desbloquear a anexação de documentos.</p>
                  </div>
                }
              </div>
            </ng-template>
          </mat-tab>
        </mat-tab-group>
      </div>

      <mat-dialog-actions
        align="end"
        class="!px-6 !py-3 bg-gray-50 !border-t !gap-2 !border-gray-300"
      >
        <!-- Não EXIBE o botão de salvar/atualizar na aba Documentos-->
        @if (showSaveButton()) {
          <button
            mat-flat-button
            class="w-full sm:w-auto !transition-transform duration-300 hover:!scale-105 !h-12 sm:!h-10
                   order-1 sm:order-2 !rounded-3xl"
            (click)="salvar()"
            [disabled]="servidorForm().invalid()"
          >
            <mat-icon class="mr-2">{{ isReactivate ? 'settings_backup_restore' : 'save' }}</mat-icon>
            {{ isReactivate ? 'Confirmar Readmissão' : (isEdit ? 'Atualizar' : 'Salvar') }}
          </button>
        }
        <button
          class="!border-blue-600 !text-blue-600 !transition-transform duration-300 hover:!scale-105
                 w-full sm:w-auto !h-12 sm:!h-10 order-2 sm:order-1 !rounded-3xl"
          mat-stroked-button
          (click)="closeModal()"
        >
          <mat-icon class="!mr-1">exit_to_app</mat-icon>
          Fechar
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    :host ::ng-deep .custom-folder-tabs .mat-mdc-tab-body-wrapper {
      height: 100%;
    }

    :host ::ng-deep .custom-folder-tabs .mat-mdc-tab-body {
      height: 100%;
    }

    :host ::ng-deep .custom-folder-tabs .mat-mdc-tab-body-content {
      height: 100%;
    }

    /* Apenas a aba "Dados Pessoais e Funcionais" usa mat-dialog-content */
    :host ::ng-deep .custom-folder-tabs .mat-mdc-tab-body-content mat-dialog-content {
      scrollbar-width: none;
      -ms-overflow-style: none;
    }

    :host ::ng-deep .custom-folder-tabs .mat-mdc-tab-body-content mat-dialog-content::-webkit-scrollbar {
      display: none;
    }
  `]
})
export class ServidorFormComponent implements OnInit {
  // =============== Injeções de dependência ===============

  private readonly servidorService = inject(ServidorService);
  protected readonly authStore = inject(AuthStore);
  protected readonly servidoresStore = inject(ServidoresStore);
  private readonly dominioService = inject(DominioService);
  private readonly notificationService = inject(NotificationService);
  private readonly errorHandlerService = inject(ErrorHandlerService);
  private readonly dialogRef = inject(MatDialogRef<ServidorFormComponent>);
  private readonly dialogData = inject<ServidorFormDialogData>(MAT_DIALOG_DATA, { optional: true });
  private destroyRef = inject(DestroyRef);

  // Controle de estado para a Matrícula
  private isFirstLoad = true;
  private originMatriculaDb = '';
  private originVinculoIdDb: number | null = null;
  private cacheMatriculaAuto = '';

  // Controle para avisar a tabela pai se precisamos recarregar o grid
  private hasCreated = false;

  constructor() {
    // Remove a foto que estiver na memória ao fechar o form
    this.destroyRef.onDestroy(() => {
      const currentUrl = this.photoUrl();
      if (currentUrl && currentUrl.startsWith('blob:')) {
        URL.revokeObjectURL(currentUrl);
      }
      this.photoUrl.set(null);
    });

    effect(() => {
      // Rastreamos apenas o ID do Vínculo
      const selectedId = this.servidorForm.vinculoId().value();
      const vinculoList = this.servidoresStore.vinculos();

      untracked(() => {
        if (!selectedId || vinculoList.length === 0) return;

        const currentMatricula = this.servidorForm.matricula().value() || '';

        // ====================================================================
        // FOTOGRAFIA INICIAL (Roda apenas quando a tela abre)
        // ====================================================================
        if (this.currentServidorId() && this.isFirstLoad) {
          this.originMatriculaDb = currentMatricula;
          this.originVinculoIdDb = selectedId;

          // Se a matrícula do banco já era automática, guardamos no cache
          if (currentMatricula.startsWith('T')) {
            this.cacheMatriculaAuto = currentMatricula;
          }

          this.isFirstLoad = false;
          return; // Morre aqui. Nada pisca ou apaga na tela.
        }

        // ====================================================================
        // LÓGICA DE TRANSIÇÃO (O usuário mudou o dropdown na tela)
        // ====================================================================
        const selectedVinculo = vinculoList.find(opt => opt.id === selectedId);
        const vinculoName = (selectedVinculo?.nome || '').toLowerCase();
        const isManualMatricula = vinculoName.includes('comissionado') || vinculoName.includes('efetivo');

        // REGRA 1: "Se essa mudança for desfeita, o usuário retornou para o vínculo antigo..."
        // Devolvemos a matrícula que veio do banco, independente do que seja!
        if (selectedId === this.originVinculoIdDb) {
          this.servidorForm.matricula().controlValue.set(this.originMatriculaDb);
          return;
        }

        // REGRA 2: "Se alterar no dropdown para Comissionado ou Efetivo, o campo deve ser limpo"
        if (isManualMatricula) {
          this.servidorForm.matricula().controlValue.set('');
        }

        // REGRA 3: "Se escolheu outro que não é Comissionado/Efetivo..."
        else {
          // 3A: "... a matrícula deve retornar para a que existia antes (veio do banco)"
          if (this.originMatriculaDb && this.originMatriculaDb.startsWith('T')) {
            this.servidorForm.matricula().controlValue.set(this.originMatriculaDb);
          }
          // 3B: É uma INSERÇÃO de um novo servidor, ou ele era Efetivo e agora virou Terceirizado
          else if (this.cacheMatriculaAuto) {
            // Recupera do cache da sessão para não gerar números infinitos enquanto clica
            this.servidorForm.matricula().controlValue.set(this.cacheMatriculaAuto);
          }
          // 3C: Gera a primeira vez
          else {
            const novaMatricula = this.gerarMatriculaTerceirizado();
            this.cacheMatriculaAuto = novaMatricula;
            this.servidorForm.matricula().controlValue.set(novaMatricula);
          }
        }
      });
    });

  }


  // Se não vier action, mas vier um objeto, assume que é o 'EDIT' legado. Senão é CREATE.
  protected readonly currentAction = this.dialogData?.action || (this.dialogData ? 'EDIT' : 'CREATE');
  protected readonly DEFAULT_PHOTO = '/img/default_photo.jpg';

  protected isReactivate = this.currentAction === 'REACTIVATE';

  // Lógica de extração de dados e estado do formulário
  // Se existir a propriedade 'payload', o objeto veio envelopado (Novo padrão).
  // Se não, avalia se o dialogData tem um 'id', significando que é o DTO direto (Legado).
  protected payload: ServidorResponseDTO | undefined = this.dialogData?.payload !== undefined
    ? this.dialogData?.payload
    : (this.dialogData?.id ? this.dialogData as ServidorResponseDTO : undefined);

  // É edição se tem payload, mas NÃO é readmissão
  protected isEdit = !!this.payload && !this.isReactivate;

  // Retorna verdadeiro se o usuário logado é admin
  // protected canManager = this.authStore.canManager();

  // =================== SIGNALS ====================

  // Signal que controla o índice da aba selecionada
  protected activeTabIndex = signal<number>(0);

  // Recebe o ID do usuário atual e caso não exista, recebe null
  protected currentServidorId = signal<number | undefined>(this.payload?.id || undefined);

  // Signals de controle da foto
  protected photoUrl = signal<string | null>(this.DEFAULT_PHOTO);
  protected isUploadingPhoto = signal<boolean>(false);

  // Modelo para validação
  protected servidorModel = signal<FormModel>(initialDataServidor);

  // Signal que vai monitorar se houve mudanças nos dados do formulário
  private readonly initialValue = signal<FormModel>(
    structuredClone(this.servidorModel())
  );

  // =================== COMPUTEDS ====================

  // Computed que compara os dados iniciais do formulário vindos do backend,
  // com os dados atuais do formulário. Se forem diferentes, retorna verdadeiro
  protected hasCreateds = computed(() => {
    return JSON.stringify(this.initialValue()) !== JSON.stringify(this.servidorModel());
  });

  // Retorna a descrição do status conforme o ID
  protected statusDescription = computed(() => {
    const currentId = this.servidorForm.statusId().value();
    const statusList = this.servidoresStore.status();

    if (!currentId || !statusList) return '';

    const statusFound = statusList.find(status => status.id === currentId);

    return statusFound ? statusFound.descricao : 'Desconhecido';
  });

  // Retorna a lista do dropdown Status
  protected listStatus = computed(() => {
    // Pega a lista completa na ServidoresStored
    const completedList = this.servidoresStore.status();

    // Criamos uma variável para guardar a "Estratégia" (a regra do filtro)
    let regraFiltro: (status: BaseEntityDTO) => boolean;

    // Associando a regra correta
    if (this.payload?.excluded && this.payload.status?.descricao?.toLowerCase() === 'inativo') {

      regraFiltro = (status) => {
        const desc = status.descricao?.toLowerCase();
        return desc === 'inativo' || desc === 'desligado';
      };

    } else if (this.payload?.excluded) {

      regraFiltro = (status) => status.descricao?.toLowerCase() === 'desligado';

    } else {

      regraFiltro = (status) => status.descricao?.toLowerCase() !== 'desligado';

    }

    // 3. O princípio DRY aplicado: Executamos o loop de filtro apenas UMA vez
    return completedList.filter(regraFiltro);
  });

  // Monta o arrays com os nomes das ABAS.
  protected abasPermitidas = computed(() => {
    // Inicia o array com a aba 'DADOS_PESSOAIS' apenas
    const abas: TabId[] = ['DADOS_PESSOAIS'];

    // Se o usuário logado é 'ADMIN', insere no array a aba 'VINCULOS_PERMISSOES'
    if (this.authStore.isAdmin()) {
      abas.push('VINCULOS_PERMISSOES');
    }

    // Insere a aba 'DOCUMENTOS' independente do perfil do usuário
    abas.push('DOCUMENTOS');

    return abas;
  });

  // Vincula o nome da ABA de acordo com o índice da aba ativa
  protected activateTabName = computed(() => {
    return this.abasPermitidas()[this.activeTabIndex()];
  });

  // =================== MÉTODOS ====================

  // Cria o Formulário de cadastro
  servidorForm = form(this.servidorModel, subscriptionSchema);

  // Controla a exibição do botão (Salvar/Atualizar) nas abas do formulário.
  // Se a aba selecionada for a de nome 'DOCUMENTOS', retorna FALSO e esconde
  // o botão Salva/Atualizar
  showSaveButton(): boolean {
    return this.activateTabName() !== 'DOCUMENTOS';
  }

  // method genérico que controla mudanças nos campos autocomplete (IDs de relacionamento)
  onAutocompleteChange(
    field: 'cargoId' | 'setorId' | 'lotacaoId' | 'statusId' | 'vinculoId',
    id: number | null
  ) {
    this.servidorModel.update((m) => ({
      ...m,
      [field]: id
    }));
  }

  async ngOnInit() {
    // Força a releitura das listas que preenchem os Dropdowns
    this.dominioService.vinculosResource.reload();
    this.dominioService.setoresResource.reload();
    this.dominioService.cargosResource.reload();
    this.dominioService.statusResource.reload();
    this.dominioService.sistemasResource.reload();
    this.dominioService.aliasesResource.reload();
    this.dominioService.procuradoresResource.reload();

    // Se não houver ID, retorna a foto padrão, caso contrário, exibe a foto cadastradas
    if (!this.currentServidorId()) {
      this.photoUrl.set(this.DEFAULT_PHOTO);
    } else {
      // Exibe o toast "Servidor sem foto cadastrada" única e exclusivamente ao abrir o modal e
      // m modo de edição (exclui CREATE e REACTIVATE)
      const url = await this.servidorService.loadPhotoServidor(this.currentServidorId()!, {
        onNotfound: () => {
          if (this.isEdit) {
            this.notificationService.warning('Servidor sem foto cadastrada', 'Foto');
          }
        }
      });
      this.photoUrl.set(url);
    }

    if (this.payload) {
      this.inicializarFormularioComPayload();
    }

    // Seta o signal com os dados que vieram do backend
    this.initialValue.set(
      structuredClone(this.servidorModel())
    );
  }

  // Salva ou Atualiza um registro com todos os dados de um funcionário
  async salvar() {
    if (this.isEdit && !this.isReactivate && !this.hasCreateds()) {
      this.notificationService.info('Nenhum dado foi alterado.', 'Atualização');
      this.dialogRef.close(false);
      return;
    }
    // Obtemos os valores diretos do Signal de Modelo Atualizado
    const requestData = this.servidorModel() as ServidorRequestDTO;

    // Preparamos a variável no tipo exato que o seu DTO aceita
    let dataFormated: string | undefined = undefined;

    // Só tentamos converter se o usuário de fato preencheu a data
    if (requestData.dataNascimento) {
      // 1. Lemos a string do input (DD/MM/YYYY) usando fromFormat
      // 2. Convertemos para o padrão do banco (YYYY-MM-DD) usando toISODate()
      const conversationLuxon =
        DateTime.fromFormat(requestData.dataNascimento, 'dd/MM/yyyy').toISODate();

      // Garantimos que não passaremos 'null' para satisfazer o TypeScript
      dataFormated = conversationLuxon !== null ? conversationLuxon : undefined;
    }

    const dataPayload = {
      ...requestData,
      dataNascimento: dataFormated
    };

    // 3. Define qual é a ação que a Store deve tomar
    const actionType
      = this.isReactivate
      ? 'REACTIVATE'
      : (this.isEdit ? 'UPDATE' : 'CREATE');

    const servId = this.currentServidorId(); // Lê o ID atual do signal

    // 4. DELEGAÇÃO: A Store faz o trabalho pesado
    this.servidoresStore.saveServidor({
      action: actionType,
      servidorId: servId,
      payload: dataPayload,

      // Callback executado apenas se a API retornou sucesso(200/201)
      onSuccess: (response) => {

        // Se o tipo de ação é igual a 'CREATE'
        if (actionType === 'CREATE') {
          // Atualiza estado local da UI para liberar abas de anexos
          this.hasCreated = true;
          this.currentServidorId.set(response.id);
          this.isEdit = true;

          // IMPORTANTE: Removi o dialogRef.close() daqui para que
          // o modal continue aberto e o usuário anexe os documentos!
          // Caso a regra seja fechar mesmo, basta adicionar this.dialogRef.close(response);
        } else {
          // Se for update ou reactivate, fecha o modal
          this.dialogRef.close(response);
        }
      }
    });
  }

  // Atualiza os vínculos e permissões
  atualizarPermissoesNoModeloPai(event: { sistemaIds: number[], procuradorIds: number[], aliasIds: number[] }) {
    this.servidorModel.update(modeloAtual => ({
      ...modeloAtual,
      ...event
    }));
  }

  // Fecha o modal ServidorForm
  closeModal() {
    this.dialogRef.close(this.hasCreated);
  }

  // Lê a foto do servidor, caso ela exista
  // loadPhotoServidor(id: number) {
  //   this.servidorService.downloadPhoto(id)
  //     .subscribe({
  //       next: (blob) => {
  //         const objectUrl = URL.createObjectURL(blob);
  //         this.photoUrl.set(objectUrl);
  //       },
  //       error: (err) => {
  //         if (err.status !== 404) {
  //           this.errorHandlerService.handle(err, 'Baixar foto');
  //         }
  //       }
  //     });
  // }

  // Seleciona a foto que será anexada ao cadastro do Servidor
  onSelectedPhoto(event: Event) {
    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    // const id = this.payload?.id;
    const id = this.currentServidorId();

    if (!id) {
      this.notificationService.error(
        'Salve o servidor primeiro antes de anexar uma foto.',
        'Anexar foto');
      return;
    }

    // 🛡Fail-Fast 1: Tipo do Arquivo
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      this.notificationService.error(
        'Formato inválido. Selecione uma imagem JPG ou PNG.',
        'Erro extensão');
      return;
    }

    // 🛡Fail-Fast 2: Tamanho do Arquivo (1MB = 1048576 bytes)
    if (file.size > 1048576) {
      this.notificationService.error(
        'A foto é muito grande. O tamanho máximo é 1MB.',
        'Tamanho arquivo');
      return;
    }

    // Preview Instantâneo na Tela
    const reader = new FileReader();

    reader.onload = (e) => {
      this.photoUrl.set(e.target?.result as string); // Atualiza a foto na tela na hora!
    };

    reader.readAsDataURL(file);

    // Upload Silencioso
    this.isUploadingPhoto.set(true);

    this.servidorService.uploadProfilePicture(id, file)
      .pipe(
        switchMap(() => {
          const cacheBuster = Date.now();
          return this.servidorService.downloadPhoto(id, cacheBuster);
        }),
        finalize(() => this.isUploadingPhoto.set(false))
      )
      .subscribe({
        next: (blob) => {
          const oldUrl = this.photoUrl();

          if (oldUrl && oldUrl.startsWith('blob:')) {
            URL.revokeObjectURL(oldUrl);
          }

          this.photoUrl.set(URL.createObjectURL(blob));
          this.notificationService.success('Foto atualizada com sucesso!',
            'Anexar foto');
        },
        error: async (err) => {
          this.errorHandlerService.handle(err, 'Upload de Foto');
          // Se der erro, volta para a foto original/padrão
          // this.loadPhotoServidor(id);
          await this.servidorService.loadPhotoServidor(id);
        }
      });
  }

  // ========== MÉTODOS AUXILIARES ==========

  // Gera um código no formato "T" + 3 ou 4 dígitos aleatórios
  private gerarMatriculaTerceirizado(): string {
    // Gera um número entre 10000 e 99999
    const randomNumber = Math.floor(100 + Math.random() * 900);
    return `T${randomNumber}`;
  }

  // Inicializa todos os atributos do formulário
  private inicializarFormularioComPayload() {
    try {
      // 1. Extração simplificada de relacionamentos múltiplos
      const sistemaIds = this.payload?.sistemas?.map((s) => s.id) || [];
      const procuradorIds = this.payload?.procuradores?.map((p) => p.id) || [];
      const aliasIds = this.payload?.aliases?.map((a) => a.id) || [];

      // 2. Conversão da Data com Luxon (Preservando sua excelente blindagem de fuso horário)
      const dataNascimentoFormatada = this.payload?.dataNascimento
        ? DateTime.fromISO(this.payload.dataNascimento).toFormat('dd/MM/yyyy')
        : '';

      // 3. Atualiza o seu modelo de formulário baseado em Signals
      this.servidorModel.update((m) => ({
        ...m,
        ...this.payload,
        dataNascimento: dataNascimentoFormatada,

        // Mapeamento dos IDs de relacionamento (null enquanto não selecionado)
        cargoId: this.payload?.cargo?.id ?? null,
        setorId: this.payload?.setor?.id ?? null,
        lotacaoId: this.payload?.lotacao?.id ?? null,
        statusId: this.payload?.status?.id ?? null,
        vinculoId: this.payload?.vinculo?.id ?? null,

        sistemaIds,
        procuradorIds,
        aliasIds
      }));

    } catch (err) {
      this.errorHandlerService.handle(err, 'Carregamento de Dados');
    }
  };

  // Se o Vínculo do Servidor é diferente de "COMISSIONADO" OU "EFETIVO",
  // retorna verdadeiro (o vínculo é terceirizado)
  get isTerceirizado(): boolean {
    const idSelecionado = this.servidorForm.vinculoId().value();
    const vinculo = this.servidoresStore.vinculos()
      .find(v => v.id === idSelecionado);

    const name = vinculo?.nome.toLowerCase();

    return (
      name !== 'comissionado' && name !== 'efetivo'
    );
  }

  protected readonly Number = Number;
}

