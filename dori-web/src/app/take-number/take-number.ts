import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NowServing, QueueApi, Service } from '../queue-api';
import { savedTicket } from '../saved-ticket';

type Status = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-take-number',
  templateUrl: './take-number.html',
  styleUrl: './take-number.css',
})
export class TakeNumber {
  private readonly api = inject(QueueApi);
  private readonly router = inject(Router);

  protected readonly services = signal<Service[]>([]);
  protected readonly now = signal<NowServing | null>(null);
  protected readonly status = signal<Status>('loading');
  protected readonly taking = signal(false);
  protected readonly failed = signal(false);
  protected readonly colors = ['var(--yellow)', 'var(--lavender)', 'var(--mint)'];

  constructor() {
    this.load();
  }

  protected load() {
    this.status.set('loading');
    this.api.getServices().subscribe({
      next: (services) => {
        this.services.set(services);
        this.status.set('ready');
      },
      error: () => this.status.set('error'),
    });
    this.api.getNow().subscribe({
      next: (now) => this.now.set(now),
      error: () => this.now.set(null),
    });
  }

  protected take(service: Service, name: string) {
    this.taking.set(true);
    this.failed.set(false);
    this.api.takeTicket(service.letter, name).subscribe({
      next: (ticket) => {
        savedTicket.set(ticket.id);
        this.router.navigate(['/ticket', ticket.id]);
      },
      error: () => {
        this.taking.set(false);
        this.failed.set(true);
      },
    });
  }
}
