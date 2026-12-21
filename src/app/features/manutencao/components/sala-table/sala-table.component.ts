import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { SalaResponseDTO } from '../../models/manutencao-catalogo.model';
import { SalaSortField } from '../../models/manutencao-sala.model';
import { SortDirection } from '@angular/material/sort';
import { AndarCodigo } from '../../models/manutencao-enums.model';
import { LoadingComponent } from '../../../../shared/components/loading.component/loading.component';

@Component({
  selector: 'app-sala-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatSlideToggleModule,
    LoadingComponent
  ],
  template: `
    <div
      class="border border-gray-200 rounded-lg flex flex-col flex-1 min-h-0 overflow-hidden relative bg-white"
    >
      <!-- Loading Overlay -->
      <div
        class="absolute inset-0 z-50 bg-white/60 flex justify-center items-center backdrop-blur-sm transition-opacity duration-300"
        [class.opacity-0]="!isLoading()"
        [class.opacity-100]="isLoading()"
        [class.pointer-events-none]="!isLoading()"
      >
        <app-loading [isLoading]="true" />
      </div>

      <!-- Tabela -->
      <div class="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
        <table mat-table [dataSource]="data()" class="w-full compact-table">
          <!-- ID -->
          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef class="!w-16 !font-semibold text-gray-700 !px-3">
              ID
            </th>
            <td mat-cell *matCellDef="let sala" class="font-mono text-gray-600 !text-sm !px-3">
              {{ sala.id }}
            </td>
          </ng-container>

          <!-- Nome / Identificação -->
          <ng-container matColumnDef="numeroIdentificacao">
            <th
              mat-header-cell
              *matHeaderCellDef
              class="!font-semibold text-gray-700 !text-sm !px-3 cursor-pointer select-none hover:bg-gray-200/60"
              (click)="toggleSort('numeroIdentificacao')"
            >
              <div class="inline-flex items-center gap-1">
                <span>Sala / Identificação</span>
                @if (sortActive() === 'numeroIdentificacao') {
                  <mat-icon class="!text-[16px] !w-4 !h-4 text-blue-700">
                    {{ sortDirection() === 'asc' ? 'arrow_upward' : 'arrow_downward' }}
                  </mat-icon>
                }
              </div>
            </th>
            <td mat-cell *matCellDef="let sala" class="font-semibold text-gray-800 !text-sm !px-3">
              {{ sala.numeroIdentificacao }}
            </td>
          </ng-container>

          <!-- Andar -->
          <ng-container matColumnDef="andar">
            <th
              mat-header-cell
              *matHeaderCellDef
              class="!font-semibold text-gray-700 !text-sm !px-3 cursor-pointer select-none hover:bg-gray-200/60 !w-44"
              (click)="toggleSort('andar')"
            >
              <div class="inline-flex items-center gap-1">
                <span>Andar</span>
                @if (sortActive() === 'andar') {
                  <mat-icon class="!text-[16px] !w-4 !h-4 text-blue-700">
                    {{ sortDirection() === 'asc' ? 'arrow_upward' : 'arrow_downward' }}
                  </mat-icon>
                }
              </div>
            </th>
            <td mat-cell *matCellDef="let sala" class="!text-sm !px-3 whitespace-nowrap">
              <span
                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                [ngClass]="getAndarBadgeClass(sala.andar)"
              >
                {{ sala.rotuloAndar }}
              </span>
            </td>
          </ng-container>

          <!-- Descrição -->
          <ng-container matColumnDef="descricao">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-700 !text-sm !px-3">
              Descrição
            </th>
            <td
              mat-cell
              *matCellDef="let sala"
              class="text-gray-600 !text-sm !px-3 max-w-xs truncate"
              [matTooltip]="sala.descricao || ''"
              [matTooltipDisabled]="!sala.descricao"
            >
              {{ sala.descricao || '-' }}
            </td>
          </ng-container>

          <!-- Status -->
          <ng-container matColumnDef="ativo">
            <th
              mat-header-cell
              *matHeaderCellDef
              class="text-center !font-semibold text-gray-700 !text-sm !px-3 !w-24"
            >
              Status
            </th>
            <td mat-cell *matCellDef="let sala" class="text-center !px-3 !py-0">
              <mat-slide-toggle
                class="slide-toggle-compact"
                color="primary"
                [checked]="sala.ativo"
                [matTooltip]="sala.ativo
                ? 'Sala ativa (clique para inativar)'
                : 'Sala inativa (clique para ativar)'"
                (change)="toggleStatus.emit({ sala, novoStatus: $event.checked })"
              />
            </td>
          </ng-container>

          <!-- Ações -->
          <ng-container matColumnDef="acoes">
            <th
              mat-header-cell
              *matHeaderCellDef
              class="text-right !font-semibold text-gray-700 !text-sm !px-3 !w-28"
            >
              Ações
            </th>
            <td mat-cell *matCellDef="let sala" class="text-right !px-2 md:!px-3 whitespace-nowrap">
              <div class="flex items-center justify-end gap-1 min-w-max">
                <button
                  mat-icon-button
                  type="button"
                  matTooltip="Editar Sala"
                  aria-label="Editar Sala"
                  class="group !w-8 !h-8 !leading-none"
                  (click)="edit.emit(sala)"
                >
                  <mat-icon
                    class="!text-blue-600 transition-transform duration-200 group-hover:!scale-125 !text-[20px]"
                  >
                    edit
                  </mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  matTooltip="Excluir Sala"
                  aria-label="Excluir Sala"
                  class="group !w-8 !h-8 !leading-none"
                  (click)="deleteItem.emit(sala)"
                >
                  <mat-icon
                    class="!text-red-600 transition-transform duration-200 group-hover:!scale-125 !text-[20px]"
                  >
                    delete
                  </mat-icon>
                </button>
              </div>
            </td>
          </ng-container>

          <tr
            mat-header-row
            *matHeaderRowDef="displayedColumns(); sticky: true"
            class="!min-h-[40px] !h-[40px] !bg-gray-100 border-b border-gray-200 sticky top-0 z-10"
          ></tr>
          <tr
            mat-row
            *matRowDef="let row; columns: displayedColumns()"
            class="hover:bg-blue-50/40 transition-colors"
          ></tr>

          <!-- Empty State -->
          <tr class="mat-row" *matNoDataRow [class.hidden]="isLoading()">
            <td class="mat-cell border-none !p-0" [colSpan]="displayedColumns().length">
              <div class="flex flex-col items-center justify-center w-full py-14 text-gray-400 gap-2">
                <mat-icon class="!text-4xl !w-10 !h-10 !text-gray-300">meeting_room</mat-icon>
                <p class="text-sm font-medium text-gray-500 m-0">Nenhuma sala encontrada</p>
                <p class="text-xs text-gray-400 m-0">
                  Tente ajustar os filtros de pesquisa ou cadastre uma nova sala.
                </p>
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Paginador -->
      <mat-paginator
        [length]="totalElements()"
        [pageSize]="pageSize()"
        [pageIndex]="currentPage()"
        [pageSizeOptions]="[5, 10, 20]"
        (page)="pageChange.emit($event)"
        showFirstLastButtons
        class="border-t border-gray-200 shrink-0 !bg-gray-50"
        aria-label="Paginação de Salas"
      />
    </div>
  `,
  styles: ``
})
export class SalaTableComponent {
  readonly data = input.required<SalaResponseDTO[]>();
  readonly isLoading = input.required<boolean>();
  readonly totalElements = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly currentPage = input.required<number>();
  readonly sortActive = input.required<SalaSortField>();
  readonly sortDirection = input.required<SortDirection>();
  readonly edit = output<SalaResponseDTO>();
  readonly deleteItem = output<SalaResponseDTO>();
  readonly toggleStatus = output<{ sala: SalaResponseDTO; novoStatus: boolean }>();
  readonly pageChange = output<PageEvent>();
  readonly sortChange = output<{ active: SalaSortField; direction: SortDirection }>();
  private readonly breakpointObserver = inject(BreakpointObserver);
  readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 767px)')
      .pipe(map((res) => res.matches)),
    { initialValue: false }
  );
  readonly displayedColumns = computed(() => {
    if (this.isMobile()) {
      return ['numeroIdentificacao', 'andar', 'ativo', 'acoes'];
    }
    return ['id', 'numeroIdentificacao', 'andar', 'descricao', 'ativo', 'acoes'];
  });

  getAndarBadgeClass(andar: AndarCodigo): string {
    switch (andar) {
      case AndarCodigo.TERREO:
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case AndarCodigo.PRIMEIRO_ANDAR:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  }

  toggleSort(column: SalaSortField): void {
    const nextDirection: SortDirection =
      this.sortActive() === column && this.sortDirection() === 'asc' ? 'desc' : 'asc';

    this.sortChange.emit({
      active: column,
      direction: nextDirection
    });
  }
}
