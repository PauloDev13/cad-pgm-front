import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { InventarioResponse } from '../../models/inventario.model';
import { ESTADO_CONSERVACAO_BADGE_CLASSES } from '../../models/inventario-enums.model';
import { InventarioFotoPreviewComponent } from '../inventario-foto-preview/inventario-foto-preview.component';

@Component({
  selector: 'app-inventario-detalhe-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    InventarioFotoPreviewComponent
  ],
  template: `
    <div class="flex justify-between items-center px-6 pt-4 pb-3 border-b border-gray-200">
      <div>
        <h2 class="text-xl font-bold text-blue-700 m-0">Detalhes do Ativo</h2>
        <!--        <h2 class="text-xl font-bold text-gray-700 m-0">{{ item.tipoMovelNome }}</h2>-->
        <span class="text-base font-mono font-bold text-gray-700 uppercase">
          TOMBO Nº {{ item.numeroTombo }}
        </span>
      </div>
      <button
        mat-icon-button
        mat-dialog-close
        class="!w-8 !h-8 !flex !items-center !justify-center !bg-blue-600 hover:!bg-blue-500 !text-white !rounded-full"
      >
        <mat-icon class="!scale-90">close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="!p-6 flex flex-col gap-5 max-h-[80vh] custom-scrollbar">
      <!-- Foto do Bem (MinIO via Blob autenticado) -->
      <app-inventario-foto-preview
        [itemId]="item.id"
        [possuiFoto]="item.possuiFoto"
        [readonly]="true"
      />

      <!-- Badges de Estado e Status -->
      <div class="flex flex-wrap my-2 items-center gap-2">
        <span
          [class]="getEstadoBadgeClass(item.estadoConservacao)"
          class="px-3 py-1 rounded-full text-xs font-semibold"
        >
          Conservação: {{ item.estadoConservacaoRotulo }}
        </span>

        <span
          [class]="item.ativo
            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
            : 'bg-gray-100 text-gray-600 border-gray-300'"
          class="px-3 py-1 rounded-full text-xs font-semibold border"
        >
          {{ item.ativo ? 'Registro Ativo' : 'Registro Inativo' }}
        </span>
      </div>

      <!-- Dados Principais -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
        <div>
          <span class="text-xs text-gray-500 font-medium">Tipo de Ativo</span>
          <p class="font-semibold text-gray-800 m-0">{{ item.tipoMovelNome }}</p>
        </div>

        <div>
          <span class="text-xs text-gray-500 font-medium">Característica</span>
          <p class="font-semibold text-gray-800 m-0">{{ item.descricaoCaracteristica }}</p>
        </div>

        <div>
          <span class="text-xs text-gray-500 font-medium">Andar</span>
          <p class="font-semibold text-gray-800 m-0">{{ item.andarRotulo }}</p>
        </div>

        <div>
          <span class="text-xs text-gray-500 font-medium">Sala</span>
          <p class="font-semibold text-gray-800 m-0">{{ item.salaNumeroIdentificacao }}</p>
        </div>
      </div>

      <!-- Observação -->
      <div>
        <h4 class="text-xs font-bold text-blue-700 uppercase tracking-wider my-1 ">Observação</h4>
        <p class="text-sm text-gray-700 bg-white p-3 rounded-lg border border-gray-200 whitespace-pre-wrap m-0">
          {{ item.observacao || 'Nenhuma observação registrada.' }}
        </p>
      </div>

      <!-- Metadados de Auditoria -->
      <div class="flex flex-col sm:flex-row justify-between text-xs text-gray-400 pt-2 border-t border-gray-100 gap-1">
        <span>Cadastrado em: {{ item.dataCriacao | date: 'dd/MM/yyyy HH:mm' }}</span>
        <span>Última atualização: {{ item.dataAtualizacao | date: 'dd/MM/yyyy HH:mm' }}</span>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="!px-6 !py-3 bg-gray-50 !border-t !border-gray-200">
      <button mat-flat-button mat-dialog-close class="!rounded-3xl !bg-blue-600 !text-white">
        Fechar
      </button>
    </mat-dialog-actions>
  `,
  styles: ``
})
export class InventarioDetalheDialogComponent {
  readonly item = inject<InventarioResponse>(MAT_DIALOG_DATA);

  getEstadoBadgeClass(estado: InventarioResponse['estadoConservacao']): string {
    return ESTADO_CONSERVACAO_BADGE_CLASSES[estado] ?? 'bg-gray-100 text-gray-800';
  }
}
