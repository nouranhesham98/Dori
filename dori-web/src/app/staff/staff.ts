import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, exhaustMap, timer } from 'rxjs';
import { QueueApi, StaffView } from '../queue-api';

const KEY = 'dori.counter';

@Component({
  selector: 'app-staff',
  templateUrl: './staff.html',
  styleUrl: './staff.css',
})
export class Staff {
  private readonly api = inject(QueueApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly counter = signal(Number(localStorage.getItem(KEY)) || 1);
  protected readonly view = signal<StaffView | null>(null);
  protected readonly busy = signal(false);
  protected readonly failed = signal(false);
  protected readonly colors = ['var(--peach)', 'var(--lavender)', 'var(--mint)'];

  constructor() {
    timer(0, 5000)
      .pipe(
        exhaustMap(() => {
          const counter = this.counter();
          return this.api.getStaff(counter).pipe(
            catchError(() => {
              this.failed.set(true);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((view) => this.show(view));
  }

  protected choose(counter: number) {
    localStorage.setItem(KEY, String(counter));
    this.counter.set(counter);
    this.view.set(null);
    this.api
      .getStaff(counter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (view) => this.show(view), error: () => this.failed.set(true) });
  }

  protected act(action: string) {
    this.busy.set(true);
    this.api.staffAction(this.counter(), action).subscribe({
      next: (view) => {
        this.busy.set(false);
        this.show(view);
      },
      error: () => {
        this.busy.set(false);
        this.failed.set(true);
      },
    });
  }

  private show(view: StaffView) {
    this.failed.set(false);
    this.view.set(view);
  }
}