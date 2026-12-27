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
export interface StaffTicket {
  id: string;
  number: string;
  serviceName: string;
  customerName: string | null;
}

export interface StaffView {
  current: StaffTicket | null;
  waiting: StaffTicket[];
  skipped: StaffTicket[];
  done: number;
  averageMinutes: number | null;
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
  getStaff(counter: number) {
    return this.http.get<StaffView>(`/api/staff/${counter}`);
  }

  staffAction(counter: number, action: string) {
    return this.http.post<StaffView>(`/api/staff/${counter}/${action}`, {});
  }
}
