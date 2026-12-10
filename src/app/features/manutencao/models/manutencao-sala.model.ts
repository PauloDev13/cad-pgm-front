import { SalaResponseDTO } from './manutencao-catalogo.model';
import { AndarCodigo } from './manutencao-enums.model';

export type { SalaResponseDTO };

export interface SalaRequestDTO {
  numeroIdentificacao: string;
  andar: AndarCodigo;
  descricao?: string | null;
  ativo: boolean;
}

export interface SalaFormModel {
  numeroIdentificacao: string;
  andar: AndarCodigo | null;
  descricao: string;
  ativo: boolean;
}

export type SalaSortField = 'numeroIdentificacao' | 'andar' | 'id' | 'ativo';
export type SortDirection = 'asc' | 'desc';

export interface SalaFiltroParams {
  nome?: string;
  andar?: AndarCodigo;
  ativo?: boolean;
  page: number;
  size: number;
  sort?: string;
}
