import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InventarioService } from '../../services/inventario.service';
import { NotificationService } from '../../../../shared/service/NotificationSnackbar.service';
import { validarArquivoFotoInventario } from '../../utils/imagem-validacao.util';

@Component({
  selector: 'app-inventario-foto-preview',
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-2">
      <div
        class="relative w-full h-52 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50
               flex items-center justify-center overflow-hidden"
      >
        @let fotoUrl = displayUrl();

        @if (isLoadingFoto()) {
          <mat-spinner diameter="36" />
        } @else if (fotoUrl) {
          <img
            [src]="fotoUrl"
            alt="Foto do bem patrimonial"
            class="w-full h-full object-contain bg-white" />
        } @else {
          <div class="flex flex-col items-center text-gray-400 px-4 text-center">
            <mat-icon class="!text-5xl !w-12 !h-12 mb-1">inventory_2</mat-icon>
            <span class="text-xs font-medium">Nenhuma foto cadastrada</span>
            @if (!readonly()) {
              <span class="text-[11px] text-gray-400">JPG ou PNG até 1.5 MB</span>
            }
          </div>
        }
      </div>

      @if (!readonly()) {
        <div class="flex flex-wrap items-center gap-2">
          <input
            #fileInput
            type="file"
            accept="image/png, image/jpeg"
            class="hidden"
            (change)="onFileChange($event, fileInput)"
          />

          <button
            mat-stroked-button
            type="button"
            class="!rounded-3xl !border-blue-600 !text-blue-700"
            (click)="fileInput.click()"
          >
            <mat-icon>upload</mat-icon>
            {{ displayUrl() ? 'Substituir Foto' : 'Selecionar Foto' }}
          </button>

          @if (localPreviewUrl()) {
            <button
              mat-button
              type="button"
              color="warn"
              class="!rounded-3xl"
              (click)="limparSelecaoLocal(fileInput)"
            >
              <mat-icon>close</mat-icon>
              Descartar Seleção
            </button>
          } @else if (possuiFoto() && itemId()) {
            <button
              mat-button
              type="button"
              color="warn"
              class="!rounded-3xl"
              (click)="removeFotoRequested.emit()"
            >
              <mat-icon>delete_outline</mat-icon>
              Remover Foto
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: ``
})
export class InventarioFotoPreviewComponent {
  // Inputs
  readonly itemId = input<number | null>(null);
  readonly possuiFoto = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly refreshKey = input<number>(0);
  // Outputs
  readonly fileSelected = output<File | null>();
  readonly removeFotoRequested = output<void>();
  // Signals
  readonly isLoadingFoto = signal(false);
  protected readonly localPreviewUrl = signal<string | null>(null);
  private readonly remoteObjectUrl = signal<string | null>(null);

  // Computed
  readonly displayUrl = computed(() => this.localPreviewUrl() ?? this.remoteObjectUrl());

  // Injeção de dependências
  private readonly inventarioService = inject(InventarioService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);


  constructor() {
    effect((onCleanup) => {
      const id = this.itemId();
      const temFoto = this.possuiFoto();
      this.refreshKey();

      // Lê e revoga sem registrar remoteObjectUrl como dependência deste effect()
      untracked(() => this.revogarUrl('remote'));

      if (!id || !temFoto) {
        this.isLoadingFoto.set(false);
        return;
      }

      this.isLoadingFoto.set(true);

      const sub = this.inventarioService.obterFotoBlob(id)
        .subscribe({
          next: (blob) => {
            this.revogarUrl('remote');
            this.remoteObjectUrl.set(URL.createObjectURL(blob));
            this.isLoadingFoto.set(false);
          },
          error: () => this.isLoadingFoto.set(false)
        });

      // Cancela requisição anterior se itemId/possuiFoto/refreshKey mudar ou ao destruir
      onCleanup(() => sub.unsubscribe());
    });

    this.destroyRef.onDestroy(() => {
      this.revogarUrl('remote');
      this.revogarUrl('local');
    });
  }

  onFileChange(event: Event, inputEl: HTMLInputElement) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const validacao = validarArquivoFotoInventario(file);
    
    if (!validacao.valida) {
      this.notificationService.warning(validacao.erro!, 'Imagem inválida');
      inputEl.value = '';
      return;
    }

    this.revogarUrl('local');
    this.localPreviewUrl.set(URL.createObjectURL(file));
    this.fileSelected.emit(file);
  }

  limparSelecaoLocal(inputEl?: HTMLInputElement) {
    this.revogarUrl('local');
    if (inputEl) inputEl.value = '';
    this.fileSelected.emit(null);
  }

  private revogarUrl(tipo: 'remote' | 'local') {
    const sig = tipo === 'remote' ? this.remoteObjectUrl : this.localPreviewUrl;
    const url = sig();

    if (url?.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
    sig.set(null);
  }
}
