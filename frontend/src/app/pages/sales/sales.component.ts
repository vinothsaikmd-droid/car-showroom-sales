
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Customer {
  id: number;
  name: string;
  phone: string;
}

interface Car {
  id: number;
  brand: string;
  model: string;
  variant?: string;
  price: number;
  stock_quantity: number;
}

interface Sale {
  id: number;
  sale_number: string;
  sale_date: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  car_id: number;
  car_name: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_method: string | null;
}

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sales.component.html',
  styleUrl: './sales.component.css'
})
export class SalesComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api';

  customers: Customer[] = [];
  cars: Car[] = [];
  sales: Sale[] = [];

  selectedCustomerId: number | null = null;
  selectedCarId: number | null = null;

  quantity = 1;
  unitPrice = 0;
  paymentMethod = 'Cash';

  loading = false;
  saving = false;

  message = '';
  errorMessage = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCustomers();
    this.loadCars();
    this.loadSales();
  }

  // Load customers from PostgreSQL
  loadCustomers(): void {
    this.http.get<Customer[]>(`${this.apiUrl}/customers`)
      .subscribe({
        next: (data) => {
          this.customers = data;
        },
        error: (error) => {
          console.error('Customer loading error:', error);
          this.errorMessage = 'Unable to load customers.';
        }
      });
  }

  // Load cars from PostgreSQL
  loadCars(): void {
    this.http.get<Car[]>(`${this.apiUrl}/cars`)
      .subscribe({
        next: (data) => {
          this.cars = data;
        },
        error: (error) => {
          console.error('Car loading error:', error);
          this.errorMessage = 'Unable to load cars.';
        }
      });
  }

  // Load sales history
  loadSales(): void {
    this.loading = true;

    this.http.get<Sale[]>(`${this.apiUrl}/sales`)
      .subscribe({
        next: (data) => {
          this.sales = data;
          this.loading = false;
        },
        error: (error) => {
          console.error('Sales loading error:', error);
          this.errorMessage = 'Unable to load sales.';
          this.loading = false;
        }
      });
  }

  // When a car is selected, get its price
  selectCar(): void {
    const selectedCar = this.cars.find(
      car => car.id === Number(this.selectedCarId)
    );

    if (selectedCar) {
      this.unitPrice = Number(selectedCar.price);
    } else {
      this.unitPrice = 0;
    }
  }

  // Selected car details
  get selectedCar(): Car | undefined {
    return this.cars.find(
      car => car.id === Number(this.selectedCarId)
    );
  }

  // Calculate total amount
  get totalAmount(): number {
    return this.unitPrice * this.quantity;
  }

  // Total sales count
  get totalSales(): number {
    return this.sales.length;
  }

  // Total revenue
  get totalRevenue(): number {
    return this.sales.reduce(
      (total, sale) => total + Number(sale.total_amount),
      0
    );
  }

  // Save new sale
  saveSale(): void {

    this.message = '';
    this.errorMessage = '';

    if (!this.selectedCustomerId) {
      this.errorMessage = 'Please select a customer.';
      return;
    }

    if (!this.selectedCarId) {
      this.errorMessage = 'Please select a car.';
      return;
    }

    if (this.quantity <= 0 || !Number.isInteger(Number(this.quantity))) {
      this.errorMessage = 'Please enter a valid quantity.';
      return;
    }

    if (!this.paymentMethod) {
      this.errorMessage = 'Please select a payment method.';
      return;
    }

    if (this.selectedCar && this.quantity > this.selectedCar.stock_quantity) {
      this.errorMessage =
        `Only ${this.selectedCar.stock_quantity} cars are available in stock.`;
      return;
    }

    const saleData = {
      customer_id: Number(this.selectedCustomerId),
      car_id: Number(this.selectedCarId),
      quantity: Number(this.quantity),
      payment_method: this.paymentMethod
    };

    this.saving = true;

    this.http.post<any>(`${this.apiUrl}/sales`, saleData)
      .subscribe({
        next: (response) => {
          this.message = response.message || 'Sale saved successfully!';

          this.saving = false;

          this.clearForm();

          // Refresh data after successful sale
          this.loadSales();
          this.loadCars();
        },
        error: (error) => {
          console.error('Sale saving error:', error);

          this.errorMessage =
            error.error?.message || 'Unable to save sale. Please try again.';

          this.saving = false;
        }
      });
  }

  // Clear sale form
  clearForm(): void {
    this.selectedCustomerId = null;
    this.selectedCarId = null;
    this.quantity = 1;
    this.unitPrice = 0;
    this.paymentMethod = 'Cash';
  }

}
