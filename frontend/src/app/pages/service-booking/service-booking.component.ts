
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

interface Customer {
  id: number;
  name: string;
  phone?: string;
}

interface ServiceBooking {
  id: number;
  customer_id: number;
  customer_name: string;
  customer_phone?: string;
  vehicle_registration: string;
  vehicle_brand: string;
  vehicle_model: string;
  service_date: string;
  service_type: string;
  customer_complaint?: string;
  status: string;
}

@Component({
  selector: 'app-service-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './service-booking.component.html',
  styleUrls: ['./service-booking.component.css']
})
export class ServiceBookingComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api';

  customers: Customer[] = [];
  bookings: ServiceBooking[] = [];

  loading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  formData = {
    customer_id: 0,
    vehicle_registration: '',
    vehicle_brand: '',
    vehicle_model: '',
    service_date: '',
    service_type: 'General Service',
    customer_complaint: ''
  };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCustomers();
    this.loadBookings();
  }

  // DASHBOARD COUNTS

  get totalBookings(): number {
    return this.bookings.length;
  }

  get bookedCount(): number {
    return this.bookings.filter(
      booking => booking.status === 'Booked'
    ).length;
  }

  get inProgressCount(): number {
    return this.bookings.filter(
      booking => booking.status === 'In Progress'
    ).length;
  }

  get completedCount(): number {
    return this.bookings.filter(
      booking => booking.status === 'Completed'
    ).length;
  }

  // AUTHORIZATION HEADER

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');

    return new HttpHeaders({
      Authorization: `Bearer ${token || ''}`,
      'Content-Type': 'application/json'
    });
  }

  // LOAD CUSTOMERS

  loadCustomers(): void {
    this.http.get<Customer[]>(
      `${this.apiUrl}/customers`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (response) => {
        this.customers = response || [];
      },
      error: (error) => {
        console.error('Customer loading error:', error);
        this.errorMessage = 'Unable to load customers.';
      }
    });
  }

  // LOAD SERVICE BOOKINGS

  loadBookings(): void {
    this.loading = true;

    this.http.get<ServiceBooking[]>(
      `${this.apiUrl}/service/bookings`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (response) => {
        this.bookings = response || [];
        this.loading = false;
      },
      error: (error) => {
        console.error('Booking loading error:', error);
        this.errorMessage = 'Unable to load service bookings.';
        this.loading = false;
      }
    });
  }

  // CREATE SERVICE BOOKING

  createBooking(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.formData.customer_id ||
      !this.formData.vehicle_registration.trim() ||
      !this.formData.vehicle_brand.trim() ||
      !this.formData.vehicle_model.trim() ||
      !this.formData.service_date ||
      !this.formData.service_type
    ) {
      this.errorMessage = 'Please fill all required fields.';
      return;
    }

    this.saving = true;

    this.http.post(
      `${this.apiUrl}/service/bookings`,
      this.formData,
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.successMessage = 'Service booking created successfully.';

        this.formData = {
          customer_id: 0,
          vehicle_registration: '',
          vehicle_brand: '',
          vehicle_model: '',
          service_date: '',
          service_type: 'General Service',
          customer_complaint: ''
        };

        this.saving = false;
        this.loadBookings();
      },
      error: (error) => {
        console.error('Booking creation error:', error);

        this.errorMessage =
          error.error?.message ||
          error.error?.error ||
          'Unable to create service booking.';

        this.saving = false;
      }
    });
  }

  // UPDATE BOOKING STATUS

  updateStatus(bookingId: number, newStatus: string): void {
    this.errorMessage = '';
    this.successMessage = '';

    this.http.put(
      `${this.apiUrl}/service/bookings/${bookingId}`,
      { status: newStatus },
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.successMessage = 'Booking status updated successfully.';
        this.loadBookings();
      },
      error: (error) => {
        console.error('Status update error:', error);

        this.errorMessage =
          error.error?.message ||
          error.error?.error ||
          'Unable to update booking status.';
      }
    });
  }
}
