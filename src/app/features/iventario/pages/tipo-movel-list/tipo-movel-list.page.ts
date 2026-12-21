import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  Injector,
  OnInit,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LoadingComponent } from '../../../../shared/components/loading.component/loading.component';
import { InventarioStore } from '../../state/inventario.store';
import { MatDialog } from '@angular/material/dialog';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TipoMovelResponse } from '../../models/tipo-movel.model';
import { TipoMovelFormDialogComponent } from '../../component/tipo-movel-form-dialog/tipo-movel-form-dialog.component';

@Component({
  selector: 'app-tipo-movel-list',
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
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    LoadingComponent
  ],
  template: `
    <div class="flex flex-col flex-1 min-h-0 h-full">
      <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4 shrink-0">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full sm:w-80">
          <mat-label>Buscar Tipo de Bem</mat-label>
          <input
            matInput
            [value]="termoInput()"
            (input)="onTermoInput($any($event.target).value)"
            placeholder="Filtrar por nome..."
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

        <button
          mat-flat-button
          type="button"
          class="!rounded-3xl !bg-blue-600 !text-white hover:scale-105 transition-transform shrink-0"
          (click)="abrirModal()"
        >
          <mat-icon class="!mr-1">add</mat-icon>
          Novo Tipo de Bem
        </button>
      </div>

      <div class="border border-gray-200 rounded-lg flex flex-col flex-1 min-h-0 overflow-hidden relative bg-white">
        <div
          class="absolute inset-0 z-50 bg-white/60 flex justify-center items-center backdrop-blur-sm transition-opacity duration-300"
          [class.opacity-0]="!store.isLoadingTipos()"
          [class.opacity-100]="store.isLoadingTipos()"
          [class.pointer-events-none]="!store.isLoadingTipos()"
        >
          <app-loading [isLoading]="true" />
        </div>

        <div class="overflow-y-auto overflow-x-auto flex-1 min-h-0 custom-scrollbar">
          <table
            mat-table
            [dataSource]="store.tipos()"
            class="w-full compact-table">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef class="!w-16 !font-semibold text-gray-700">ID</th>
              <td mat-cell *matCellDef="let tipo" class="font-mono text-gray-600">{{ tipo.id }}</td>
            </ng-container>

            <ng-container matColumnDef="nome">
              <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-700">Nome</th>
              <td mat-cell *matCellDef="let tipo" class="font-semibold text-gray-800">{{ tipo.nome }}</td>
            </ng-container>

            <ng-container matColumnDef="descricao">
              <th mat-header-cell *matHeaderCellDef class="!font-semibold text-gray-700">Descrição</th>
              <td mat-cell *matCellDef="let tipo" class="text-gray-600">{{ tipo.descricao || '-' }}</td>
            </ng-container>

            <ng-container matColumnDef="ativo">
              <th mat-header-cell *matHeaderCellDef class="text-center !font-semibold text-gray-700 !w-24">
                Status
              </th>
              <td mat-cell *matCellDef="let tipo" class="text-center">
                <mat-slide-toggle
                  class="scale-80"
                  [checked]="tipo.ativo"
                  (change)="toggleStatus(tipo, $event.checked)"
                />
              </td>
            </ng-container>

            <ng-container matColumnDef="acoes">
              <th mat-header-cell *matHeaderCellDef class="text-right !font-semibold text-gray-700 !w-24">
                Ações
              </th>
              <td mat-cell *matCellDef="let tipo" class="text-right">
                <button
                  mat-icon-button
                  color="primary"
                  matTooltip="Editar Tipo de Bem"
                  (click)="abrirModal(tipo)"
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

          @if (!store.isLoadingTipos() && store.tipos().length === 0) {
            <div class="p-6 text-center text-gray-500 text-sm">
              Nenhum Tipo de Bem encontrado.
            </div>
          }
        </div>

        <mat-paginator
          [length]="store.tiposTotalElements()"
          [pageSize]="store.tiposSize()"
          [pageIndex]="store.tiposPage()"
          [pageSizeOptions]="[5, 10, 20]"
          (page)="onPageChange($event)"
          showFirstLastButtons
          class="border-t border-gray-200 shrink-0"
          aria-label="Paginação de Tipos de Bem"
        />
      </div>
    </div>
  `
})
export default class TipoMovelListPage implements OnInit {
  // signals
  readonly termoInput = signal('');
  readonly displayedColumns = ['id', 'nome', 'descricao', 'ativo', 'acoes'];
  // Injeção de dependências
  protected readonly store = inject(InventarioStore);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  // RxJs
  private readonly termoSubject$ = new Subject<string>();

  constructor() {
    effect(() => {
      const params = this.store.tiposQueryParams();
      this.store.loadTiposPaginados(params);
    });

    this.termoSubject$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((termo) => {
        this.store.updateTiposTermo(termo);
        this.store.reloadTipos();
      });
  }

  ngOnInit() {
    this.store.reloadTipos();
  }

  onTermoInput(valor: string) {
    this.termoInput.set(valor);
    this.termoSubject$.next(valor);
  }

  onPageChange(event: PageEvent) {
    this.store.updateTiposPagination(event.pageIndex, event.pageSize);
    this.store.reloadTipos();
  }

  abrirModal(tipo?: TipoMovelResponse) {
    const dialogRef = this.dialog.open(TipoMovelFormDialogComponent, {
      width: '540px',
      maxWidth: '95vw',
      disableClose: true,
      panelClass: 'custom-dialog',
      data: tipo ?? null,
      injector: this.injector
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((atualizou) => {
        if (atualizou) {
          this.store.reloadTipos();
        }
      });
  }

  toggleStatus(tipo: TipoMovelResponse, novoStatus: boolean) {
    this.store.alterarStatusTipoMovel({ id: tipo.id, ativo: novoStatus });
  }
}
