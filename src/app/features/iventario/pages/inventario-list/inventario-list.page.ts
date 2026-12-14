import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, Injector, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { InventarioFilterComponent } from '../../component/inventario-filter/inventario-filter.component';
import { InventarioTableComponent } from '../../component/inventario-table/inventario-table.component';
import { InventarioStore } from '../../state/inventario.store';
import { AuthStore } from '../../../../core/auth/store/auth.store';
import { MatDialog } from '@angular/material/dialog';
import { CustomDeleteService } from '../../../../shared/service/custom-delete.service';
import { PageEvent } from '@angular/material/paginator';
import { InventarioResponse } from '../../models/inventario.model';
import { InventarioFormDialogComponent } from '../../component/inventario-form-dialog/inventario-form-dialog.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  InventarioDetalheDialogComponent
} from '../../component/inventario-detalhe-dialog/inventario-detalhe-dialog.component';

@Component({
  selector: 'app-inventario-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-col flex-1 min-h-0 h-full w-full'
  },
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    InventarioFilterComponent,
    InventarioTableComponent
  ],
  template: `
    <div class="flex flex-col flex-1 min-h-0 h-full">
      <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4 shrink-0">
        <div>
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Tombos Cadastrados
          </span>
          <p class="text-xs text-gray-400 m-0">
            Consulte bens por tombo, localização ou estado de conservação
          </p>
        </div>

        @if (authStore.canAcessarInventario()) {
          <button
            mat-flat-button
            type="button"
            class="!rounded-3xl !bg-blue-600 !text-white hover:scale-105 transition-transform shrink-0"
            (click)="abrirModalFormulario()"
          >
            <mat-icon class="!mr-1">add</mat-icon>
            Novo Ativo
          </button>
        }
      </div>

      <app-inventario-filter
        class="shrink-0 block"
        (tomboEncontrado)="abrirDetalhes($event)"
      />

      <app-inventario-table
        class="flex-1 min-h-0 flex flex-col"
        [data]="store.itens()"
        [isLoading]="store.isLoadingItens()"
        [totalElements]="store.itensTotalElements()"
        [pageSize]="store.itensSize()"
        [currentPage]="store.itensPage()"
        [canManage]="authStore.canGerenciarInventario()"
        (detalhes)="abrirDetalhes($event)"
        (editar)="abrirModalFormulario($event)"
        (toggleStatus)="confirmarToggleStatus($event.item, $event.ativo)"
        (pageChange)="onPageChange($event)"
      />
    </div>
  `
})
export default class InventarioListPage implements OnInit {
  // Injeção de dependências
  protected readonly store = inject(InventarioStore);
  protected readonly authStore = inject(AuthStore);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly confirmService = inject(CustomDeleteService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const params = this.store.itensQueryParams();
      this.store.loadItens(params);
    });
  }

  ngOnInit() {
    this.store.reloadItens();
  }

  onPageChange(event: PageEvent) {
    this.store.updateItensPagination(event.pageIndex, event.pageSize);
    this.store.reloadItens();
  }

  abrirModalFormulario(item?: InventarioResponse) {
    const dialogRef = this.dialog.open(InventarioFormDialogComponent, {
      width: '780px',
      maxWidth: '95vw',
      disableClose: true,
      panelClass: 'custom-dialog',
      data: item ?? null,
      injector: this.injector
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((atualizou) => {
        if (atualizou) {
          this.store.reloadItens();
        }
      });
  }

  abrirDetalhes(item: InventarioResponse) {
    this.dialog.open(InventarioDetalheDialogComponent, {
      width: '720px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog',
      data: item,
      injector: this.injector
    });
  }

  async confirmarToggleStatus(item: InventarioResponse, novoStatus: boolean) {
    if (!novoStatus) {
      const confirmado = await this.confirmService.confirm({
        title: 'Inativar item patrimonial',
        message: `Deseja inativar o bem de tombo <strong>${item.numeroTombo}</strong>?`
      });
      if (!confirmado) {
        this.store.reloadItens();
        return;
      }
    }

    this.store.alterarStatusItem({ id: item.id, ativo: novoStatus });
  }
}
