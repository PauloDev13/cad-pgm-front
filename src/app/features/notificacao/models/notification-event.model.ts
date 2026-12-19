// Contratos tipados para eventos SSE e resumo de chamados do responsável
export interface SseEventMessage {
  event: string;
  data: string;
}

export type TipoNotificacaoResponsavel =
  | 'ATRIBUICAO'
  | 'REATRIBUICAO'
  | 'ATUALIZACAO_CARGA_REMOCAO'
  | 'ATUALIZACAO_CARGA_CONCLUSAO'
  | 'ATUALIZACAO_CARGA_CANCELAMENTO';

export interface NotificacaoChamadoResponsavelDTO {
  tipo: TipoNotificacaoResponsavel;
  exibirAlerta: boolean;
  autoAtribuicao: boolean;
  chamadoId: number;
  protocolo: string;
  responsavelId: number;
  responsavelUserName: string;
  atorUserName: string;
  atorNome: string;
  totalAtivos: number;
  totalAtribuidos: number;
  totalEmAtendimento: number;
  mensagem: string;
  ocorridoEm: string;
}

export interface ResumoChamadosResponsavelResponseDTO {
  totalAtivos: number;
  totalAtribuidos: number;
  totalEmAtendimento: number;
  responsavelId?: number;
}
