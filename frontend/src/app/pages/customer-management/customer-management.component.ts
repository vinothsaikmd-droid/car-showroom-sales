
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
}

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-management.component.html',
  styleUrl: './customer-management.component.css'
})
export class CustomerManagementComponent implements OnInit {

  apiUrl = 'http://127.0.0.1:5000/api/customers';

  customers: Customer[] = [];
  filteredCustomers: Customer[] = [];

  searchText = '';

  showForm = false;
  isEditing = false;
  loading = false;

  message = '';
  errorMessage = '';

  customerForm: Customer = this.emptyCustomer();

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  emptyCustomer(): Customer {
    return {
      id: 0,
      name: '',
      phone: '',
      email: '',
      address: ''
    };
  }

  loadCustomers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Customer[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.customers = data;
        this.filterCustomers();
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to load customers. Check server and login.';
        this.loading = false;
      }
    });
  }

  filterCustomers(): void {
    const search = this.searchText.toLowerCase().trim();

    this.filteredCustomers = this.customers.filter(customer =>
      customer.name.toLowerCase().includes(search) ||
      customer.phone.toLowerCase().includes(search) ||
      (customer.email || '').toLowerCase().includes(search) ||
      (customer.address || '').toLowerCase().includes(search)
    );
  }

  openAddForm(): void {
    this.customerForm = this.emptyCustomer();
    this.isEditing = false;
    this.showForm = true;
    this.message = '';
    this.errorMessage = '';
  }

  editCustomer(customer: Customer): void {
    this.customerForm = { ...customer };
    this.isEditing = true;
    this.showForm = true;
    this.message = '';
    this.errorMessage = '';
  }

  saveCustomer(): void {
    if (!this.customerForm.name.trim() || !this.customerForm.phone.trim()) {
      this.errorMessage = 'Customer name and phone number are required.';
      return;
    }

    this.message = '';
    this.errorMessage = '';

    const payload = {
      name: this.customerForm.name.trim(),
      phone: this.customerForm.phone.trim(),
      email: this.customerForm.email.trim(),
      address: this.customerForm.address.trim()
    };

    if (this.isEditing) {
      this.http.put(
        `${this.apiUrl}/${this.customerForm.id}`,
        payload
      ).subscribe({
        next: () => {
          this.message = 'Customer updated successfully.';
          this.showForm = false;
          this.loadCustomers();
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Unable to update customer.';
        }
      });
    } else {
      this.http.post(this.apiUrl, payload).subscribe({
        next: () => {
          this.message = 'Customer added successfully.';
          this.showForm = false;
          this.loadCustomers();
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Unable to add customer.';
        }
      });
    }
  }

  deleteCustomer(customer: Customer): void {
    const confirmed = confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) {
      return;
    }

    this.http.delete(`${this.apiUrl}/${customer.id}`).subscribe({
      next: () => {
        this.message = 'Customer deleted successfully.';
        this.errorMessage = '';
        this.loadCustomers();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message ||
          'Unable to delete customer. The customer may have sales records.';
      }
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.errorMessage = '';
  }

  get totalCustomers(): number {
    return this.customers.length;
  }

  get customersWithEmail(): number {
    return this.customers.filter(c => !!c.email).length;
  }

  get customersWithAddress(): number {
    return this.customers.filter(c => !!c.address).length;
  }
}
