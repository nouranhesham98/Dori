import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { EMPTY, catchError, exhaustMap, timer } from 'rxjs';
import { QueueApi, Ticket } from '../queue-api';
import { savedTicket } from '../saved-ticket';

const REFRESH_MS = 5000;

@Component({
  selector: 'app-my-ticket',
  templateUrl: './my-ticket.html',
  styleUrl: './my-ticket.css',
})
export class MyTicket implements OnInit {
  private readonly api = inject(QueueApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input.required<string>();

  protected readonly ticket = signal<Ticket | null>(null);
  protected readonly notFound = signal(false);
  protected readonly offline = signal(false);
  protected readonly confirming = signal(false);

  protected readonly title = computed(() => {
    const ahead = this.ticket()?.ahead ?? 0;
    if (ahead === 0) return 'انت اللي عليك الدور، خليك قريب';
    return ahead <= 3 ? 'قرّبت خلاص!' : 'لسه شوية على دورك';
  });

  ngOnInit() {
    timer(0, REFRESH_MS)
      .pipe(
        exhaustMap(() =>
          this.api.getTicket(this.id()).pipe(
            catchError((error: HttpErrorResponse) => {
              this.fail(error);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ticket) => this.show(ticket));
  }

  protected leave() {
    if (!this.confirming()) {
      this.confirming.set(true);
      setTimeout(() => this.confirming.set(false), 3500);
      return;
    }
    this.confirming.set(false);
    this.api.leave(this.id()).subscribe({
      next: (ticket) => this.show(ticket),
      error: (error: HttpErrorResponse) => this.fail(error),
    });
  }

  protected newNumber() {
    savedTicket.clear();
    this.router.navigate(['/']);
  }

  private show(ticket: Ticket) {
    this.ticket.set(ticket);
    this.offline.set(false);
  }

  private fail(error: HttpErrorResponse) {
    if (error.status === 404) {
      this.ticket.set(null);
      this.notFound.set(true);
    } else if (error.status !== 409) {
      this.offline.set(true);
    }
  }
}
