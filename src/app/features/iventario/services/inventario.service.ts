import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { InventarioFiltroParams, InventarioRequest, InventarioResponse } from '../models/inventario.model';
import { catchError, Observable } from 'rxjs';
import { PageResponse } from '../../../shared/model/pagination.model';
import { buildCleanHttpParams } from '../utils/http-params.util';
import { customHandlerError } from '../../../shared/utils/custom-handler-error';
import { EstadoConservacaoOption } from '../models/inventario-enums.model';

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/inventario/itens`;

  listarPaginado(filtro: InventarioFiltroParams): Observable<PageResponse<InventarioResponse>> {
    const params = buildCleanHttpParams({
      termo: filtro.termo,
      tipoMovelId: filtro.tipoMovelId,
      andar: filtro.andar,
      salaId: filtro.salaId,
      estado: filtro.estado,
      ativo: filtro.ativo,
      page: filtro.page ?? 0,
      size: filtro.size ?? 10,
      sort: filtro.sort ?? 'numeroTombo,asc'
    });

    return this.http
      .get<PageResponse<InventarioResponse>>(this.baseUrl, { params })
      .pipe(catchError(customHandlerError));
  }

  buscarPorId(id: number): Observable<InventarioResponse> {
    return this.http
      .get<InventarioResponse>(`${this.baseUrl}/${id}`)
      .pipe(catchError(customHandlerError));
  }

  buscarPorTombo(numeroTombo: string): Observable<InventarioResponse> {
    const encoded = encodeURIComponent(numeroTombo.trim());
    return this.http
      .get<InventarioResponse>(`${this.baseUrl}/por-tombo/${encoded}`)
      .pipe(catchError(customHandlerError));
  }

  listarEstadosConservacao(): Observable<EstadoConservacaoOption[]> {
    return this.http
      .get<EstadoConservacaoOption[]>(`${this.baseUrl}/estados-conservacao`)
      .pipe(catchError(customHandlerError));
  }

  criar(payload: InventarioRequest): Observable<InventarioResponse> {
    return this.http
      .post<InventarioResponse>(this.baseUrl, payload)
      .pipe(catchError(customHandlerError));
  }

  atualizar(id: number, payload: InventarioRequest): Observable<InventarioResponse> {
    return this.http
      .put<InventarioResponse>(`${this.baseUrl}/${id}`, payload)
      .pipe(catchError(customHandlerError));
  }

  alterarStatus(id: number, ativo: boolean): Observable<void> {
    const params = new HttpParams().set('ativo', String(ativo));
    return this.http
      .patch<void>(`${this.baseUrl}/${id}/status`, {}, { params })
      .pipe(catchError(customHandlerError));
  }

  uploadFoto(id: number, file: File): Observable<void> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http
      .post<void>(`${this.baseUrl}/${id}/foto`, formData)
      .pipe(catchError(customHandlerError));
  }

  obterFotoBlob(id: number): Observable<Blob> {
    return this.http
      .get(`${this.baseUrl}/${id}/foto`, { responseType: 'blob' })
      .pipe(catchError(customHandlerError));
  }

  removerFoto(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${id}/foto`)
      .pipe(catchError(customHandlerError));
  }
}
