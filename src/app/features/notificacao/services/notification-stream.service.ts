// [NOVO ARQUIVO SUGERIDO] - Serviço centralizado de conexão SSE (/api/notifications/stream) desacoplado de features
import { DestroyRef, inject, Injectable, NgZone } from '@angular/core';
import { Subject } from 'rxjs';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { environment } from '../../../../environments/environment';
import { SseEventMessage } from '../models/notification-event.model';

@Injectable({ providedIn: 'root' })
export class NotificationStreamService {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private readonly sseUrl = `${environment.apiUrl}/api/notifications/stream`;
  private readonly eventsSubject = new Subject<SseEventMessage>();
  private readonly reconnectedSubject = new Subject<void>();

  /** Stream único de eventos SSE executando dentro da NgZone */
  readonly events$ = this.eventsSubject.asObservable();

  /** Emitido apenas quando a conexão cai e é restabelecida (útil para ressincronizar contadores) */
  readonly reconnected$ = this.reconnectedSubject.asObservable();

  private controller: AbortController | null = null;
  private activeToken: string | null = null;
  private hasConnectedOnce = false;
  private hadError = false;

  constructor() {
    this.destroyRef.onDestroy(() => this.disconnect());
  }

  connect(token: string | null): void {
    if (!token) {
      this.disconnect();
      return;
    }

    // Evita abrir conexões duplicadas para o mesmo token vigente
    if (this.controller && this.activeToken === token) {
      return;
    }

    this.disconnect();

    const ctrl = new AbortController();
    this.controller = ctrl;
    this.activeToken = token;
    this.hasConnectedOnce = false;
    this.hadError = false;

    void fetchEventSource(this.sseUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream'
      },
      signal: ctrl.signal,
      openWhenHidden: true,

      onopen: async (response) => {
        if (!response.ok) {
          throw new Error(`Falha ao abrir SSE (HTTP ${response.status})`);
        }
        if (this.hasConnectedOnce && this.hadError) {
          this.hadError = false;
          this.zone.run(() => this.reconnectedSubject.next());
        }
        this.hasConnectedOnce = true;
      },

      onmessage: (event) => {
        if (!event.event) return;
        this.zone.run(() => {
          this.eventsSubject.next({ event: event.event, data: event.data });
        });
      },

      onerror: (err) => {
        this.hadError = true;
        console.warn('Conexão SSE oscilou. Tentando reconectar em 5s...', err);
        return 5000;
      }
    });
  }

  disconnect(): void {
    if (this.controller) {
      this.controller.abort();
      this.controller = null;
    }
    this.activeToken = null;
    this.hasConnectedOnce = false;
    this.hadError = false;
  }
}
