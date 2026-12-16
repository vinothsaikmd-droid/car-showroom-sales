
import { Routes } from '@angular/router';

import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CarInventoryComponent } from './pages/car-inventory/car-inventory.component';
import { CustomerManagementComponent } from './pages/customer-management/customer-management.component';
import { SalesComponent } from './pages/sales/sales.component';
import { ServiceBookingComponent } from './pages/service-booking/service-booking.component';

import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { HomeComponent } from './pages/home/home.component';

import { authGuard } from './services/auth.guard';

export const routes: Routes = [

  // LOGIN PAGE - WITHOUT SIDEBAR
  {
    path: 'login',
    component: LoginComponent
  },

  // MAIN APPLICATION - WITH PERMANENT SIDEBAR
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [

      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
      },

      {
        path: 'home',
        component: HomeComponent
      },

      {
        path: 'dashboard',
        component: DashboardComponent
      },

      {
        path: 'cars',
        component: CarInventoryComponent
      },

      {
        path: 'customers',
        component: CustomerManagementComponent
      },

      {
        path: 'sales',
        component: SalesComponent
      },

      {
        path: 'service-booking',
        component: ServiceBookingComponent
      }

    ]
  },

  // UNKNOWN PAGE
  {
    path: '**',
    redirectTo: 'login'
  }

];
