import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { catchError, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PageResponse } from '../../../shared/model/pagination.model';
import { customHandlerError } from '../../../shared/utils/custom-handler-error';
import {
  AberturaChamadoRequestDTO,
  AtribuicaoChamadoRequestDTO,
  AtualizarDadosAdministrativosRequestDTO,
  CancelarChamadoRequestDTO,
  ChamadoDetalheResponseDTO,
  ChamadoFilaQueryParams,
  ChamadoResumoResponseDTO,
  ConcluirChamadoRequestDTO,
  IniciarAtendimentoRequestDTO,
  RequisicaoEcidade,
  ResponsavelComboResponseDTO
} from '../models/manutencao-chamado.model';
import { ResumoChamadosResponsavelResponseDTO } from '../../notificacao/models/notification-event.model';

@Injectable({
  providedIn: 'root'
})
export class ManutencaoChamadoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/manutencao/chamados`;

  abrirChamado(payload: AberturaChamadoRequestDTO): Observable<ChamadoDetalheResponseDTO> {
    return this.http.post<ChamadoDetalheResponseDTO>(this.baseUrl, payload)
      .pipe(catchError(customHandlerError));
  }

  atualizarDadosAdministrativos(
    id: number,
    payload: AtualizarDadosAdministrativosRequestDTO
  ): Observable<ChamadoDetalheResponseDTO> {
    return this.http.patch<ChamadoDetalheResponseDTO>(
      `${this.baseUrl}/${id}/dados-administrativos`, payload
    ).pipe(catchError(customHandlerError));
  }

  // Consulta REST do resumo de chamados ativos para login, F5 e reconexão SSE
  obterResumoChamadosResponsavel(): Observable<ResumoChamadosResponsavelResponseDTO> {
    return this.http
      .get<ResumoChamadosResponsavelResponseDTO>(`${this.baseUrl}/responsavel/resumo`)
      .pipe(catchError(customHandlerError));
  }

  listarMeusChamados(page = 0, size = 10): Observable<PageResponse<ChamadoResumoResponseDTO>> {
    const params = new HttpParams().set('page', page).set('size', size);

    return this.http.get<PageResponse<ChamadoResumoResponseDTO>>(`${this.baseUrl}/meus`, { params })
      .pipe(catchError(customHandlerError));
  }

  listarFilaGeral(filtro: ChamadoFilaQueryParams): Observable<PageResponse<ChamadoResumoResponseDTO>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size);

    if (filtro.estado) params = params.set('estado', filtro.estado);

    if (filtro.categoriaId) params = params.set('categoriaId', filtro.categoriaId);

    if (filtro.tipoServicoId) params = params.set('tipoServicoId', filtro.tipoServicoId);

    if (filtro.andar) params = params.set('andar', filtro.andar);

    if (filtro.salaId) params = params.set('salaId', filtro.salaId);

    if (filtro.responsavelId) params = params.set('responsavelId', filtro.responsavelId);

    return this.http.get<PageResponse<ChamadoResumoResponseDTO>>(this.baseUrl, { params })
      .pipe(catchError(customHandlerError));
  }

  /**
   * Obtém a lista de usuários ativos elegíveis para atribuição (role 'almoxarifado').
   */
  listarResponsaveisDisponiveis(): Observable<ResponsavelComboResponseDTO[]> {
    return this.http.get<ResponsavelComboResponseDTO[]>(`${this.baseUrl}/responsaveis-disponiveis`)
      .pipe(catchError(customHandlerError));
  }

  buscarDetalhes(id: number): Observable<ChamadoDetalheResponseDTO> {
    return this.http.get<ChamadoDetalheResponseDTO>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }

  atribuirResponsavel(id: number, payload: AtribuicaoChamadoRequestDTO): Observable<ChamadoDetalheResponseDTO> {
    return this.http.post<ChamadoDetalheResponseDTO>(`${this.baseUrl}/${id}/atribuicao`, payload)
      .pipe(catchError(customHandlerError));
  }

  iniciarAtendimento(id: number, payload?: IniciarAtendimentoRequestDTO): Observable<ChamadoDetalheResponseDTO> {
    return this.http.post<ChamadoDetalheResponseDTO>(`${this.baseUrl}/${id}/iniciar`, payload ?? {})
      .pipe(catchError(customHandlerError));
  }

  concluirAtendimento(id: number, payload?: ConcluirChamadoRequestDTO): Observable<ChamadoDetalheResponseDTO> {
    return this.http.post<ChamadoDetalheResponseDTO>(`${this.baseUrl}/${id}/concluir`, payload ?? {})
      .pipe(catchError(customHandlerError));
  }

  cancelarChamado(id: number, payload: CancelarChamadoRequestDTO): Observable<ChamadoDetalheResponseDTO> {
    return this.http.post<ChamadoDetalheResponseDTO>(`${this.baseUrl}/${id}/cancelar`, payload)
      .pipe(catchError(customHandlerError));
  }

  listarRequisicoesEcidade(chamadoId: number): Observable<RequisicaoEcidade[]> {
    return this.http.get<RequisicaoEcidade[]>(`${this.baseUrl}/${chamadoId}/requisicoes-ecidade`)
      .pipe(catchError(customHandlerError));
  }

  adicionarRequisicoesEcidade(chamadoId: number, numerosRequisicao: string[]): Observable<RequisicaoEcidade[]> {
    return this.http.post<RequisicaoEcidade[]>(`${this.baseUrl}/${chamadoId}/requisicoes-ecidade`, {
      numerosRequisicao
    }).pipe(catchError(customHandlerError));
  }
}
