import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Ticket } from './queue-api';
import { savedTicket } from './saved-ticket';

const ticket: Ticket = {
  id: 't1', number: 'A3', serviceName: 'كشف', customerName: null, status: 'waiting', counter: null,
  ahead: 2, aheadNumbers: ['A1', 'A2'], waitMinutes: 30, currentNumber: null,
};

describe('customer screens', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    savedTicket.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes, withComponentInputBinding())],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('takes a number and opens its page', async () => {
    const harness = await RouterTestingHarness.create('/');
    http.expectOne('/api/now').flush(null);
    http.expectOne('/api/services').flush([{ letter: 'A', name: 'كشف', minutes: 15 }]);
    await harness.fixture.whenStable();

    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.service')!.click();
    http.expectOne({ method: 'POST', url: '/api/tickets' }).flush(ticket);
    await vi.waitFor(() => http.expectOne('/api/tickets/t1').flush(ticket));
    await harness.fixture.whenStable();

    expect(savedTicket.get()).toBe('t1');
    expect(harness.routeNativeElement!.querySelector('.number')!.textContent).toBe('A3');
  });

  it('returns to the saved ticket and handles an old one', async () => {
    savedTicket.set('old');
    const harness = await RouterTestingHarness.create('/');
    await vi.waitFor(() =>
      http.expectOne('/api/tickets/old').flush(null, { status: 404, statusText: 'Not Found' }),
    );
    await harness.fixture.whenStable();

    expect(harness.routeNativeElement!.textContent).toContain('مفيش رقم كده النهارده');
  });
});
