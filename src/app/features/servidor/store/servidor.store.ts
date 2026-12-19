import {
  IServidorExcludedQueryParams,
  IServidorQueryParams,
  ServidorRequestDTO,
  ServidorResponseDTO,
  TServidorDelete
} from '../models/servidor.model';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { computed, DestroyRef, effect, inject } from '@angular/core';
import { ServidorService } from '../services/servidor.service';
import { NotificationService } from '../../../shared/service/NotificationSnackbar.service';
import { ErrorHandlerService } from '../../../shared/service/error-handler.service';
import { DominioService } from '../services/dominio.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { debounceTime, distinctUntilChanged, pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
// import { environment } from '../../../../environments/environment';
import { AuthStore } from '../../../core/auth/store/auth.store';
import { NotificationStreamService } from '../../notificacao/services/notification-stream.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';


type ServidorState = {
  // State da seleção feita nos combos
  selectedStatusId: number | null;
  selectedCargoId: number | null;
  selectedSetorId: number | null;

  // State do spinner
  isLoading: boolean;

  // Estado da listagem
  servidores: ServidorResponseDTO[];

  // Estado do número de registro cujo status está como pendente
  totalPendentes: number;

  // Estado dos filtros e paginação
  searchTerm: string;
  searchType: 'NOME' | 'CPF' | 'MATRICULA';
  currentPage: number;
  pageSize: number;
  totalElements: number;

  // Controla se a página de listagem de servidores está visível.
  // Evita recargas de lista em segundo plano quando o usuário está em outra página.
  isServidorPageActive: boolean;

  // Gatilho invisível para forçar recarregamento (ex: após deletar)
  reloadTrigger: number;

  // State para os dados de Desligados
  excludedServidores: ServidorResponseDTO[];
  excludedSearchTerm: string;
  excludedSearchType: 'NOME' | 'CPF';
  excludedCurrentPage: number;
  excludedPageSize: number;
  excludedTotalElements: number;
  excludedReloadTrigger: number; // Gatilho independente para a lixeira
}

const initialState: ServidorState = {
  // Inicialização do State para Ativos
  selectedStatusId: null,
  selectedCargoId: null,
  selectedSetorId: null,
  isLoading: false,
  servidores: [],
  searchTerm: '',
  searchType: 'NOME',
  currentPage: 0,
  totalElements: 0,
  pageSize: 10,
  reloadTrigger: 0,
  totalPendentes: 0,
  isServidorPageActive: false,

  // Inicialização do State para Desligados
  excludedServidores: [],
  excludedSearchTerm: '',
  excludedSearchType: 'NOME',
  excludedCurrentPage: 0,
  excludedPageSize: 10,
  excludedTotalElements: 0,
  excludedReloadTrigger: 0
};

export const ServidoresStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withComputed((store, dominioService = inject(DominioService)) => ({
    // Método computado para filtro em Ativos
    queryParams: computed((): IServidorQueryParams => {
      const termo = store.searchTerm();
      const tipo = store.searchType();

      const statusId = store.selectedStatusId();
      const cargoId = store.selectedCargoId();
      const setorId = store.selectedSetorId();

      // Só reage ao gatilho de recarga quando a página de servidores está
      // visível. Assim, alterações feitas por outras instâncias não disparam
      // consultas "em segundo plano" enquanto o usuário está em outra página.
      if (store.isServidorPageActive()) {
        store.reloadTrigger();
      }

      return {
        page: store.currentPage(),
        size: store.pageSize(),
        nome: tipo === 'NOME' && termo ? termo : undefined,
        cpf: tipo === 'CPF' && termo ? termo : undefined,
        matricula: tipo === 'MATRICULA' && termo ? termo : undefined,
        statusId: statusId ? statusId : undefined,
        cargoId: cargoId ? cargoId : undefined,
        setorId: setorId ? setorId : undefined
      };
    }),
    // Método computado para filtro em Desligados
    excludedQueryParams: computed((): IServidorExcludedQueryParams => {
      const term = store.excludedSearchTerm();

      // Mesmo gating aplicado aos Desligados: só recarrega com a página visível
      if (store.isServidorPageActive()) {
        store.excludedReloadTrigger();
      }

      return {
        page: store.excludedCurrentPage(),
        size: store.excludedPageSize(),
        term: term ? term : undefined
      };
    }),

    // Métodos computado que carregam dados das entidades de domínio
    setores: computed(() => dominioService.setoresResource.value() ?? []),
    status: computed(() => dominioService.statusResource.value() ?? []),
    cargos: computed(() => dominioService.cargosResource.value() ?? []),
    vinculos: computed(() => dominioService.vinculosResource.value() ?? []),
    lotacoes: computed(() => dominioService.lotacoesResource.value() ?? []),
    sistemas: computed(() => dominioService.sistemasResource.value() ?? []),
    procuradores: computed(() => dominioService.procuradoresResource.value() ?? []),
    generos: computed(() => dominioService.generosResource.value() ?? []),
    aliases: computed(() => dominioService.aliasesResource.value() ?? []),
    atividades: computed(() => dominioService.atividadesResource.value() ?? [])
  })),

  withMethods((
    store,
    servidorService = inject(ServidorService),
    errorHandlerService = inject(ErrorHandlerService)) => ({

    // Marca quando a página de listagem de servidores está visível
    setServidorPageActive(active: boolean) {
      patchState(store, { isServidorPageActive: active });
    },

    // Atualiza o total de registros com o Status = Pendente
    loadTotalPendentes: rxMethod<void>(
      pipe(
        switchMap(() => servidorService.searchFilter({
          statusId: 4, page: 0, size: 1
        }).pipe(
          tapResponse({
            next: (response) => patchState(store, {
              totalPendentes: response.page.totalElements ?? 0
            }),
            error: (err) => errorHandlerService.handle(err, 'Erro ao buscar registros pendentes')
          })
        ))
      )
    )
  })),

  withMethods((
    store,
    servidorService = inject(ServidorService),
    notificationService = inject(NotificationService),
    errorHandlerService = inject(ErrorHandlerService),
    router = inject(Router)
  ) => ({
    // MÉTODOS DE GERENCIAMENTO DO STATE DOS DADOS DE ATIVOS
    // ========================================================
    saveServidor: rxMethod<{
      action: 'CREATE' | 'UPDATE' | 'REACTIVATE';
      servidorId?: number;
      payload: ServidorRequestDTO,
      onSuccess: (response: any, action: string) => void;
    }>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap(({ action, servidorId, payload, onSuccess }) => {
          let request$;
          let msgAction;
          let msgTitle;

          // 1. A Store decide a rota de API baseada na Action
          if (action === 'REACTIVATE') {
            request$ = servidorService.reactivate(servidorId!, payload);
            msgAction = 'readmitido';
            msgTitle = 'Readmissão';
          } else if (action === 'UPDATE') {
            request$ = servidorService.update(servidorId!, payload);
            msgAction = 'atualizado';
            msgTitle = 'Atualização';
          } else {
            request$ = servidorService.create(payload);
            msgAction = 'cadastrado';
            msgTitle = 'Cadastro';
          }

          return request$.pipe(
            tapResponse({
              next: (response) => {
                patchState(store, {
                  isLoading: false,
                  reloadTrigger: store.reloadTrigger() + 1
                });

                // Atualiza o número de registro com Status como "pendente"
                store.loadTotalPendentes();

                // Mensagem dinâmica conforme a ação
                const extraMsg = action === 'CREATE'
                  ? '<br>Você já pode gerenciar as permissões e anexar documentos.'
                  : '';

                notificationService.success(
                  `Servidor <strong>${payload.nome}</strong> ${msgAction} com sucesso! ${extraMsg}`,
                  msgTitle,
                  { duration: action === 'CREATE' ? 5000 : 3000 }
                );

                // Avisa o componente visual que deu certo e devolve os dados
                onSuccess(response, action);
              },
              error: (err) => {
                patchState(store, { isLoading: false });
                errorHandlerService.handle(err, msgTitle);
              }
            })
          );
        })
      )
    ),

    // Carrega os servidores
    loadServidores: rxMethod<IServidorQueryParams>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((params) => servidorService.searchFilter(params).pipe(
          tapResponse({
            next: (response) => patchState(store, {
              servidores: response.content,
              totalElements: response.page.totalElements ?? 0,
              isLoading: false
            }),
            error: (err) => {
              patchState(store, { isLoading: false });
              errorHandlerService.handle(err, 'Buscar Servidores');
            }
          })
        ))
      )
    ),
    // Atualiza os parâmetros do filtro quando uma opção é selecionada no combo
    updateDropdownFilter(
      filterParams: {
        selectedStatusId?: number | null,
        selectedCargoId?: number | null,
        selectedSetorId?: number | null
      }) {
      // O usuário filtrou algo novo, então sempre voltamos para a página 0
      patchState(store, { ...filterParams, currentPage: 0 });
    },

    // Atualiza os filtros dos Ativos e volta para a primeira página
    updateSearchType(type: 'NOME' | 'CPF' | 'MATRICULA') {
      patchState(store, { searchType: type, searchTerm: '', currentPage: 0 });
    },

    // Method reativo (Funil RxJS) para a digitação para os Ativos
    updateSearchTermDebounced: rxMethod<string>(
      pipe(
        debounceTime(500),
        distinctUntilChanged(),
        tap((termoDigitado) => {
          const termoLimpo = termoDigitado.trim();

          // Regra de Negócio preservada: Só busca se for vazio ou tiver >= 3 caracteres
          if (termoLimpo === '' || termoLimpo.length >= 3) {
            patchState(store, { searchTerm: termoLimpo, currentPage: 0 });
          }
        })
      )
    ),

    // Atualiza a paginação dos Ativos
    updatePagination(page: number, size: number) {
      patchState(store, { currentPage: page, pageSize: size });
    },

    updateLocalServidor(updatedServidor: ServidorResponseDTO) {
      patchState(store, (state) => ({
          servidores: state.servidores.map((servidor) =>
            servidor.id === updatedServidor.id ? updatedServidor : servidor)
        })
      );
    },

    // Força o recarregamento da lista dos Ativos
    reloadList() {
      patchState(store, { reloadTrigger: store.reloadTrigger() + 1 });
    },

    // MÉTODOS DE GERENCIAMENTO DO STATE DOS DADOS DE DESLIGADOS
    // ========================================================
    loadExcludedServidores: rxMethod<IServidorExcludedQueryParams>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((params) => servidorService.searchExcluded(params)
          .pipe(
            tapResponse({
              next: (response) => patchState(store, {
                excludedServidores: response.content,
                excludedTotalElements: response.page.totalElements ?? 0,
                isLoading: false
              }),
              error: (err) => {
                patchState(store, { isLoading: true });
                errorHandlerService.handle(err, 'Buscar Servidores');
              }
            })
          )
        )
      )
    ),

    // Atualiza os filtros dos Desligados e volta para a primeira página
    updateExcludedSearchType(type: 'NOME' | 'CPF') {
      patchState(store, { excludedSearchType: type, excludedSearchTerm: '', excludedCurrentPage: 0 });
    },

    // Método reativo (Funil RxJS) para a digitação para os Desligados
    updateExcludedSearchTermDebounced: rxMethod<string>(
      pipe(
        debounceTime(500),
        distinctUntilChanged(),
        tap((termoDigitado) => {
          const termoLimpo = termoDigitado.trim();
          if (termoLimpo === '' || termoLimpo.length >= 3) {
            patchState(store, { excludedSearchTerm: termoLimpo, excludedCurrentPage: 0 });
          }
        })
      )
    ),

    // Atualiza a paginação dos Desligados
    updateExcludedPagination(page: number, size: number) {
      patchState(store, { excludedCurrentPage: page, excludedPageSize: size });
    },

    // Força o recarregamento da lista dos Desligados
    reloadExcludeList() {
      patchState(store, { excludedReloadTrigger: store.excludedReloadTrigger() + 1 });
    },

    // Força o carregamento das duas listas (Ativos e Desligados)
    reloadBothList() {
      patchState(store, {
        reloadTrigger: store.reloadTrigger() + 1,
        excludedReloadTrigger: store.excludedReloadTrigger() + 1
      });
    },

    // Limpa os filtros de pesquisa dos Ativos
    clearAllFilters() {
      patchState(store, {
        selectedStatusId: null,
        selectedCargoId: null,
        selectedSetorId: null,
        searchTerm: '',
        searchType: 'NOME',
        currentPage: 0
      });

      // Limpa a URL apagando o parâmetro fantasma
      router.navigate([], {
        queryParams: { statusId: null }, // Passar null remove o parâmetro da URL
        queryParamsHandling: 'merge' // Garante que não vai quebrar a rota atual
      });
    },

    // Exclui (soft delete) registros dos Ativos
    deleteServidor: rxMethod<{ payload: TServidorDelete, onSuccess: () => void }>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap(({ payload, onSuccess }) => servidorService.delete(payload)
          .pipe(
            tapResponse({
              next: () => {
                patchState(store, { isLoading: false });
                // Se o servidor excluído estava com Status "Pendente", o total da badge muda.
                store.loadTotalPendentes();
                onSuccess();
              },
              error: (err: HttpErrorResponse) => {
                patchState(store, { isLoading: false });
                // errorHandlerService.handle(err, 'Excluir');
                notificationService.error(err.message, 'Desligar Servidor', {
                  duration: 5000
                });
              }
            })
          )
        )
      )
    )
  })),

  withMethods((store) => ({
    // Atualização automática disparada pelos eventos SSE com debounce:
    // várias alterações em rajada viram UMA única recarga das listas.
    notifyServidoresChanged: rxMethod<void>(
      pipe(
        debounceTime(500),
        tap(() => store.reloadBothList())
      )
    )
  })),

  withHooks({
    onInit(store) {
      // Injeções necessárias para lidar com eventos externos e limpeza
      const destroyRef = inject(DestroyRef);
      // const zone = inject(NgZone);
      const authStore = inject(AuthStore);
      const notificationStream = inject(NotificationStreamService);

      // Cargas iniciais
      store.loadServidores(store.queryParams);
      store.loadExcludedServidores(store.excludedQueryParams);
      store.loadTotalPendentes();

      /* ==============================================
          IMPLEMENTAÇÃO PARA OUVIR NOTIFICAÇÕES DO
          BACKEND QUANDO O STATUS MUDAR PARA 'PENDENTE'
      ============================================== */

      // URL que dispara as notificações
      // const sseUrl = `${environment.apiUrl}/api/notifications/stream`;

      // Abre a "rádio" (SSE) usando o TOKEN e o USUÁRIO vigentes NAQUELE MOMENTO.
      // Lê-los aqui (e não no onInit) garante que, após um novo login, ou quando o
      // token for rotacionado, a conexão seja (re)aberta com uma sessão válida.
      // const connectSSE = () => {
      //   const currentToken = localStorage.getItem('jwt-token');
      //   const currentLoggedUser = authStore.currentUser()?.sub;

      // Só conecta se existir uma sessão válida
      // if (!currentToken || !currentLoggedUser) return null;
      //
      // const ctrl = new AbortController();

      // Consome eventos do canal SSE único (sem abrir conexão duplicada)
      // Aceita 'pendentes-update' e 'pendentesUpdate' para compatibilidade com a divergência local do backend
      notificationStream.events$
        .pipe(takeUntilDestroyed(destroyRef))
        .subscribe((event) => {
          if (event.event === 'pendentes-update') {
            store.loadTotalPendentes();
          }

          if (event.event === 'servidores-changed') {
            const loggedUser = event.data;
            store.loadTotalPendentes();

            const me = authStore.currentUser()?.sub;
            if (me !== null && me !== undefined && me !== loggedUser) {
              store.notifyServidoresChanged();
            }
          }
        });

      // Conectando na "rádio" do backend COM segurança (Headers)
      // fetchEventSource(sseUrl, {
      // method: 'GET',
      // headers: {
      //   'Authorization': `Bearer ${currentToken}`,
      //   'Accept': 'text/event-stream'
      // },
      // signal: ctrl.signal,


      // Quando receber uma mensagem do backend
      // onmessage(event) {
      // Se o evento disparado pelo backend é do tipo 'pendentes-update'
      // if (event.event === 'pendentes-update') {
      //   zone.run(() => {
      // Dispara a mini-requisição para atualizar o total e refletir na tela!
      //     store.loadTotalPendentes();
      //   });
      // }

      // Se o evento disparado pelo backend é do tipo 'servidores-changed'
      // if (event.event === 'servidores-changed') {
      // Atribui a loggedUser o usuário logado que o backend enviou junto do evento
      // const loggedUser = event.data;

      // O backend emite 'pendentes-update' ao ENTRAR no Status "Pendente",
      // mas NÃO ao SAIR. Este evento cobre o caminho inverso: recalcula o
      // total em TODAS as instâncias sempre que qualquer registro muda.
      // zone.run(() => store.loadTotalPendentes());

      // Lê o usuário ATUAL de forma fresca (pode ter ocorrido um re-login)
      // const me = authStore.currentUser()?.sub;

      // Recarrega as listas automaticamente em TODAS as instâncias,
      // MENOS na que disparou a alteração (ela já recarrega pela
      // própria resposta do save local). O debounce agrupa rajadas.
      //     if (me !== null && me !== undefined && me !== loggedUser) {
      //       zone.run(() => store.notifyServidoresChanged());
      //     }
      //   }
      // },

      // Tratamento de erros e reconexão automática
      //   onerror(err) {
      //     console.warn('Conexão SSE oscilou. O navegador tentará reconectar...', err);
      //     return 5000;
      //   }
      // });

      //   return ctrl;
      // };

      // Controla a conexão ativa (para encerrar e (re)abrir quando preciso)
      // let ctrl: AbortController | null = null;

      // Mantém a "rádio" viva conforme a sessão muda:
      // - Token presente  => (re)abre a conexão com a sessão vigente
      // - Logout / token null => encerra a conexão
      // - Re-login / token rotacionado => derruba a antiga e abre uma nova
      // effect(() => {
      // const currentToken = authStore.token();

      // Fecha qualquer conexão anterior ao mudar o estado de autenticação
      // if (ctrl) {
      //   ctrl.abort();
      //   ctrl = null;
      // }

      // Se tem sessão, abre (ou reabre) a "rádio"
      // if (currentToken) {
      //   ctrl = connectSSE();
      // }
      // });

      // Prevenção de Memory Leak: Desliga o "rádio" e aborta o fetch
      // destroyRef.onDestroy(() => {
      //   ctrl?.abort();
      // });

      /* =====================
         FIM DA IMPLEMENTAÇÃO
      // ===================== */

      // O effect age como um observador silencioso monitorando o total de pendentes
      effect(() => {
        const total = store.totalPendentes();
        const currentStatus = store.selectedStatusId();

        // Se a contagem bater zero e o usuário estiver na tela de pendentes (status = 4)
        if (total === 0 && currentStatus === 4) {

          // Chama o clearAllFilters
          store.clearAllFilters();

          // O clearAllFilters limpa tudo, e como a Store é reativa,
          // a tabela vai recarregar automaticamente mostrando todos os servidores!
        }
      });
    }
  })
);
