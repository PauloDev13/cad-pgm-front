export interface DescricaoCaracteristicaRequest {
  tipoMovelId: number;
  descricao: string;
  ativo?: boolean | null;
}

export interface DescricaoCaracteristicaResponse {
  id: number;
  tipoMovelId: number;
  tipoMovelNome: string;
  descricao: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

/** Modelo para Signal Forms */
export interface CaracteristicaFormModel {
  tipoMovelId: number | null;
  descricao: string;
  ativo: boolean;
}

export interface CaracteristicaFiltroParams {
  tipoMovelId?: number;
  page: number;
  size: number;
  sort?: string;
}
