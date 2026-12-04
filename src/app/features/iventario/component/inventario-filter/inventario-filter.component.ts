import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  CustomAutocompleteComponent
} from '../../../../shared/components/custom-autocomplete/custom-autocomplete.component';
import { InventarioStore } from '../../state/inventario.store';
import { InventarioService } from '../../services/inventario.service';
import { ErrorHandlerService } from '../../../../shared/service/error-handler.service';
import { NotificationService } from '../../../../shared/service/NotificationSnackbar.service';
import { InventarioResponse } from '../../models/inventario.model';
import { debounceTime, distinctUntilChanged, finalize, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AndarCodigo } from '../../../manutencao/models/manutencao-enums.model';
import { EstadoConservacao } from '../../models/inventario-enums.model';

@Component({
  selector: 'app-inventario-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    CustomAutocompleteComponent
  ],
  template: `
    <div class="bg-white md:bg-gray-50 p-4 md:p-5 rounded-2xl border border-gray-200 mb-5 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
        <div class="flex items-center gap-2 text-blue-800 font-semibold text-sm">
          <mat-icon class="!scale-90">filter_list</mat-icon>
          Filtros e Consulta Rápida
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Busca Rápida por Tombo Exato -->
          <div class="flex items-center gap-2">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-48 sm:w-56">
              <mat-label>Nº Exato do Tombo</mat-label>
              <input
                matInput
                [value]="tomboExatoInput()"
                (input)="tomboExatoInput.set($any($event.target).value)"
                (keydown.enter)="buscarPorTomboExato()"
                placeholder="Ex: PGM-001234"
              />
            </mat-form-field>

            <button
              mat-flat-button
              type="button"
              [disabled]="!tomboExatoInput().trim() || isBuscandoTombo()"
              (click)="buscarPorTomboExato()"
              matTooltip="Consultar item pelo número de tombo exato"
              class="!rounded-3xl w-60 !bg-blue-600 !text-white !h-10 disabled:!bg-gray-200 disabled:!text-gray-400"
            >
              <mat-icon class="!mr-1">search</mat-icon>
              Buscar Tombo
            </button>
          </div>

          <button
            mat-stroked-button
            type="button"
            (click)="limparFiltros()"
            class="!border-blue-600 !text-blue-600 !rounded-3xl hover:!bg-blue-50 transition-colors !h-10"
          >
            <mat-icon class="!ml-1">delete_sweep</mat-icon>
            Limpar Filtros
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <!-- Termo (Tombo ou Observação) -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-label>Buscar (Tombo / Obs.)</mat-label>
          <input
            matInput
            [value]="termoInput()"
            (input)="onTermoInput($any($event.target).value)"
            placeholder="Digite para filtrar..."
          />
          @if (termoInput()) {
            <button
              matSuffix
              mat-icon-button
              type="button"
              aria-label="Limpar busca"
              (click)="onTermoInput('')"
            >
              <mat-icon class="!text-base">close</mat-icon>
            </button>
          }
        </mat-form-field>

        <!-- Tipo de Bem -->
        <app-custom-autocomplete
          [options]="store.tiposAtivosDropdown()"
          [value]="store.filtroTipoMovelId()"
          (selectionChange)="onTipoMovelChange($event)"
          valueKey="id"
          displayKey="nome"
          label="Tipo de Bem"
          placeholder="Todos os tipos"
          emptyOptionLabel="Todos os tipos"
          [clearable]="true"
        />

        <!-- Andar -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-label>Andar</mat-label>
          <mat-select
            [value]="store.filtroAndar()"
            (selectionChange)="onAndarChange($event.value)"
          >
            <mat-option [value]="null">Todos os andares</mat-option>
            @for (andar of store.andares(); track andar.codigo) {
              <mat-option [value]="andar.codigo">{{ andar.rotulo }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <!-- Sala (Cascata dependente de Andar) -->
        <app-custom-autocomplete
          [options]="store.salasFiltro()"
          [value]="store.filtroSalaId()"
          [disabled]="!store.filtroAndar()"
          (selectionChange)="onSalaChange($event)"
          valueKey="id"
          displayKey="numeroIdentificacao"
          label="Sala"
          placeholder="Todas as salas"
          emptyOptionLabel="Todas as salas"
          [clearable]="true"
        />

        <!-- Estado de Conservação -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-label>Conservação</mat-label>
          <mat-select
            [value]="store.filtroEstado()"
            (selectionChange)="onEstadoChange($event.value)"
          >
            <mat-option [value]="null">Todos os estados</mat-option>
            @for (est of store.estadosConservacao(); track est.codigo) {
              <mat-option [value]="est.codigo">{{ est.rotulo }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <!-- Status (Ativo / Inativo) -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-label>Status</mat-label>
          <mat-select
            [value]="store.filtroAtivo()"
            (selectionChange)="onAtivoChange($event.value)"
          >
            <mat-option [value]="null">Todos</mat-option>
            <mat-option [value]="true">Ativos</mat-option>
            <mat-option [value]="false">Inativos</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
    </div>
  `
})
export class InventarioFilterComponent implements OnInit {
  // Injeção de dependência
  protected readonly store = inject(InventarioStore);
  private readonly inventarioService = inject(InventarioService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  // Outputs
  readonly tomboEncontrado = output<InventarioResponse>();

  // Signals
  readonly termoInput = signal('');
  readonly tomboExatoInput = signal('');
  readonly isBuscandoTombo = signal(false);

  // RxJs
  private readonly termoSubject$ = new Subject<string>();

  constructor() {
    this.termoSubject$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((termo) => {
        this.store.updateItensFiltros({ filtroTermo: termo });
        this.store.reloadItens();
      });
  }

  ngOnInit() {
    this.store.ensureTiposAtivos();
    this.store.ensureAndares();
    this.store.ensureEstadosConservacao();
  }

  onTermoInput(valor: string) {
    this.termoInput.set(valor);
    this.termoSubject$.next(valor);
  }

  onTipoMovelChange(tipoMovelId: number | null) {
    this.store.updateItensFiltros({ filtroTipoMovelId: tipoMovelId });
    this.store.reloadItens();
  }

  onAndarChange(andar: AndarCodigo | null) {
    this.store.updateItensFiltros({ filtroAndar: andar, filtroSalaId: null });
    this.store.loadSalasFiltroPorAndar(andar);
    this.store.reloadItens();
  }

  onSalaChange(salaId: number | null) {
    this.store.updateItensFiltros({ filtroSalaId: salaId });
    this.store.reloadItens();
  }

  onEstadoChange(estado: EstadoConservacao | null) {
    this.store.updateItensFiltros({ filtroEstado: estado });
    this.store.reloadItens();
  }

  onAtivoChange(ativo: boolean | null) {
    this.store.updateItensFiltros({ filtroAtivo: ativo });
    this.store.reloadItens();
  }

  buscarPorTomboExato() {
    const tombo = this.tomboExatoInput().trim();

    if (!tombo) return;

    this.isBuscandoTombo.set(true);
    this.inventarioService
      .buscarPorTombo(tombo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBuscandoTombo.set(false))
      )
      .subscribe({
        next: (item) => this.tomboEncontrado.emit(item),
        error: (err) => {
          if (err?.status === 404) {
            this.notificationService.warning(
              `Nenhum ativo patrimonial encontrado para o tombo "${tombo}".`,
              'Consulta por Tombo'
            );
            return;
          }
          this.errorHandler.handle(err, 'Consulta por Tombo');
        }
      });
  }

  limparFiltros() {
    this.termoInput.set('');
    this.tomboExatoInput.set('');
    this.store.clearItensFiltros();
    this.store.reloadItens();
  }
}
