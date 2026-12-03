import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  CaracteristicaFiltroParams,
  DescricaoCaracteristicaRequest,
  DescricaoCaracteristicaResponse
} from '../models/caracteristica.model';
import { catchError, Observable } from 'rxjs';
import { PageResponse } from '../../../shared/model/pagination.model';
import { buildCleanHttpParams } from '../utils/http-params.util';
import { customHandlerError } from '../../../shared/utils/custom-handler-error';

@Injectable({ providedIn: 'root' })
export class CaracteristicaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/inventario/caracteristicas`;

  listarPaginado(
    filtro: CaracteristicaFiltroParams
  ): Observable<PageResponse<DescricaoCaracteristicaResponse>> {
    const params = buildCleanHttpParams({
      tipoMovelId: filtro.tipoMovelId,
      page: filtro.page,
      size: filtro.size,
      sort: filtro.sort ?? 'descricao,asc'
    });

    return this.http
      .get<PageResponse<DescricaoCaracteristicaResponse>>(this.baseUrl, { params })
      .pipe(catchError(customHandlerError));
  }

  listarAtivasPorTipo(tipoMovelId: number): Observable<DescricaoCaracteristicaResponse[]> {
    return this.http
      .get<DescricaoCaracteristicaResponse[]>(`${this.baseUrl}/por-tipo/${tipoMovelId}/ativas`)
      .pipe(catchError(customHandlerError));
  }

  buscarPorId(id: number): Observable<DescricaoCaracteristicaResponse> {
    return this.http
      .get<DescricaoCaracteristicaResponse>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }

  criar(payload: DescricaoCaracteristicaRequest): Observable<DescricaoCaracteristicaResponse> {
    return this.http
      .post<DescricaoCaracteristicaResponse>(this.baseUrl, payload)
      .pipe(catchError(customHandlerError));
  }

  atualizar(id: number, payload: DescricaoCaracteristicaRequest): Observable<DescricaoCaracteristicaResponse> {
    return this.http
      .put<DescricaoCaracteristicaResponse>(`${this.baseUrl}/${id}`, payload)
      .pipe(catchError(customHandlerError));
  }

  alterarStatus(id: number, ativo: boolean): Observable<void> {
    const params = new HttpParams().set('ativo', String(ativo));
    return this.http
      .patch<void>(`${this.baseUrl}/${id}/status`, {}, { params })
      .pipe(catchError(customHandlerError));
  }
}
