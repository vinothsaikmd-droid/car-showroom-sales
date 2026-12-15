
import { Routes } from '@angular/router';

import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CarInventoryComponent } from './pages/car-inventory/car-inventory.component';
import { CustomerManagementComponent } from './pages/customer-management/customer-management.component';
import { SalesComponent } from './pages/sales/sales.component';

import { authGuard } from './services/auth.guard';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard]
  },

  {
    path: 'cars',
    component: CarInventoryComponent,
    canActivate: [authGuard]
  },

  {
    path: 'customers',
    component: CustomerManagementComponent,
    canActivate: [authGuard]
  },

  {
    path: 'sales',
    component: SalesComponent,
    canActivate: [authGuard]
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
