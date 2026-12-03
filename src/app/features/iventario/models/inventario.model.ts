import { AndarCodigo } from '../../manutencao/models/manutencao-enums.model';
import { EstadoConservacao } from './inventario-enums.model';

export interface StandardError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

export interface InventarioRequest {
  numeroTombo: string;
  tipoMovelId: number;
  descricaoCaracteristicaId: number;
  andar: AndarCodigo;
  salaId: number;
  estadoConservacao: EstadoConservacao;
  observacao?: string | null;
}

export interface InventarioResponse {
  id: number;
  numeroTombo: string;
  tipoMovelId: number;
  tipoMovelNome: string;
  descricaoCaracteristicaId: number;
  descricaoCaracteristica: string;
  andar: AndarCodigo;
  andarRotulo: string;
  salaId: number;
  salaNumeroIdentificacao: string;
  estadoConservacao: EstadoConservacao;
  estadoConservacaoRotulo: string;
  observacao: string | null;
  fotoPath: string | null;
  possuiFoto: boolean;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

/** Modelo controlado para Signal Forms */
export interface InventarioFormModel {
  numeroTombo: string;
  tipoMovelId: number | null;
  descricaoCaracteristicaId: number | null;
  andar: AndarCodigo | null;
  salaId: number | null;
  estadoConservacao: EstadoConservacao | null;
  observacao: string;
}

export interface InventarioFiltroParams {
  termo?: string;
  tipoMovelId?: number;
  andar?: AndarCodigo;
  salaId?: number;
  estado?: EstadoConservacao;
  ativo?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}
