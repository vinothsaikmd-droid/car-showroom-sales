
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  totalCars = 0;
  totalCustomers = 0;
  totalSales = 0;
  totalRevenue = 0;

  loading = false;
  errorMessage = '';

  private apiUrl = 'http://127.0.0.1:5000/api';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<any>(`${this.apiUrl}/dashboard`).subscribe({
      next: (response) => {
        this.totalCars = response.total_cars ?? 0;
        this.totalCustomers = response.total_customers ?? 0;
        this.totalSales = response.total_sales ?? 0;
        this.totalRevenue = response.total_revenue ?? 0;
        this.loading = false;
      },
      error: (error) => {
        console.error('Dashboard API error:', error);
        this.errorMessage = 'Unable to load dashboard data.';
        this.loading = false;
      }
    });
  }
}
