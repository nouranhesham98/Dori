import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { MyTicket } from './my-ticket/my-ticket';
import { savedTicket } from './saved-ticket';
import { TakeNumber } from './take-number/take-number';
import { Staff } from './staff/staff';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: TakeNumber,
    canActivate: [
      () => {
        const id = savedTicket.get();
        return id ? inject(Router).createUrlTree(['/ticket', id]) : true;
      },
    ],
  },
  { path: 'ticket/:id', component: MyTicket },
    { path: 'staff', component: Staff },
  { path: '**', redirectTo: '' },
];
