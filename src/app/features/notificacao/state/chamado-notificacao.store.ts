// [NOVO ARQUIVO SUGERIDO] - Fonte única de verdade (Signals) para badge e alertas de chamados atribuídos ao usuário logado
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { pipe, switchMap } from 'rxjs';
import { ManutencaoChamadoService } from '../../manutencao/services/manutencao-chamado.service';
import { NotificationService } from '../../../shared/service/NotificationSnackbar.service';
import {
  NotificacaoChamadoResponsavelDTO,
  ResumoChamadosResponsavelResponseDTO
} from '../models/notification-event.model';

type ChamadoNotificacaoState = {
  totalAtivos: number;
  totalAtribuidos: number;
  totalEmAtendimento: number;
  responsavelId: number | null;
  ultimaAtualizacao: string | null;
  hasLoaded: boolean;
  isLoading: boolean;
};

const initialState: ChamadoNotificacaoState = {
  totalAtivos: 0,
  totalAtribuidos: 0,
  totalEmAtendimento: 0,
  responsavelId: null,
  ultimaAtualizacao: null,
  hasLoaded: false,
  isLoading: false
};

export const ChamadoNotificacaoStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withMethods((
    store,
    chamadoService = inject(ManutencaoChamadoService),
    notificationService = inject(NotificationService)
  ) => ({
    carregarResumo: rxMethod<{ exibirAvisoSePossuir: boolean }>(
      pipe(
        switchMap(({ exibirAvisoSePossuir }) => {
          patchState(store, { isLoading: true });
          return chamadoService.obterResumoChamadosResponsavel().pipe(
            tapResponse({
              next: (resumo: ResumoChamadosResponsavelResponseDTO) => {
                patchState(store, {
                  totalAtivos: resumo.totalAtivos,
                  totalAtribuidos: resumo.totalAtribuidos,
                  totalEmAtendimento: resumo.totalEmAtendimento,
                  responsavelId: resumo.responsavelId ?? store.responsavelId(),
                  hasLoaded: true,
                  isLoading: false
                });

                if (exibirAvisoSePossuir && resumo.totalAtivos > 0) {
                  const msg = resumo.totalAtivos === 1
                    ? 'Você possui <strong>1 chamado</strong> atribuído sob sua responsabilidade.'
                    : `Você possui <strong>${resumo.totalAtivos} chamados</strong> atribuídos sob sua responsabilidade.`;

                  notificationService.warning(msg, 'Chamados Atribuídos', { duration: 5000 });
                } else {
                  notificationService.info(
                    'Você não tem chamados sob sua responsabilidade.',
                    'Chamados Atribuídos',
                    { duration: 5000 }
                  );
                }
              },
              error: (err) => {
                patchState(store, { isLoading: false });
                console.warn('Não foi possível obter o resumo de chamados do responsável:', err);
              }
            })
          );
        })
      )
    ),

    processarEventoSse(rawData: string): void {
      try {
        const payload = JSON.parse(rawData) as NotificacaoChamadoResponsavelDTO;

        patchState(store, {
          totalAtivos: payload.totalAtivos,
          totalAtribuidos: payload.totalAtribuidos,
          totalEmAtendimento: payload.totalEmAtendimento,
          responsavelId: payload.responsavelId ?? store.responsavelId(),
          ultimaAtualizacao: payload.ocorridoEm,
          hasLoaded: true
        });

        // Exibe toast imediato apenas quando o backend sinalizar alerta visual
        // (ex.: atribuição/reatribuição por outro usuário; oculto em auto-atribuição ou remoção)
        if (payload.exibirAlerta) {
          notificationService.info(
            payload.mensagem,
            'Novo Chamado Atribuído',
            { duration: 6000 }
          );
        }
      } catch (err) {
        console.warn('Payload SSE inválido em chamado-responsavel-update:', err);
      }
    },

    reset(): void {
      patchState(store, initialState);
    }
  }))
);
