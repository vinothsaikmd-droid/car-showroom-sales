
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
  gst_percentage?: number;
  gst_amount?: number;
  taxable_amount?: number;
  paid_amount?: number;
  balance_amount?: number;
}

interface InvoiceBreakup {
  taxableAmount: number;
  gstPercentage: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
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

  selectedSale: Sale | null = null;
  invoiceBreakup: InvoiceBreakup | null = null;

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

  loadCustomers(): void {
    this.http.get<Customer[]>(`${this.apiUrl}/customers`)
      .subscribe({
        next: data => this.customers = data,
        error: error => {
          console.error(error);
          this.errorMessage = 'Unable to load customers.';
        }
      });
  }

  loadCars(): void {
    this.http.get<Car[]>(`${this.apiUrl}/cars`)
      .subscribe({
        next: data => this.cars = data,
        error: error => {
          console.error(error);
          this.errorMessage = 'Unable to load cars.';
        }
      });
  }

  loadSales(): void {
    this.loading = true;

    this.http.get<Sale[]>(`${this.apiUrl}/sales`)
      .subscribe({
        next: data => {
          this.sales = data;
          this.loading = false;
        },
        error: error => {
          console.error(error);
          this.errorMessage = 'Unable to load sales.';
          this.loading = false;
        }
      });
  }

  selectCar(): void {
    const car = this.cars.find(
      item => item.id === Number(this.selectedCarId)
    );

    this.unitPrice = car ? Number(car.price) : 0;
  }

  get selectedCar(): Car | undefined {
    return this.cars.find(
      car => car.id === Number(this.selectedCarId)
    );
  }

  get totalAmount(): number {
    return this.unitPrice * this.quantity;
  }

  get totalSales(): number {
    return this.sales.length;
  }

  get totalRevenue(): number {
    return this.sales.reduce(
      (total, sale) => total + Number(sale.total_amount || 0),
      0
    );
  }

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
      this.errorMessage = 'Please select payment method.';
      return;
    }

    if (this.selectedCar &&
        this.quantity > this.selectedCar.stock_quantity) {
      this.errorMessage =
        `Only ${this.selectedCar.stock_quantity} cars are available.`;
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
        next: response => {
          this.message = response.message || 'Sale saved successfully!';
          this.saving = false;
          this.clearForm();
          this.loadSales();
          this.loadCars();
        },
        error: error => {
          console.error(error);
          this.errorMessage =
            error.error?.message || 'Unable to save sale.';
          this.saving = false;
        }
      });
  }

  clearForm(): void {
    this.selectedCustomerId = null;
    this.selectedCarId = null;
    this.quantity = 1;
    this.unitPrice = 0;
    this.paymentMethod = 'Cash';
  }

  // OPEN PAYMENT DETAILS AND INVOICE

  openPaymentDetails(sale: Sale): void {

    this.selectedSale = sale;

    const grandTotal = Number(sale.total_amount || 0);
    const gstPercentage = Number(sale.gst_percentage ?? 18);

    // Existing GST records are used when available.
    // Otherwise calculate a display-only breakup assuming
    // the stored total is GST-inclusive.

    let taxableAmount = Number(sale.taxable_amount || 0);
    let gstAmount = Number(sale.gst_amount || 0);

    if (sale.taxable_amount == null ||
        sale.gst_amount == null) {
      taxableAmount = grandTotal / (1 + gstPercentage / 100);
      gstAmount = grandTotal - taxableAmount;
    }

    const paidAmount = Number(
      sale.paid_amount ?? grandTotal
    );

    const balanceAmount = Number(
      sale.balance_amount ?? Math.max(0, grandTotal - paidAmount)
    );

    this.invoiceBreakup = {
      taxableAmount,
      gstPercentage,
      gstAmount,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      grandTotal,
      paidAmount,
      balanceAmount
    };
  }

  closeInvoice(): void {
    this.selectedSale = null;
    this.invoiceBreakup = null;
  }

  printInvoice(): void {
    if (!this.selectedSale || !this.invoiceBreakup) {
      return;
    }

    window.print();
  }

}
