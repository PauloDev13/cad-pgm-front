import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { TipoMovelFiltroParams, TipoMovelRequest, TipoMovelResponse } from '../models/tipo-movel.model';
import { catchError, Observable } from 'rxjs';
import { PageResponse } from '../../../shared/model/pagination.model';
import { buildCleanHttpParams } from '../utils/http-params.util';
import { customHandlerError } from '../../../shared/utils/custom-handler-error';

@Injectable({ providedIn: 'root' })
export class TipoMovelService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/inventario/tipos-movel`;

  listarPaginado(filtro: TipoMovelFiltroParams): Observable<PageResponse<TipoMovelResponse>> {
    const params = buildCleanHttpParams({
      termo: filtro.termo,
      page: filtro.page,
      size: filtro.size,
      sort: filtro.sort ?? 'nome,asc'
    });

    return this.http
      .get<PageResponse<TipoMovelResponse>>(this.baseUrl, { params })
      .pipe(catchError(customHandlerError));
  }

  listarAtivos(): Observable<TipoMovelResponse[]> {
    return this.http
      .get<TipoMovelResponse[]>(`${this.baseUrl}/ativos`)
      .pipe(catchError(customHandlerError));
  }

  buscarPorId(id: number): Observable<TipoMovelResponse> {
    return this.http
      .get<TipoMovelResponse>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }

  criar(payload: TipoMovelRequest): Observable<TipoMovelResponse> {
    return this.http
      .post<TipoMovelResponse>(this.baseUrl, payload)
      .pipe(catchError(customHandlerError));
  }

  atualizar(id: number, payload: TipoMovelRequest): Observable<TipoMovelResponse> {
    return this.http
      .put<TipoMovelResponse>(`${this.baseUrl}/${id}`, payload)
      .pipe(catchError(customHandlerError));
  }

  alterarStatus(id: number, ativo: boolean): Observable<void> {
    const params = new HttpParams().set('ativo', String(ativo));
    return this.http
      .patch<void>(`${this.baseUrl}/${id}/status`, {}, { params })
      .pipe(catchError(customHandlerError));
  }
}
