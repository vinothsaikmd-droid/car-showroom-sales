
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';

export const authGuard: CanActivateFn = () => {

  const http = inject(HttpClient);
  const router = inject(Router);

  const token = localStorage.getItem('access_token');

  if (!token) {
    return router.createUrlTree(['/login']);
  }

  return http.get<any>(
    'http://127.0.0.1:5000/api/verify-token'
  ).pipe(
    map(() => true),
    catchError(() => {
      localStorage.removeItem('access_token');
      localStorage.removeItem('username');
      localStorage.removeItem('role');

      return of(router.createUrlTree(['/login']));
    })
  );
};
