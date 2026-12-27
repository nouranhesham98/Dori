import { Component, inject, signal } from '@angular/core';
import { QueueApi, Service } from './queue-api';

type Status = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly api = inject(QueueApi);

  protected readonly services = signal<Service[]>([]);
  protected readonly status = signal<Status>('loading');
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
  }
}