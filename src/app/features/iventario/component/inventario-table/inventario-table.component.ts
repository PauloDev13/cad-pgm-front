import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LoadingComponent } from '../../../../shared/components/loading.component/loading.component';
import { InventarioResponse } from '../../models/inventario.model';
import { ESTADO_CONSERVACAO_BADGE_CLASSES, EstadoConservacao } from '../../models/inventario-enums.model';

@Component({
  selector: 'app-inventario-table',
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
      class="flex flex-col w-full flex-1 min-h-0 border border-gray-300 rounded-lg overflow-hidden relative bg-white">
      <div
        class="absolute inset-0 z-50 bg-white/60 flex justify-center items-center backdrop-blur-sm transition-opacity duration-300"
        [class.opacity-0]="!isLoading()"
        [class.opacity-100]="isLoading()"
        [class.pointer-events-none]="!isLoading()"
      >
        <app-loading [isLoading]="true" />
      </div>

      <div class="overflow-x-auto overflow-y-auto w-full flex-1 min-h-0 custom-scrollbar">
        <table mat-table [dataSource]="data()" class="w-full compact-table">
          <!-- Tombo -->
          <ng-container matColumnDef="numeroTombo">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3">
              Tombo
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3 font-mono font-semibold text-blue-700">
              {{ item.numeroTombo }}
            </td>
          </ng-container>

          <!-- Tipo / Característica -->
          <ng-container matColumnDef="tipoMovel">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3">
              Bem / Característica
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3">
              <span class="font-medium text-gray-800">{{ item.tipoMovelNome }}</span>
              <span class="text-xs text-gray-500 block">{{ item.descricaoCaracteristica }}</span>
            </td>
          </ng-container>

          <!-- Localização -->
          <ng-container matColumnDef="localizacao">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3">
              Localização
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3">
              <span class="font-medium text-gray-800">{{ item.andarRotulo }}</span>
              <span class="text-xs text-gray-500 block">{{ item.salaNumeroIdentificacao }}</span>
            </td>
          </ng-container>

          <!-- Estado de Conservação -->
          <ng-container matColumnDef="estadoConservacao">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3 text-center">
              Conservação
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3 text-center">
              <span
                [ngClass]="getEstadoBadgeClass(item.estadoConservacao)"
                class="px-2.5 py-1 rounded-full text-xs font-semibold inline-block"
              >
                {{ item.estadoConservacaoRotulo }}
              </span>
            </td>
          </ng-container>

          <!-- Indicador de Foto -->
          <ng-container matColumnDef="foto">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3 text-center">
              Foto
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3 text-center">
              @if (item.possuiFoto) {
                <mat-icon class="!text-blue-600" matTooltip="Possui foto cadastrada">
                  photo_camera
                </mat-icon>
              } @else {
                <mat-icon class="!text-gray-300" matTooltip="Sem foto">
                  no_photography
                </mat-icon>
              }
            </td>
          </ng-container>

          <!-- Status Ativo / Inativo -->
          <ng-container matColumnDef="ativo">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3 text-center">
              Status
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3 text-center">
              @if (canManage()) {
                <mat-slide-toggle
                  [checked]="item.ativo"
                  (change)="toggleStatus.emit({ item, ativo: $event.checked })"
                />
              } @else {
                <span
                  [class]="item.ativo
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-gray-100 text-gray-600 border-gray-300'"
                  class="px-2.5 py-0.5 rounded-full text-xs font-semibold border inline-block"
                >
                  {{ item.ativo ? 'Ativo' : 'Inativo' }}
                </span>
              }
            </td>
          </ng-container>

          <!-- Ações -->
          <ng-container matColumnDef="acoes">
            <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-800 !text-sm !px-3 text-right">
              Ações
            </th>
            <td mat-cell *matCellDef="let item" class="!text-sm !px-3 text-right whitespace-nowrap">
              <button
                mat-icon-button
                color="primary"
                matTooltip="Ver Detalhes"
                (click)="detalhes.emit(item)"
              >
                <mat-icon>visibility</mat-icon>
              </button>

              @if (canManage()) {
                <button
                  mat-icon-button
                  color="primary"
                  matTooltip="Editar Item"
                  (click)="editar.emit(item)"
                >
                  <mat-icon>edit</mat-icon>
                </button>
              }
            </td>
          </ng-container>

          <tr
            mat-header-row
            *matHeaderRowDef="displayedColumns; sticky: true"
            class="!min-h-[40px] !h-[40px] !bg-gray-100 border-b border-gray-300 sticky top-0 z-10"
          ></tr>
          <tr
            mat-row
            *matRowDef="let row; columns: displayedColumns"
            class="hover:bg-blue-50/50 transition-colors"
          ></tr>
        </table>

        @if (!isLoading() && data().length === 0) {
          <div class="p-8 text-center text-gray-500 text-sm">
            Nenhum item patrimonial encontrado para os filtros informados.
          </div>
        }
      </div>

      <mat-paginator
        [length]="totalElements()"
        [pageSize]="pageSize()"
        [pageIndex]="currentPage()"
        [pageSizeOptions]="[5, 10, 20, 50]"
        (page)="pageChange.emit($event)"
        showFirstLastButtons
        class="border-t border-gray-200"
        aria-label="Paginação do inventário"
      />
    </div>
  `
})
export class InventarioTableComponent {
  // Inputs
  readonly data = input.required<InventarioResponse[]>();
  readonly isLoading = input.required<boolean>();
  readonly totalElements = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly currentPage = input.required<number>();
  readonly canManage = input<boolean>(false);

  // Outputs
  readonly detalhes = output<InventarioResponse>();
  readonly editar = output<InventarioResponse>();
  readonly toggleStatus = output<{ item: InventarioResponse; ativo: boolean }>();
  readonly pageChange = output<PageEvent>();

  readonly displayedColumns = [
    'numeroTombo',
    'tipoMovel',
    'localizacao',
    'estadoConservacao',
    'foto',
    'ativo',
    'acoes'
  ];

  getEstadoBadgeClass(estado: EstadoConservacao): string {
    return ESTADO_CONSERVACAO_BADGE_CLASSES[estado] ?? 'bg-gray-100 text-gray-800';
  }
}
