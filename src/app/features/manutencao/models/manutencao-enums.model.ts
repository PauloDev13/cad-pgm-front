export const AndarCodigo = {
  TERREO: 'TERREO',
  PRIMEIRO_ANDAR: 'PRIMEIRO_ANDAR'
} as const;

export type AndarCodigo = (typeof AndarCodigo)[keyof typeof AndarCodigo];

export const ANDAR_LABELS: Record<AndarCodigo, string> = {
  [AndarCodigo.TERREO]: 'Térreo',
  [AndarCodigo.PRIMEIRO_ANDAR]: 'Primeiro andar'
};

export const EstadoChamado = {
  ABERTO: 'ABERTO',
  ATRIBUIDO: 'ATRIBUIDO',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  CONCLUIDO: 'CONCLUIDO',
  CANCELADO: 'CANCELADO'
} as const;

export type EstadoChamado = (typeof EstadoChamado)[keyof typeof EstadoChamado];

export const ESTADO_CHAMADO_LABELS: Record<EstadoChamado, string> = {
  [EstadoChamado.ABERTO]: 'Aberto',
  [EstadoChamado.ATRIBUIDO]: 'Atribuído',
  [EstadoChamado.EM_ATENDIMENTO]: 'Em Atendimento',
  [EstadoChamado.CONCLUIDO]: 'Concluído',
  [EstadoChamado.CANCELADO]: 'Cancelado'
};

export const EventoHistoricoChamado = {
  CRIACAO: 'CRIACAO',
  ATRIBUICAO: 'ATRIBUICAO',
  REATRIBUICAO: 'REATRIBUICAO',
  INICIO_ATENDIMENTO: 'INICIO_ATENDIMENTO',
  CONCLUSAO: 'CONCLUSAO',
  CANCELAMENTO: 'CANCELAMENTO'
} as const;

export type EventoHistoricoChamado = (typeof EventoHistoricoChamado)[keyof typeof EventoHistoricoChamado];

export const PrioridadeChamado = {
  BAIXA: 'BAIXA',
  MEDIA: 'MEDIA',
  ALTA: 'ALTA',
  URGENTE: 'URGENTE'
} as const;

export type PrioridadeChamado = (typeof PrioridadeChamado)[keyof typeof PrioridadeChamado];

export const PRIORIDADE_CHAMADO_LABELS: Record<PrioridadeChamado, string> = {
  [PrioridadeChamado.BAIXA]: 'Baixa',
  [PrioridadeChamado.MEDIA]: 'Média',
  [PrioridadeChamado.ALTA]: 'Alta',
  [PrioridadeChamado.URGENTE]: 'Urgente'
};

export const TipoExecutorChamado = {
  EQUIPE_PROPRIA: 'EQUIPE_PROPRIA',
  EQUIPE_CONTRATADA: 'EQUIPE_CONTRATADA',
  OUTROS: 'OUTROS'
} as const;

export type TipoExecutorChamado = (typeof TipoExecutorChamado)[keyof typeof TipoExecutorChamado];

export const TIPO_EXECUTOR_CHAMADO_LABELS: Record<TipoExecutorChamado, string> = {
  [TipoExecutorChamado.EQUIPE_PROPRIA]: 'Equipe própria',
  [TipoExecutorChamado.EQUIPE_CONTRATADA]: 'Equipe contratada',
  [TipoExecutorChamado.OUTROS]: 'Outros'
};
