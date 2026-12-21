
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface ServiceBooking {
  id: number;
  customer_id: number;
  customer_name?: string;
  vehicle_registration: string;
  vehicle_brand: string;
  vehicle_model: string;
  service_date: string;
  service_type: string;
  customer_complaint: string;
  status: string;
}

interface JobCard {
  id: number;
  job_card_number: string;
  booking_id: number;
  customer_name: string;
  vehicle_registration: string;
  vehicle_brand: string;
  vehicle_model: string;
  inspection_notes: string;
  work_performed: string;
  assigned_mechanic: string;
  status: string;
  created_at?: string;
}

@Component({
  selector: 'app-job-cards',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './job-cards.component.html',
  styleUrl: './job-cards.component.css'
})
export class JobCardsComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api/service';

  bookings: ServiceBooking[] = [];
  jobCards: JobCard[] = [];

  loading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  selectedJob: JobCard | null = null;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadBookings();
    this.loadJobCards();
  }

  loadBookings(): void {
    this.http.get<ServiceBooking[]>(
      `${this.apiUrl}/bookings`
    ).subscribe({
      next: (data) => {
        this.bookings = Array.isArray(data) ? data : [];
      },
      error: (error) => {
        console.error('Booking loading error:', error);
        this.errorMessage =
          'Unable to load service bookings. Check the booking API.';
      }
    });
  }

  loadJobCards(): void {
    this.loading = true;

    this.http.get<JobCard[]>(
      `${this.apiUrl}/job-cards`
    ).subscribe({
      next: (data) => {
        this.jobCards = Array.isArray(data) ? data : [];
        this.loading = false;
      },
      error: (error) => {
        console.error('Job Card loading error:', error);
        this.errorMessage = 'Unable to load Job Cards.';
        this.loading = false;
      }
    });
  }

  get totalPending(): number {
    return this.jobCards.filter(
      job => job.status === 'Pending'
    ).length;
  }

  get totalInProgress(): number {
    return this.jobCards.filter(
      job => job.status === 'In Progress'
    ).length;
  }

  get totalCompleted(): number {
    return this.jobCards.filter(
      job => job.status === 'Completed'
    ).length;
  }

  hasJobCard(bookingId: number): boolean {
    return this.jobCards.some(
      job => Number(job.booking_id) === Number(bookingId)
    );
  }

  createJobCard(bookingId: number): void {

    if (!bookingId) {
      this.errorMessage = 'Invalid Service Booking.';
      return;
    }

    if (this.hasJobCard(bookingId)) {
      this.errorMessage =
        'A Job Card already exists for this booking.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.post<any>(
      `${this.apiUrl}/job-cards`,
      { booking_id: bookingId }
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response.message || 'Job Card created successfully.';

        this.saving = false;
        this.loadJobCards();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to create Job Card.';

        this.saving = false;
      }
    });
  }

  editJobCard(job: JobCard): void {
    this.selectedJob = { ...job };
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelEdit(): void {
    this.selectedJob = null;
  }

  updateJobCard(): void {

    if (!this.selectedJob) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const jobId = this.selectedJob.id;

    const payload = {
      inspection_notes: this.selectedJob.inspection_notes,
      work_performed: this.selectedJob.work_performed,
      assigned_mechanic: this.selectedJob.assigned_mechanic,
      status: this.selectedJob.status
    };

    this.http.put<any>(
      `${this.apiUrl}/job-cards/${jobId}`,
      payload
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response.message || 'Job Card updated successfully.';

        this.selectedJob = null;
        this.saving = false;
        this.loadJobCards();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to update Job Card.';

        this.saving = false;
      }
    });
  }

  refreshData(): void {
    this.errorMessage = '';
    this.successMessage = '';

    this.loadBookings();
    this.loadJobCards();
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'Completed':
        return 'status-completed';

      case 'In Progress':
        return 'status-progress';

      default:
        return 'status-pending';
    }
  }

  formatDate(date: string | undefined): string {
    if (!date) {
      return '-';
    }

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return '-';
    }

    return parsedDate.toLocaleDateString('en-IN');
  }
}
