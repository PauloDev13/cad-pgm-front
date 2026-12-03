import { InventarioFiltroParams, InventarioResponse } from '../models/inventario.model';
import { AndarCodigo } from '../../manutencao/models/manutencao-enums.model';
import { AndarOption, EstadoConservacao, EstadoConservacaoOption, SalaOption } from '../models/inventario-enums.model';
import { TipoMovelFiltroParams, TipoMovelRequest, TipoMovelResponse } from '../models/tipo-movel.model';
import {
  CaracteristicaFiltroParams,
  DescricaoCaracteristicaRequest,
  DescricaoCaracteristicaResponse
} from '../models/caracteristica.model';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed, inject } from '@angular/core';
import { InventarioService } from '../services/inventario.service';
import { TipoMovelService } from '../services/tipo-movel.service';
import { CaracteristicaService } from '../services/caracteristica.service';
import { ManutencaoLocalizacaoService } from '../../manutencao/services/manutencao-localizacao.service';
import { ErrorHandlerService } from '../../../shared/service/error-handler.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { NotificationService } from '../../../shared/service/NotificationSnackbar.service';

type InventarioState = {
  isLoadingItens: boolean;
  itens: InventarioResponse[];
  itensTotalElements: number;
  itensPage: number;
  itensSize: number;
  itensSort: string;
  filtroTermo: string;
  filtroTipoMovelId: number | null;
  filtroAndar: AndarCodigo | null;
  filtroSalaId: number | null;
  filtroEstado: EstadoConservacao | null;
  filtroAtivo: boolean | null;
  itensReloadTrigger: number;

  tiposAtivosDropdown: TipoMovelResponse[];
  andares: AndarOption[];
  salasFiltro: SalaOption[];
  estadosConservacao: EstadoConservacaoOption[];

  isLoadingTipos: boolean;
  tipos: TipoMovelResponse[];
  tiposTotalElements: number;
  tiposPage: number;
  tiposSize: number;
  tiposTermo: string;
  tiposReloadTrigger: number;

  isLoadingCaracteristicas: boolean;
  caracteristicas: DescricaoCaracteristicaResponse[];
  caracteristicasTotalElements: number;
  caracteristicasPage: number;
  caracteristicasSize: number;
  caracteristicasFiltroTipoId: number | null;
  caracteristicasReloadTrigger: number;
};

const initialState: InventarioState = {
  isLoadingItens: false,
  itens: [],
  itensTotalElements: 0,
  itensPage: 0,
  itensSize: 10,
  itensSort: 'numeroTombo,asc',
  filtroTermo: '',
  filtroTipoMovelId: null,
  filtroAndar: null,
  filtroSalaId: null,
  filtroEstado: null,
  filtroAtivo: null,
  itensReloadTrigger: 0,

  tiposAtivosDropdown: [],
  andares: [],
  salasFiltro: [],
  estadosConservacao: [],

  isLoadingTipos: false,
  tipos: [],
  tiposTotalElements: 0,
  tiposPage: 0,
  tiposSize: 10,
  tiposTermo: '',
  tiposReloadTrigger: 0,

  isLoadingCaracteristicas: false,
  caracteristicas: [],
  caracteristicasTotalElements: 0,
  caracteristicasPage: 0,
  caracteristicasSize: 10,
  caracteristicasFiltroTipoId: null,
  caracteristicasReloadTrigger: 0
};

export const InventarioStore = signalStore(
  { providedIn: 'root' },

  withState(initialState),

  withComputed((store) => ({
    itensQueryParams: computed((): InventarioFiltroParams => {
      store.itensReloadTrigger();
      return {
        termo: store.filtroTermo().trim() || undefined,
        tipoMovelId: store.filtroTipoMovelId() ?? undefined,
        andar: store.filtroAndar() ?? undefined,
        salaId: store.filtroSalaId() ?? undefined,
        estado: store.filtroEstado() ?? undefined,
        ativo: store.filtroAtivo() ?? undefined,
        page: store.itensPage(),
        size: store.itensSize(),
        sort: store.itensSort()
      };
    }),

    tiposQueryParams: computed((): TipoMovelFiltroParams => {
      store.tiposReloadTrigger();
      return {
        termo: store.tiposTermo().trim() || undefined,
        page: store.tiposPage(),
        size: store.tiposSize(),
        sort: 'nome,asc'
      };
    }),

    caracteristicasQueryParams: computed((): CaracteristicaFiltroParams => {
      store.caracteristicasReloadTrigger();
      return {
        tipoMovelId: store.caracteristicasFiltroTipoId() ?? undefined,
        page: store.caracteristicasPage(),
        size: store.caracteristicasSize(),
        sort: 'descricao,asc'
      };
    })
  })),

  // ==========================================================
  // BLOCO 1: CONSULTAS, PAGINAÇÃO E DROPDOWNS
  // ==========================================================
  withMethods((
    store,
    inventarioService = inject(InventarioService),
    tipoMovelService = inject(TipoMovelService),
    caracteristicaService = inject(CaracteristicaService),
    localizacaoService = inject(ManutencaoLocalizacaoService),
    errorHandler = inject(ErrorHandlerService)
  ) => ({
    updateItensPagination(page: number, size: number) {
      patchState(store, { itensPage: page, itensSize: size });
    },

    updateItensFiltros(filtros: Partial<Pick<
      InventarioState,
      'filtroTermo' | 'filtroTipoMovelId' | 'filtroAndar' | 'filtroSalaId' | 'filtroEstado' | 'filtroAtivo'
    >>) {
      patchState(store, { ...filtros, itensPage: 0 });
    },

    clearItensFiltros() {
      patchState(store, {
        filtroTermo: '',
        filtroTipoMovelId: null,
        filtroAndar: null,
        filtroSalaId: null,
        filtroEstado: null,
        filtroAtivo: null,
        salasFiltro: [],
        itensPage: 0
      });
    },

    reloadItens() {
      patchState(store, { itensReloadTrigger: store.itensReloadTrigger() + 1 });
    },

    updateTiposPagination(page: number, size: number) {
      patchState(store, { tiposPage: page, tiposSize: size });
    },

    updateTiposTermo(termo: string) {
      patchState(store, { tiposTermo: termo, tiposPage: 0 });
    },

    reloadTipos() {
      patchState(store, { tiposReloadTrigger: store.tiposReloadTrigger() + 1 });
    },

    updateCaracteristicasPagination(page: number, size: number) {
      patchState(store, { caracteristicasPage: page, caracteristicasSize: size });
    },

    updateCaracteristicasTipoFiltro(tipoMovelId: number | null) {
      patchState(store, { caracteristicasFiltroTipoId: tipoMovelId, caracteristicasPage: 0 });
    },

    reloadCaracteristicas() {
      patchState(store, { caracteristicasReloadTrigger: store.caracteristicasReloadTrigger() + 1 });
    },

    invalidarCacheTiposAtivos() {
      patchState(store, { tiposAtivosDropdown: [] });
    },

    loadItens: rxMethod<InventarioFiltroParams>(
      pipe(
        tap(() => patchState(store, { isLoadingItens: true })),
        switchMap((params) =>
          inventarioService.listarPaginado(params).pipe(
            tapResponse({
              next: (res) =>
                patchState(store, {
                  itens: res.content ?? [],
                  itensTotalElements: res.page?.totalElements ?? 0,
                  isLoadingItens: false
                }),
              error: (err) => {
                patchState(store, { isLoadingItens: false, itens: [], itensTotalElements: 0 });
                errorHandler.handle(err, 'Inventário de Mobiliário');
              }
            })
          )
        )
      )
    ),

    loadTiposPaginados: rxMethod<TipoMovelFiltroParams>(
      pipe(
        tap(() => patchState(store, { isLoadingTipos: true })),
        switchMap((params) =>
          tipoMovelService.listarPaginado(params).pipe(
            tapResponse({
              next: (res) =>
                patchState(store, {
                  tipos: res.content ?? [],
                  tiposTotalElements: res.page?.totalElements ?? 0,
                  isLoadingTipos: false
                }),
              error: (err) => {
                patchState(store, { isLoadingTipos: false, tipos: [], tiposTotalElements: 0 });
                errorHandler.handle(err, 'Tipos de Bem');
              }
            })
          )
        )
      )
    ),

    loadCaracteristicasPaginadas: rxMethod<CaracteristicaFiltroParams>(
      pipe(
        tap(() => patchState(store, { isLoadingCaracteristicas: true })),
        switchMap((params) =>
          caracteristicaService.listarPaginado(params).pipe(
            tapResponse({
              next: (res) =>
                patchState(store, {
                  caracteristicas: res.content ?? [],
                  caracteristicasTotalElements: res.page?.totalElements ?? 0,
                  isLoadingCaracteristicas: false
                }),
              error: (err) => {
                patchState(store, {
                  isLoadingCaracteristicas: false,
                  caracteristicas: [],
                  caracteristicasTotalElements: 0
                });
                errorHandler.handle(err, 'Características');
              }
            })
          )
        )
      )
    ),

    ensureTiposAtivos: rxMethod<void>(
      pipe(
        switchMap(() => {
          if (store.tiposAtivosDropdown().length > 0) return EMPTY;
          return tipoMovelService.listarAtivos().pipe(
            tapResponse({
              next: (tipos) => patchState(store, { tiposAtivosDropdown: tipos }),
              error: (err) => errorHandler.handle(err, 'Tipos de Bem Ativos')
            })
          );
        })
      )
    ),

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

    ensureEstadosConservacao: rxMethod<void>(
      pipe(
        switchMap(() => {
          if (store.estadosConservacao().length > 0) return EMPTY;
          return inventarioService.listarEstadosConservacao().pipe(
            tapResponse({
              next: (estados) => patchState(store, { estadosConservacao: estados }),
              error: (err) => errorHandler.handle(err, 'Estados de Conservação')
            })
          );
        })
      )
    ),

    loadSalasFiltroPorAndar: rxMethod<AndarCodigo | null>(
      pipe(
        tap((andar) => {
          if (!andar) patchState(store, { salasFiltro: [], filtroSalaId: null });
        }),
        switchMap((andar) => {
          if (!andar) return EMPTY;
          return localizacaoService.listarSalasPorAndar(andar).pipe(
            tapResponse({
              next: (salas) => patchState(store, { salasFiltro: salas }),
              error: (err) => errorHandler.handle(err, 'Salas por Andar')
            })
          );
        })
      )
    )
  })),

  // ==========================================================
  // BLOCO 2: MUTAÇÕES E ALTERAÇÃO DE STATUS
  // ==========================================================
  withMethods((
    store,
    inventarioService = inject(InventarioService),
    tipoMovelService = inject(TipoMovelService),
    caracteristicaService = inject(CaracteristicaService),
    notificationService = inject(NotificationService),
    errorHandler = inject(ErrorHandlerService)
  ) => ({
    alterarStatusItem: rxMethod<{ id: number; ativo: boolean }>(
      pipe(
        switchMap(({ id, ativo }) =>
          inventarioService.alterarStatus(id, ativo).pipe(
            tapResponse({
              next: () => {
                ativo
                  ? notificationService.success(
                    'Bem patrimonial ativado com sucesso!',
                    'Inventário'
                  )
                  : notificationService.warning(
                    'Bem patrimonial inativado com sucesso!',
                    'Inventário'
                  );
                store.reloadItens();
              },
              error: (err) => {
                errorHandler.handle(err, 'Alteração de Status');
                store.reloadItens();
              }
            })
          )
        )
      )
    ),

    salvarTipoMovel: rxMethod<{
      isEdit: boolean;
      id?: number;
      payload: TipoMovelRequest;
      onSuccess: () => void;
    }>(
      pipe(
        switchMap(({ isEdit, id, payload, onSuccess }) => {
          const req$ = isEdit
            ? tipoMovelService.atualizar(id!, payload)
            : tipoMovelService.criar(payload);

          const titulo = isEdit
            ? 'Atualizar Tipo de Bem'
            : 'Cadastrar Tipo de Bem';

          return req$.pipe(
            tapResponse({
              next: () => {
                notificationService.success(
                  `Tipo de bem ${isEdit ? 'atualizado' : 'cadastrado'} com sucesso!`,
                  titulo
                );
                store.invalidarCacheTiposAtivos();
                store.ensureTiposAtivos();
                store.reloadTipos();
                onSuccess();
              },
              error: (err) => errorHandler.handle(err, titulo)
            })
          );
        })
      )
    ),

    alterarStatusTipoMovel: rxMethod<{ id: number; ativo: boolean }>(
      pipe(
        switchMap(({ id, ativo }) =>
          tipoMovelService.alterarStatus(id, ativo).pipe(
            tapResponse({
              next: () => {
                ativo
                  ? notificationService.success('Tipo de bem ativado!', 'Tipos de Bem')
                  : notificationService.warning('Tipo de bem desativado!', 'Tipos de Bem');
                store.invalidarCacheTiposAtivos();
                store.ensureTiposAtivos();
                store.reloadTipos();
              },
              error: (err) => {
                errorHandler.handle(err, 'Alteração de Status');
                store.reloadTipos();
              }
            })
          )
        )
      )
    ),

    salvarCaracteristica: rxMethod<{
      isEdit: boolean;
      id?: number;
      payload: DescricaoCaracteristicaRequest;
      onSuccess: () => void;
    }>(
      pipe(
        switchMap(({ isEdit, id, payload, onSuccess }) => {
          const req$ = isEdit
            ? caracteristicaService.atualizar(id!, payload)
            : caracteristicaService.criar(payload);
          const titulo = isEdit
            ? 'Atualizar Característica'
            : 'Cadastrar Característica';

          return req$.pipe(
            tapResponse({
              next: () => {
                notificationService.success(
                  `Característica ${isEdit
                    ? 'atualizada'
                    : 'cadastrada'} com sucesso!`,
                  titulo
                );
                store.reloadCaracteristicas();
                onSuccess();
              },
              error: (err) => errorHandler.handle(err, titulo)
            })
          );
        })
      )
    ),

    alterarStatusCaracteristica: rxMethod<{ id: number; ativo: boolean }>(
      pipe(
        switchMap(({ id, ativo }) =>
          caracteristicaService.alterarStatus(id, ativo).pipe(
            tapResponse({
              next: () => {
                ativo
                  ? notificationService.success(
                    'Característica ativada!',
                    'Características'
                  )
                  : notificationService.warning(
                    'Característica desativada!',
                    'Características'
                  );
                store.reloadCaracteristicas();
              },
              error: (err) => {
                errorHandler.handle(err, 'Alteração de Status');
                store.reloadCaracteristicas();
              }
            })
          )
        )
      )
    )
  }))
);
