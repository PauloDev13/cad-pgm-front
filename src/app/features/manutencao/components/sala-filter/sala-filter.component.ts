import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ManutencaoSalaStore } from '../../state/manutencao-sala.store';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AndarCodigo } from '../../models/manutencao-enums.model';

@Component({
  selector: 'app-sala-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="bg-white md:bg-gray-50 p-4 md:p-5 rounded-2xl border border-gray-200 mb-5 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
        <div class="flex items-center gap-2 text-blue-800 font-semibold text-sm">
          <mat-icon class="!scale-90">filter_list</mat-icon>
          Filtros de Pesquisa
        </div>

        <button
          mat-stroked-button
          type="button"
          [disabled]="!store.hasActiveFilters()"
          (click)="limparFiltros()"
          class="!border-blue-600 !text-blue-600 !rounded-3xl hover:!bg-blue-50 transition-colors !h-10 disabled:!border-gray-300 disabled:!text-gray-400"
        >
          <mat-icon class="!mr-1">delete_sweep</mat-icon>
          Limpar Filtros
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <!-- Pesquisa por Nome / Identificação -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-icon matPrefix class="text-gray-400 mr-1">search</mat-icon>
          <mat-label>Pesquisar por nome</mat-label>
          <input
            matInput
            [value]="nomeInput()"
            (input)="onNomeInput($any($event.target).value)"
            placeholder="Ex: Auditório, Sala 101..."
          />
          @if (nomeInput()) {
            <button
              matSuffix
              mat-icon-button
              type="button"
              aria-label="Limpar busca por nome"
              (click)="onNomeInput('')"
            >
              <mat-icon class="!text-base">close</mat-icon>
            </button>
          }
        </mat-form-field>

        <!-- Filtro por Andar -->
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

        <!-- Filtro por Status -->
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <mat-label>Status</mat-label>
          <mat-select
            [value]="store.filtroAtivo()"
            (selectionChange)="onAtivoChange($event.value)"
          >
            <mat-option [value]="null">Todos</mat-option>
            <mat-option [value]="true">Ativas</mat-option>
            <mat-option [value]="false">Inativas</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
    </div>
  `,
  styles: ``
})
export class SalaFilterComponent implements OnInit {
  readonly nomeInput = signal('');
  protected readonly store = inject(ManutencaoSalaStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly nomeSubject$ = new Subject<string>();

  constructor() {
    this.nomeSubject$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((nome) => {
        this.store.updateFiltros({ filtroNome: nome });
        this.store.reloadSalas();
      });
  }

  ngOnInit() {
    this.store.ensureAndares();
  }

  onNomeInput(valor: string) {
    this.nomeInput.set(valor);
    this.nomeSubject$.next(valor);
  }

  onAndarChange(andar: AndarCodigo | null) {
    this.store.updateFiltros({ filtroAndar: andar });
    this.store.reloadSalas();
  }

  onAtivoChange(ativo: boolean | null) {
    this.store.updateFiltros({ filtroAtivo: ativo });
    this.store.reloadSalas();
  }

  limparFiltros() {
    this.nomeInput.set('');
    this.store.clearFiltros();
    this.store.reloadSalas();
  }
}
