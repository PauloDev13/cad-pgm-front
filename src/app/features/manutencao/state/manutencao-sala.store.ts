import { computed, inject } from '@angular/core';
import { AndarResponseDTO, SalaResponseDTO } from '../models/manutencao-catalogo.model';
import { AndarCodigo } from '../models/manutencao-enums.model';
import { SalaFiltroParams, SalaRequestDTO, SalaSortField } from '../models/manutencao-sala.model';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ManutencaoSalaService } from '../services/manutencao-sala.service';
import { ErrorHandlerService } from '../../../shared/service/error-handler.service';
import { ManutencaoLocalizacaoService } from '../services/manutencao-localizacao.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { NotificationService } from '../../../shared/service/NotificationSnackbar.service';
import { HttpErrorResponse } from '@angular/common/http';
import { SortDirection } from '@angular/material/sort';

type ManutencaoSalaState = {
  isLoading: boolean;
  isSubmitting: boolean;
  salas: SalaResponseDTO[];
  totalElements: number;
  currentPage: number;
  pageSize: number;
  sortActive: SalaSortField;
  sortDirection: SortDirection;
  filtroNome: string;
  filtroAndar: AndarCodigo | null;
  filtroAtivo: boolean | null;
  andares: AndarResponseDTO[];
  reloadTrigger: number;
};

const initialState: ManutencaoSalaState = {
  isLoading: false,
  isSubmitting: false,
  salas: [],
  totalElements: 0,
  currentPage: 0,
  pageSize: 10,
  sortActive: 'numeroIdentificacao',
  sortDirection: 'asc',
  filtroNome: '',
  filtroAndar: null,
  filtroAtivo: null,
  andares: [],
  reloadTrigger: 0
};

export const ManutencaoSalaStore = signalStore(
  withState(initialState),

  withComputed((store) => ({
    queryParams: computed((): SalaFiltroParams => {
      store.reloadTrigger();
      return {
        nome: store.filtroNome().trim() || undefined,
        andar: store.filtroAndar() ?? undefined,
        ativo: store.filtroAtivo() ?? undefined,
        page: store.currentPage(),
        size: store.pageSize(),
        sort: `${store.sortActive()},${store.sortDirection()}`
      };
    }),

    hasActiveFilters: computed(() =>
      store.filtroNome().trim() !== '' ||
      store.filtroAndar() !== null ||
      store.filtroAtivo() !== null
    )
  })),

  withMethods((
    store,
    salaService = inject(ManutencaoSalaService),
    localizacaoService = inject(ManutencaoLocalizacaoService),
    errorHandler = inject(ErrorHandlerService)
  ) => ({
    updatePagination(page: number, size: number) {
      patchState(store, { currentPage: page, pageSize: size });
    },

    updateSort(active: SalaSortField, direction: SortDirection) {
      patchState(store, { sortActive: active, sortDirection: direction, currentPage: 0 });
    },

    updateFiltros(
      filtros: Partial<Pick<ManutencaoSalaState, 'filtroNome' | 'filtroAndar' | 'filtroAtivo'>>
    ) {
      patchState(store, { ...filtros, currentPage: 0 });
    },

    clearFiltros() {
      patchState(store, {
        filtroNome: '',
        filtroAndar: null,
        filtroAtivo: null,
        currentPage: 0
      });
    },

    reloadSalas() {
      patchState(store, { reloadTrigger: store.reloadTrigger() + 1 });
    },

    ensureAndares: rxMethod<void>(
      pipe(
        switchMap(() => {
          if (store.andares().length > 0) return EMPTY;

          return localizacaoService.listarAndares().pipe(
            tapResponse({
              next: (andares) => patchState(store, { andares }),
              error: (err) => errorHandler.handle(err, 'Andares')
            })
          );
        })
      )
    ),

    loadSalasPaginadas: rxMethod<SalaFiltroParams>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((params) =>
          salaService.listarPaginado(params).pipe(
            tapResponse({
              next: (res) =>
                patchState(store, {
                  salas: res.content ?? [],
                  totalElements: res.page?.totalElements ?? res.totalElements ?? 0,
                  isLoading: false
                }),
              error: (err) => {
                patchState(store, { isLoading: false, salas: [], totalElements: 0 });
                errorHandler.handle(err, 'Listagem de Salas');
              }
            })
          )
        )
      )
    )
  })),

  withMethods((
    store,
    salaService = inject(ManutencaoSalaService),
    notificationService = inject(NotificationService),
    errorHandler = inject(ErrorHandlerService)
  ) => ({
    salvarSala: rxMethod<{
      isEdit: boolean;
      id?: number;
      payload: SalaRequestDTO;
      onSuccess: () => void;
    }>(
      pipe(
        tap(() => patchState(store, { isSubmitting: true })),
        switchMap(({ isEdit, id, payload, onSuccess }) => {
          const req$ = isEdit
            ? salaService.atualizar(id!, payload)
            : salaService.criar(payload);

          const titulo = isEdit ? 'Atualização de Sala' : 'Cadastro de Sala';

          return req$.pipe(
            tapResponse({
              next: (salva) => {
                patchState(store, { isSubmitting: false });
                notificationService.success(
                  `Sala "${salva.numeroIdentificacao}" ${isEdit ? 'atualizada' : 'cadastrada'} com sucesso!`,
                  titulo
                );
                store.reloadSalas();
                onSuccess();
              },
              error: (err) => {
                patchState(store, { isSubmitting: false });
                errorHandler.handle(err, titulo);
              }
            })
          );
        })
      )
    ),

    alterarStatusSala: rxMethod<{ sala: SalaResponseDTO; ativo: boolean }>(
      pipe(
        switchMap(({ sala, ativo }) =>
          salaService.alterarStatus(sala.id, ativo).pipe(
            tapResponse({
              next: () => {
                ativo
                  ? notificationService.success(
                    `Sala "${sala.numeroIdentificacao}" ativada com sucesso!`,
                    'Status da Sala'
                  )
                  : notificationService.warning(
                    `Sala "${sala.numeroIdentificacao}" inativada com sucesso!`,
                    'Status da Sala'
                  );
                store.reloadSalas();
              },
              error: (err) => {
                errorHandler.handle(err, 'Alteração de Status da Sala');
                store.reloadSalas();
              }
            })
          )
        )
      )
    ),

    excluirSala: rxMethod<{ sala: SalaResponseDTO }>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap(({ sala }) =>
          salaService.excluir(sala.id).pipe(
            tapResponse({
              next: () => {
                patchState(store, { isLoading: false });
                notificationService.success(
                  `Sala "${sala.numeroIdentificacao}" excluída com sucesso!`,
                  'Exclusão de Sala'
                );
                if (store.salas().length === 1 && store.currentPage() > 0) {
                  store.updatePagination(store.currentPage() - 1, store.pageSize());
                }
                store.reloadSalas();
              },
              error: (err) => {
                patchState(store, { isLoading: false });
                if (
                  err instanceof HttpErrorResponse &&
                  err.status === 409 &&
                  typeof err.error?.message === 'string' &&
                  err.error.message.trim() !== ''
                ) {
                  notificationService.warning(
                    err.error.message,
                    'Exclusão não permitida',
                    { duration: 6000 }
                  );
                  return;
                }
                errorHandler.handle(err, 'Exclusão de Sala');
              }
            })
          )
        )
      )
    )
  }))
);
