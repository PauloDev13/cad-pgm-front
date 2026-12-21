import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, Injector, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  CustomAutocompleteComponent
} from '../../../../shared/components/custom-autocomplete/custom-autocomplete.component';
import { LoadingComponent } from '../../../../shared/components/loading.component/loading.component';
import { InventarioStore } from '../../state/inventario.store';
import { MatDialog } from '@angular/material/dialog';
import { DescricaoCaracteristicaResponse } from '../../models/caracteristica.model';
import {
  CaracteristicaDialogData,
  CaracteristicaFormDialogComponent
} from '../../component/caracteristica-form-dialog/caracteristica-form-dialog.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-caracteristica-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-col flex-1 min-h-0 h-full w-full'
  },
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatTooltipModule,
    CustomAutocompleteComponent,
    LoadingComponent
  ],
  template: `
    <div class="flex flex-col flex-1 min-h-0 h-full">
      <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4 shrink-0">
        <!-- Filtro por Tipo de Bem -->
        <div class="flex items-center gap-2 w-full sm:w-1/2">
          <app-custom-autocomplete
            [options]="store.tiposAtivosDropdown()"
            [value]="store.caracteristicasFiltroTipoId()"
            (selectionChange)="onTipoFiltroChange($event)"
            valueKey="id"
            displayKey="nome"
            label="Filtrar por Tipo de Bem"
            placeholder="Todos os tipos de bem"
            emptyOptionLabel="Todos os tipos de bem"
            [clearable]="false"
          />
          <button
            mat-icon-button
            type="button"
            color="warn"
            matTooltip="Limpar filtro de Tipo de Bem"
            aria-label="Limpar filtro de Tipo de Bem"
            [disabled]="store.caracteristicasFiltroTipoId() === null"
            (click)="onTipoFiltroChange(null)"
            class="!rounded-full hover:bg-red-50 transition-colors"
          >
            <mat-icon class="!text-red-700">filter_alt_off</mat-icon>
          </button>
        </div>

        <button
          mat-flat-button
          type="button"
          class="!rounded-3xl !bg-blue-600 !text-white hover:scale-105 transition-transform shrink-0"
          (click)="abrirModal()"
        >
          <mat-icon class="!mr-1">add</mat-icon>
          Nova Característica
        </button>
      </div>

      <div class="border border-gray-200 rounded-lg flex flex-col flex-1 min-h-0 overflow-hidden relative bg-white">
        <div
          class="absolute inset-0 z-50 bg-white/60 flex justify-center items-center backdrop-blur-sm transition-opacity duration-300"
          [class.opacity-0]="!store.isLoadingCaracteristicas()"
          [class.opacity-100]="store.isLoadingCaracteristicas()"
          [class.pointer-events-none]="!store.isLoadingCaracteristicas()"
        >
          <app-loading [isLoading]="true" />
        </div>

        <div class="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table
            mat-table
            [dataSource]="store.caracteristicas()"
            class="w-full compact-table">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef class="!w-16 !font-semibold text-gray-700">ID</th>
              <td mat-cell *matCellDef="let item" class="font-mono text-gray-600">{{ item.id }}</td>
            </ng-container>

            <ng-container matColumnDef="tipoMovelNome">
              <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-700">Tipo de Bem</th>
              <td mat-cell *matCellDef="let item" class="font-medium text-blue-800">{{ item.tipoMovelNome }}</td>
            </ng-container>

            <ng-container matColumnDef="descricao">
              <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-700">Característica</th>
              <td mat-cell *matCellDef="let item" class="font-semibold text-gray-800">{{ item.descricao }}</td>
            </ng-container>

            <ng-container matColumnDef="ativo">
              <th mat-header-cell *matHeaderCellDef class="text-center !font-semibold text-gray-700 !w-24">
                Status
              </th>
              <td mat-cell *matCellDef="let item" class="text-center">
                <mat-slide-toggle
                  class="scale-80"
                  [checked]="item.ativo"
                  (change)="toggleStatus(item, $event.checked)"
                />
              </td>
            </ng-container>

            <ng-container matColumnDef="acoes">
              <th mat-header-cell *matHeaderCellDef class="text-right !font-semibold text-gray-700 !w-24">
                Ações
              </th>
              <td mat-cell *matCellDef="let item" class="text-right">
                <button
                  mat-icon-button
                  color="primary"
                  matTooltip="Editar Característica"
                  (click)="abrirModal(item)"
                >
                  <mat-icon>edit</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr
              mat-header-row
              *matHeaderRowDef="displayedColumns; sticky: true"
              class="!bg-gray-100 sticky top-0 z-10"
            ></tr>
            <tr
              mat-row
              *matRowDef="let row; columns: displayedColumns"
              class="hover:bg-blue-50/40"
            ></tr>
          </table>

          @if (!store.isLoadingCaracteristicas() && store.caracteristicas().length === 0) {
            <div class="p-6 text-center text-gray-500 text-sm">
              Nenhuma Característica encontrada.
            </div>
          }
        </div>

        <mat-paginator
          [length]="store.caracteristicasTotalElements()"
          [pageSize]="store.caracteristicasSize()"
          [pageIndex]="store.caracteristicasPage()"
          [pageSizeOptions]="[5, 10, 20]"
          (page)="onPageChange($event)"
          showFirstLastButtons
          class="border-t border-gray-200 shrink-0"
          aria-label="Paginação de Características"
        />
      </div>
    </div>
  `
})
export default class CaracteristicaListPage implements OnInit {
  readonly displayedColumns = ['id', 'tipoMovelNome', 'descricao', 'ativo', 'acoes'];
  // Injeção de dependências
  protected readonly store = inject(InventarioStore);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const params = this.store.caracteristicasQueryParams();
      this.store.loadCaracteristicasPaginadas(params);
    });
  }

  ngOnInit() {
    this.store.ensureTiposAtivos();
    this.store.reloadCaracteristicas();
  }

  onTipoFiltroChange(tipoMovelId: number | null) {
    this.store.updateCaracteristicasTipoFiltro(tipoMovelId);
    this.store.reloadCaracteristicas();
  }

  onPageChange(event: PageEvent) {
    this.store.updateCaracteristicasPagination(event.pageIndex, event.pageSize);
    this.store.reloadCaracteristicas();
  }

  abrirModal(caracteristica?: DescricaoCaracteristicaResponse) {
    const data: CaracteristicaDialogData = {
      caracteristica,
      tipoMovelIdSelecionado: this.store.caracteristicasFiltroTipoId()
    };

    const dialogRef = this.dialog.open(CaracteristicaFormDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      panelClass: 'custom-dialog',
      data,
      injector: this.injector
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((atualizou) => {
        if (atualizou) {
          this.store.reloadCaracteristicas();
        }
      });
  }

  toggleStatus(item: DescricaoCaracteristicaResponse, novoStatus: boolean) {
    this.store.alterarStatusCaracteristica({ id: item.id, ativo: novoStatus });
  }
}
