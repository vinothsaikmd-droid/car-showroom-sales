
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface JobCard {
  id: number;
  job_card_number: string;
  customer_name: string;
  vehicle_registration: string;
  vehicle_brand: string;
  vehicle_model: string;
  status: string;
}

interface ServiceItem {
  id: number;
  job_card_id: number;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface ServiceBill {
  id: number;
  bill_number: string;
  job_card_id: number;
  subtotal: number;
  gst_percentage: number;
  gst_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

@Component({
  selector: 'app-service-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './service-billing.component.html',
  styleUrl: './service-billing.component.css'
})
export class ServiceBillingComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api/service';

  jobCards: JobCard[] = [];
  serviceItems: ServiceItem[] = [];
  bills: ServiceBill[] = [];

  loading = false;
  saving = false;
  processingPayment = false;
  loadingItems = false;
  addingItem = false;

  errorMessage = '';
  successMessage = '';

  gstPercentage = 18;

  // Job Card selection
  jobCardId: number | null = null;

  // Service item form
  itemForm = {
    item_type: 'Labour',
    description: '',
    quantity: 1,
    unit_price: 0
  };

  // Initial bill payment
  initialPaidAmount = 0;
  newBillPaymentMethod = 'Cash';

  // Payment collection
  selectedBillId: number | null = null;
  paymentAmount = 0;
  paymentMethod = 'Cash';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadJobCards();
    this.loadBills();
  }

  // ==================================
  // AUTHORIZATION IS HANDLED BY HTTP
  // INTERCEPTOR IN THIS PROJECT
  // ==================================

  // ==================================
  // LOAD JOB CARDS
  // ==================================

  loadJobCards(): void {

    this.http.get<JobCard[]>(
      `${this.apiUrl}/job-cards`
    ).subscribe({

      next: (response) => {
        this.jobCards = response || [];
      },

      error: (error) => {
        console.error('Job Card loading error:', error);
        this.errorMessage = 'Unable to load Job Cards.';
      }

    });
  }

  // ==================================
  // LOAD SERVICE BILLS
  // ==================================

  loadBills(): void {

    this.loading = true;

    this.http.get<ServiceBill[]>(
      `${this.apiUrl}/bills`
    ).subscribe({

      next: (response) => {

        this.bills = Array.isArray(response)
          ? response
          : [];

        this.loading = false;
      },

      error: (error) => {

        console.error('Bill loading error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to load service bills.';

        this.loading = false;
      }

    });
  }

  // ==================================
  // JOB CARD SELECTION
  // ==================================

  onJobCardChange(): void {

    this.errorMessage = '';
    this.successMessage = '';

    this.serviceItems = [];

    this.itemForm = {
      item_type: 'Labour',
      description: '',
      quantity: 1,
      unit_price: 0
    };

    if (!this.jobCardId) {
      return;
    }

    const existingBill = this.bills.find(
      bill => Number(bill.job_card_id) === Number(this.jobCardId)
    );

    if (existingBill) {
      this.errorMessage =
        'This Job Card already has a Service Bill.';
      return;
    }

    this.loadServiceItems();
  }

  // ==================================
  // LOAD ITEMS FOR SELECTED JOB CARD
  // ==================================

  loadServiceItems(): void {

    if (!this.jobCardId) {
      return;
    }

    this.loadingItems = true;

    this.http.get<ServiceItem[]>(
      `${this.apiUrl}/job-cards/${this.jobCardId}/items`
    ).subscribe({

      next: (response) => {

        this.serviceItems = response || [];

        this.loadingItems = false;
      },

      error: (error) => {

        console.error('Service item loading error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to load service items.';

        this.loadingItems = false;
      }

    });
  }

  // ==================================
  // ADD LABOUR / SPARE PART
  // ==================================

  addServiceItem(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.jobCardId) {
      this.errorMessage = 'Please select a Job Card.';
      return;
    }

    if (!this.itemForm.description.trim()) {
      this.errorMessage = 'Please enter item description.';
      return;
    }

    if (
      !this.itemForm.quantity ||
      this.itemForm.quantity <= 0
    ) {
      this.errorMessage = 'Quantity must be greater than zero.';
      return;
    }

    if (
      this.itemForm.unit_price < 0 ||
      !Number.isFinite(Number(this.itemForm.unit_price))
    ) {
      this.errorMessage = 'Please enter a valid unit price.';
      return;
    }

    const payload = {
      item_type: this.itemForm.item_type,
      description: this.itemForm.description.trim(),
      quantity: Number(this.itemForm.quantity),
      unit_price: Number(this.itemForm.unit_price)
    };

    this.addingItem = true;

    this.http.post<any>(
      `${this.apiUrl}/job-cards/${this.jobCardId}/items`,
      payload
    ).subscribe({

      next: (response) => {

        this.successMessage =
          response?.message ||
          'Service item added successfully.';

        this.itemForm = {
          item_type: 'Labour',
          description: '',
          quantity: 1,
          unit_price: 0
        };

        this.addingItem = false;

        this.loadServiceItems();
      },

      error: (error) => {

        console.error('Add service item error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to add service item.';

        this.addingItem = false;
      }

    });
  }

  // ==================================
  // DELETE SERVICE ITEM
  // ==================================

  deleteServiceItem(itemId: number): void {

    if (!confirm('Are you sure you want to delete this item?')) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.delete<any>(
      `${this.apiUrl}/items/${itemId}`
    ).subscribe({

      next: (response) => {

        this.successMessage =
          response?.message ||
          'Service item deleted successfully.';

        this.loadServiceItems();
      },

      error: (error) => {

        console.error('Delete item error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to delete service item.';
      }

    });
  }

  // ==================================
  // SUBTOTAL CALCULATION
  // ==================================

  getSubtotal(): number {

    const subtotal = this.serviceItems.reduce(
      (total, item) =>
        total + Number(item.line_total || 0),
      0
    );

    return Number(subtotal.toFixed(2));
  }

  // ==================================
  // GST 18% CALCULATION
  // ==================================

  getGSTAmount(): number {

    const gst = this.getSubtotal() *
      this.gstPercentage / 100;

    return Number(gst.toFixed(2));
  }

  // ==================================
  // GRAND TOTAL
  // ==================================

  getGrandTotal(): number {

    return Number(
      (this.getSubtotal() + this.getGSTAmount()).toFixed(2)
    );
  }

  // ==================================
  // SUMMARY CALCULATIONS
  // ==================================

  getTotalBilling(): number {

    return this.bills.reduce(
      (total, bill) =>
        total + Number(bill.total_amount || 0),
      0
    );
  }

  getTotalPaid(): number {

    return this.bills.reduce(
      (total, bill) =>
        total + Number(bill.paid_amount || 0),
      0
    );
  }

  getTotalBalance(): number {

    return this.bills.reduce(
      (total, bill) =>
        total + Number(bill.balance_amount || 0),
      0
    );
  }

  getTotalBills(): number {
    return this.bills.length;
  }

  // ==================================
  // CREATE SERVICE BILL
  // ==================================

  createBill(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.jobCardId) {
      this.errorMessage = 'Please select a Job Card.';
      return;
    }

    if (this.serviceItems.length === 0) {
      this.errorMessage =
        'Please add Labour or Spare Parts before generating the bill.';
      return;
    }

    if (this.initialPaidAmount < 0) {
      this.errorMessage = 'Paid amount cannot be negative.';
      return;
    }

    if (this.initialPaidAmount > this.getGrandTotal()) {
      this.errorMessage =
        'Paid amount cannot exceed the Grand Total.';
      return;
    }

    const payload = {
      gst_percentage: 18,
      paid_amount: Number(this.initialPaidAmount),
      payment_method: this.newBillPaymentMethod
    };

    this.saving = true;

    this.http.post<any>(
      `${this.apiUrl}/job-cards/${this.jobCardId}/bill`,
      payload
    ).subscribe({

      next: (response) => {

        this.successMessage =
          response?.message ||
          'Service bill created successfully.';

        this.jobCardId = null;
        this.serviceItems = [];

        this.initialPaidAmount = 0;
        this.newBillPaymentMethod = 'Cash';

        this.saving = false;

        this.loadBills();
        this.loadJobCards();
      },

      error: (error) => {

        console.error('Create bill error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to create service bill.';

        this.saving = false;
      }

    });
  }

  // ==================================
  // SELECT BILL FOR PAYMENT
  // ==================================

  selectBillForPayment(bill: ServiceBill): void {

    this.selectedBillId = bill.id;

    this.paymentAmount =
      Number(bill.balance_amount) || 0;

    this.paymentMethod = 'Cash';

    this.errorMessage = '';
    this.successMessage = '';
  }

  // ==================================
  // CANCEL PAYMENT
  // ==================================

  cancelPayment(): void {

    this.selectedBillId = null;
    this.paymentAmount = 0;
    this.paymentMethod = 'Cash';
  }

  // ==================================
  // COLLECT PAYMENT
  // ==================================

  collectPayment(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedBillId) {
      this.errorMessage = 'Please select a bill.';
      return;
    }

    if (!this.paymentAmount || this.paymentAmount <= 0) {
      this.errorMessage = 'Enter a valid payment amount.';
      return;
    }

    const selectedBill = this.bills.find(
      bill => bill.id === this.selectedBillId
    );

    if (!selectedBill) {
      this.errorMessage = 'Selected bill was not found.';
      return;
    }

    if (
      this.paymentAmount >
      Number(selectedBill.balance_amount)
    ) {
      this.errorMessage =
        'Payment cannot exceed outstanding balance.';
      return;
    }

    const payload = {
      amount: Number(this.paymentAmount),
      payment_method: this.paymentMethod
    };

    this.processingPayment = true;

    this.http.put<any>(
      `${this.apiUrl}/bills/${this.selectedBillId}/payment`,
      payload
    ).subscribe({

      next: () => {

        this.successMessage =
          'Payment recorded successfully.';

        this.cancelPayment();

        this.processingPayment = false;

        this.loadBills();
      },

      error: (error) => {

        console.error('Payment error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to record payment.';

        this.processingPayment = false;
      }

    });
  }

  // ==================================
  // PAYMENT STATUS
  // ==================================

  getPaymentStatusClass(status: string): string {

    switch ((status || '').toLowerCase()) {

      case 'paid':
        return 'paid';

      case 'partial':
        return 'partial';

      case 'pending':
        return 'pending';

      default:
        return 'pending';
    }
  }

  // ==================================
  // CURRENCY FORMAT
  // ==================================

  formatAmount(
    amount: number | null | undefined
  ): string {

    return Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // ==================================
  // DATE FORMAT
  // ==================================

  formatDate(date: string): string {

    if (!date) {
      return '-';
    }

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString('en-IN');
  }

  // ==================================
  // PRINT SERVICE INVOICE
  // ==================================

  printBill(bill: ServiceBill): void {

    const printWindow = window.open(
      '',
      '_blank',
      'width=900,height=700'
    );

    if (!printWindow) {
      this.errorMessage =
        'Please allow pop-ups to print the invoice.';
      return;
    }

    const subtotal = Number(bill.subtotal || 0);
    const gstAmount = Number(bill.gst_amount || 0);
    const total = Number(bill.total_amount || 0);
    const paid = Number(bill.paid_amount || 0);
    const balance = Number(bill.balance_amount || 0);

    const jobCard = this.jobCards.find(
      card => card.id === bill.job_card_id
    );

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>SAI CARS SHOWROOM - Service Invoice</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            color: #222;
          }

          .invoice {
            max-width: 750px;
            margin: auto;
            border: 1px solid #ccc;
            padding: 30px;
          }

          h1 {
            text-align: center;
            color: #102747;
          }

          h3 {
            text-align: center;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 12px;
          }

          .amount {
            text-align: right;
          }

          .total {
            font-weight: bold;
            background: #f1f1f1;
          }

          .footer {
            margin-top: 40px;
            text-align: center;
          }

          @media print {
            button {
              display: none;
            }
          }
        </style>
      </head>

      <body>
        <div class="invoice">

          <h1>SAI CARS SHOWROOM</h1>
          <h3>SERVICE BILL / INVOICE</h3>

          <hr>

          <p><strong>Invoice No:</strong>
            ${this.escapeHtml(bill.bill_number)}
          </p>

          <p><strong>Bill Date:</strong>
            ${this.escapeHtml(this.formatDate(bill.created_at))}
          </p>

          <p><strong>Job Card:</strong>
            ${this.escapeHtml(jobCard?.job_card_number || bill.job_card_id)}
          </p>

          <p><strong>Customer:</strong>
            ${this.escapeHtml(jobCard?.customer_name || '-')}
          </p>

          <p><strong>Vehicle:</strong>
            ${this.escapeHtml(
              jobCard
                ? `${jobCard.vehicle_brand} ${jobCard.vehicle_model} - ${jobCard.vehicle_registration}`
                : '-'
            )}
          </p>

          <table>
            <tr>
              <th>Description</th>
              <th class="amount">Amount (₹)</th>
            </tr>

            <tr>
              <td>Service Subtotal</td>
              <td class="amount">${this.formatAmount(subtotal)}</td>
            </tr>

            <tr>
              <td>GST (${Number(bill.gst_percentage || 0)}%)</td>
              <td class="amount">${this.formatAmount(gstAmount)}</td>
            </tr>

            <tr class="total">
              <td>Grand Total</td>
              <td class="amount">${this.formatAmount(total)}</td>
            </tr>

            <tr>
              <td>Paid Amount</td>
              <td class="amount">${this.formatAmount(paid)}</td>
            </tr>

            <tr>
              <td>Balance Amount</td>
              <td class="amount">${this.formatAmount(balance)}</td>
            </tr>
          </table>

          <p><strong>Payment Method:</strong>
            ${this.escapeHtml(bill.payment_method || '-')}
          </p>

          <p><strong>Payment Status:</strong>
            ${this.escapeHtml(bill.payment_status || 'Pending')}
          </p>

          <div class="footer">
            <p>Thank you for choosing SAI CARS SHOWROOM!</p>
            <p>Authorized Signature</p>
          </div>

          <button onclick="window.print()">Print Invoice</button>

        </div>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  // ==================================
  // ESCAPE HTML
  // ==================================

  private escapeHtml(
    value: string | number | null | undefined
  ): string {

    return String(value ?? '').replace(
      /[&<>"']/g,
      character => {

        const entities: { [key: string]: string } = {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#039;'
        };

        return entities[character];
      }
    );
  }

}
