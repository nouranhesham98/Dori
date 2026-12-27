import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface Service {
  letter: string;
  name: string;
  minutes: number;
}

export interface NowServing {
  number: string;
  counter: number;
}

export interface Ticket {
  id: string;
  number: string;
  serviceName: string;
  customerName: string | null;
  status: 'waiting' | 'serving' | 'done' | 'skipped' | 'left';
  counter: number | null;
  ahead: number;
  aheadNumbers: string[];
  waitMinutes: number;
  currentNumber: string | null;
}

@Injectable({ providedIn: 'root' })
export class QueueApi {
  private readonly http = inject(HttpClient);

  getServices() {
    return this.http.get<Service[]>('/api/services');
  }

  getNow() {
    return this.http.get<NowServing | null>('/api/now');
  }

  takeTicket(serviceLetter: string, customerName: string) {
    return this.http.post<Ticket>('/api/tickets', { serviceLetter, customerName });
  }

  getTicket(id: string) {
    return this.http.get<Ticket>(`/api/tickets/${id}`);
  }

  leave(id: string) {
    return this.http.post<Ticket>(`/api/tickets/${id}/leave`, {});
  }
}
