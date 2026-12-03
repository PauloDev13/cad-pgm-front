import { ANDAR_LABELS, AndarCodigo } from '../../manutencao/models/manutencao-enums.model';
import { AndarResponseDTO, SalaResponseDTO } from '../../manutencao/models/manutencao-catalogo.model';

export { AndarCodigo, ANDAR_LABELS };
export type AndarOption = AndarResponseDTO;
export type SalaOption = SalaResponseDTO;

export type EstadoConservacao = 'BOM' | 'REGULAR' | 'PRECISA_REPARO' | 'INSERVIVEL';

export interface EstadoConservacaoOption {
  codigo: EstadoConservacao;
  rotulo: string;
}

export const ESTADO_CONSERVACAO_BADGE_CLASSES: Record<EstadoConservacao, string> = {
  BOM: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
  REGULAR: 'bg-blue-100 text-blue-800 border border-blue-300',
  PRECISA_REPARO: 'bg-amber-100 text-amber-800 border border-amber-300',
  INSERVIVEL: 'bg-rose-100 text-rose-800 border border-rose-300'
};
