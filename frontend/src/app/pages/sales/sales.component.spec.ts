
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

  // GST and payment fields returned by Flask API
  taxable_amount?: number;
  gst_percentage?: number;
  gst_amount?: number;
  paid_amount?: number;
  amount_paid?: number;
  balance_amount?: number;
  payment_status?: string;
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

  quantity = 1;
  unitPrice = 0;
  paymentMethod = 'Cash';

  selectedSale: Sale | null = null;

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

  // LOAD CUSTOMERS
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

  // LOAD CARS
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

  // LOAD SALES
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

  // SELECT VEHICLE
  selectCar(): void {
    const selectedCar = this.cars.find(
      car => car.id === Number(this.selectedCarId)
    );

    this.unitPrice = selectedCar
      ? Number(selectedCar.price)
      : 0;
  }

  // SELECTED CAR
  get selectedCar(): Car | undefined {
    return this.cars.find(
      car => car.id === Number(this.selectedCarId)
    );
  }

  // FORM TOTAL
  get totalAmount(): number {
    return this.unitPrice * Number(this.quantity || 0);
  }

  // TOTAL SALES
  get totalSales(): number {
    return this.sales.length;
  }

  // TOTAL REVENUE
  get totalRevenue(): number {
    return this.sales.reduce(
      (total, sale) => total + Number(sale.total_amount || 0),
      0
    );
  }

  // OPEN PAYMENT DETAILS / INVOICE
  openPaymentDetails(sale: Sale): void {
    this.selectedSale = sale;
  }

  // CLOSE INVOICE
  closeInvoice(): void {
    this.selectedSale = null;
  }

  // INVOICE GST AND PAYMENT BREAKUP
  get invoiceBreakup(): InvoiceBreakup | null {

    if (!this.selectedSale) {
      return null;
    }

    const sale = this.selectedSale;

    const quantity = Number(sale.quantity || 0);
    const unitPrice = Number(sale.unit_price || 0);

    const calculatedTaxable = this.roundMoney(
      unitPrice * quantity
    );

    const taxableAmount = Number(sale.taxable_amount) > 0
      ? this.roundMoney(Number(sale.taxable_amount))
      : calculatedTaxable;

    const gstPercentage = Number(sale.gst_percentage) > 0
      ? Number(sale.gst_percentage)
      : 18;

    const gstAmount = Number(sale.gst_amount) > 0
      ? this.roundMoney(Number(sale.gst_amount))
      : this.roundMoney(taxableAmount * gstPercentage / 100);

    const cgst = this.roundMoney(gstAmount / 2);

    const sgst = this.roundMoney(gstAmount - cgst);

    const storedTotal = Number(sale.total_amount || 0);

    const grandTotal = storedTotal > taxableAmount
      ? this.roundMoney(storedTotal)
      : this.roundMoney(taxableAmount + gstAmount);

    const paidValue = sale.paid_amount ?? sale.amount_paid;

    const paidAmount = paidValue !== undefined && paidValue !== null
      ? this.roundMoney(Number(paidValue))
      : grandTotal;

    const balanceAmount = sale.balance_amount !== undefined &&
      sale.balance_amount !== null
      ? this.roundMoney(Number(sale.balance_amount))
      : this.roundMoney(Math.max(0, grandTotal - paidAmount));

    return {
      taxableAmount,
      gstPercentage,
      gstAmount,
      cgst,
      sgst,
      grandTotal,
      paidAmount,
      balanceAmount
    };
  }

  // ROUND TO TWO DECIMAL PLACES
  private roundMoney(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  // PRINT INVOICE
  printInvoice(): void {
    if (!this.selectedSale) {
      return;
    }

    window.print();
  }

  // SAVE NEW SALE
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

    if (this.selectedCar &&
        this.quantity > this.selectedCar.stock_quantity) {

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

          this.loadSales();
          this.loadCars();
        },

        error: (error) => {

          console.error('Sale saving error:', error);

          this.errorMessage =
            error.error?.message ||
            'Unable to save sale. Please try again.';

          this.saving = false;
        }
      });
  }

  // CLEAR FORM
  clearForm(): void {

    this.selectedCustomerId = null;
    this.selectedCarId = null;

    this.quantity = 1;
    this.unitPrice = 0;
    this.paymentMethod = 'Cash';
  }

}
