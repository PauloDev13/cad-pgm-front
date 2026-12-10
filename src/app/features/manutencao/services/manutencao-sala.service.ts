import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { SalaFiltroParams, SalaRequestDTO, SalaResponseDTO } from '../models/manutencao-sala.model';
import { catchError, Observable } from 'rxjs';
import { SpringPage } from '../models/manutencao-catalogo.model';
import { customHandlerError } from '../../../shared/utils/custom-handler-error';

@Injectable({
  providedIn: 'root'
})
export class ManutencaoSalaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/manutencao/salas`;

  listarPaginado(filtro: SalaFiltroParams): Observable<SpringPage<SalaResponseDTO>> {
    let params = new HttpParams()
      .set('page', filtro.page.toString())
      .set('size', filtro.size.toString())
      .set('sort', filtro.sort ?? 'numeroIdentificacao,asc');

    if (filtro.nome && filtro.nome.trim() !== '') {
      params = params.set('nome', filtro.nome.trim());
    }

    if (filtro.andar) {
      params = params.set('andar', filtro.andar);
    }

    if (filtro.ativo !== undefined && filtro.ativo !== null) {
      params = params.set('ativo', String(filtro.ativo));
    }

    return this.http
      .get<SpringPage<SalaResponseDTO>>(`${this.baseUrl}/paginadas`, { params })
      .pipe(catchError(customHandlerError));
  }

  buscarPorId(id: number): Observable<SalaResponseDTO> {
    return this.http
      .get<SalaResponseDTO>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }

  criar(payload: SalaRequestDTO): Observable<SalaResponseDTO> {
    return this.http
      .post<SalaResponseDTO>(this.baseUrl, payload)
      .pipe(catchError(customHandlerError));
  }

  atualizar(id: number, payload: SalaRequestDTO): Observable<SalaResponseDTO> {
    return this.http
      .put<SalaResponseDTO>(`${this.baseUrl}/${id}`, payload)
      .pipe(catchError(customHandlerError));
  }

  alterarStatus(id: number, ativo: boolean): Observable<void> {
    const params = new HttpParams().set('ativo', String(ativo));
    return this.http
      .patch<void>(`${this.baseUrl}/${id}/status`, {}, { params })
      .pipe(catchError(customHandlerError));
  }

  excluir(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }
}
