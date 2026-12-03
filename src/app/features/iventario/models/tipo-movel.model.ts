export interface TipoMovelRequest {
  nome: string;
  descricao?: string | null;
  ativo?: boolean | null;
}

export interface TipoMovelResponse {
  id: number;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

/** Modelo não-anulável para Signal Forms (elimina undefined / MaybeFieldTree) */
export interface TipoMovelFormModel {
  nome: string;
  descricao: string;
  ativo: boolean;
}

export interface TipoMovelFiltroParams {
  termo?: string;
  page: number;
  size: number;
  sort?: string;
}
