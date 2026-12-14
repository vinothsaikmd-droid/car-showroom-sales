
import { Routes } from '@angular/router';

import { CarInventoryComponent } from './pages/car-inventory/car-inventory.component';
import { LoginComponent } from './pages/login/login.component';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'cars',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: 'cars',
    component: CarInventoryComponent,
    canActivate: [authGuard]
  },

  {
    path: '**',
    redirectTo: 'cars'
  }

];
