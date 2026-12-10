import { ChangeDetectionStrategy, Component, effect, inject, Injector, OnInit } from '@angular/core';
import { ManutencaoSalaStore } from '../../state/manutencao-sala.store';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { CustomDeleteService } from '../../../../shared/service/custom-delete.service';
import { PageEvent } from '@angular/material/paginator';
import { SalaResponseDTO, SalaSortField } from '../../models/manutencao-sala.model';
import { SortDirection } from '@angular/material/sort';
import { SalaFormDialogComponent } from '../../components/sala-form-dialog/sala-form-dialog.component';
import { SalaTableComponent } from '../../components/sala-table/sala-table.component';
import { SalaFilterComponent } from '../../components/sala-filter/sala-filter.component';

@Component({
  selector: 'app-manutencao-salas',
  standalone: true,
  providers: [ManutencaoSalaStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-col flex-1 min-h-0 h-full w-full'
  },
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    SalaTableComponent,
    SalaFilterComponent
  ],
  template: `
    <div
      class="bg-gray-50 rounded-2xl p-4 md:p-6 mx-auto max-w-7xl w-full h-full flex flex-col min-h-0"
    >
      <!-- Cabeçalho -->
      <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4 shrink-0">
        <div>
          <h1 class="text-xl md:text-2xl font-bold text-blue-800 leading-tight">
            Cadastro de Salas
          </h1>
          <p class="text-sm text-gray-500 mt-1">
            Gerencie as salas e ambientes por andar utilizados na Manutenção e no Inventário
          </p>
        </div>

        <button
          mat-flat-button
          type="button"
          class="!rounded-3xl !bg-blue-600 !text-white w-full sm:w-auto hover:!scale-105 transition-transform flex items-center justify-center !h-10 shrink-0"
          (click)="abrirModal()"
        >
          <mat-icon class="!mr-1">add</mat-icon>
          Nova Sala
        </button>
      </div>

      <!-- Filtros -->
      <app-sala-filter class="shrink-0 block" />

      <!-- Tabela Paginada -->
      <app-sala-table
        class="flex-1 min-h-0 flex flex-col"
        [data]="store.salas()"
        [isLoading]="store.isLoading()"
        [totalElements]="store.totalElements()"
        [pageSize]="store.pageSize()"
        [currentPage]="store.currentPage()"
        [sortActive]="store.sortActive()"
        [sortDirection]="store.sortDirection()"
        (edit)="abrirModal($event)"
        (deleteItem)="confirmarExclusao($event)"
        (toggleStatus)="onToggleStatus($event.sala, $event.novoStatus)"
        (pageChange)="onPageChange($event)"
        (sortChange)="onSortChange($event)"
      />
    </div>
  `,
  styles: ``
})
export default class ManutencaoSalasPage implements OnInit {
  protected readonly store = inject(ManutencaoSalaStore);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly confirmService = inject(CustomDeleteService);

  // private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const params = this.store.queryParams();
      this.store.loadSalasPaginadas(params);
    });
  }

  ngOnInit() {
    this.store.reloadSalas();
  }

  onPageChange(event: PageEvent) {
    this.store.updatePagination(event.pageIndex, event.pageSize);
    this.store.reloadSalas();
  }

  onSortChange(sort: { active: SalaSortField; direction: SortDirection }) {
    this.store.updateSort(sort.active, sort.direction);
    this.store.reloadSalas();
  }

  abrirModal(sala?: SalaResponseDTO) {
    this.dialog.open(SalaFormDialogComponent, {
      width: '540px',
      maxWidth: '95vw',
      disableClose: true,
      panelClass: 'custom-dialog',
      data: sala ?? null,
      injector: this.injector
    });
  }

  onToggleStatus(sala: SalaResponseDTO, novoStatus: boolean) {
    this.store.alterarStatusSala({ sala, ativo: novoStatus });
  }

  async confirmarExclusao(sala: SalaResponseDTO) {
    const confirmado = await this.confirmService.confirm({
      title: 'Excluir Sala',
      message: `Esta ação não poderá ser desfeita. Deseja excluir permanentemente a sala
                <strong class="text-red-600">${sala.numeroIdentificacao}</strong>
                (${sala.rotuloAndar})?`
    });

    if (confirmado) {
      this.store.excluirSala({ sala });
    }
  }
}
