
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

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

@Component({
  selector: 'app-service-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './service-billing.component.html',
  styleUrl: './service-billing.component.css'
})
export class ServiceBillingComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api/service';

  bills: ServiceBill[] = [];
  jobCards: JobCard[] = [];
  serviceItems: ServiceItem[] = [];

  loading = false;
  saving = false;
  processingPayment = false;
  itemSaving = false;

  errorMessage = '';
  successMessage = '';

  gstPercentage = 18;

  jobCardId: number | null = null;
  initialPaidAmount = 0;
  newBillPaymentMethod = 'Cash';

  itemForm = {
    item_type: 'Labour',
    description: '',
    quantity: 1,
    unit_price: 0
  };

  selectedBillId: number | null = null;
  paymentAmount = 0;
  paymentMethod = 'Cash';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadJobCards();
    this.loadBills();
  }

  // LOAD JOB CARDS REGISTER

  loadJobCards(): void {
    this.http.get<any>(`${this.apiUrl}/job-cards`).subscribe({
      next: (response) => {
        this.jobCards = Array.isArray(response)
          ? response
          : response?.job_cards || [];
      },
      error: (error) => {
        console.error('Job Card loading error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load Job Cards.';
      }
    });
  }

  // SELECT JOB CARD

  onJobCardChange(): void {
    this.serviceItems = [];
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.jobCardId) {
      return;
    }

    const existingBill = this.bills.find(
      bill => Number(bill.job_card_id) === Number(this.jobCardId)
    );

    if (existingBill) {
      this.errorMessage =
        'A bill already exists for this Job Card. Select another Job Card.';
      return;
    }

    this.loadServiceItems();
  }

  // LOAD LABOUR AND SPARE PARTS

  loadServiceItems(): void {
    if (!this.jobCardId) {
      return;
    }

    this.http.get<any>(
      `${this.apiUrl}/job-cards/${this.jobCardId}/items`
    ).subscribe({
      next: (response) => {
        this.serviceItems = Array.isArray(response)
          ? response
          : response?.items || [];
      },
      error: (error) => {
        console.error('Service items loading error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load service items.';
      }
    });
  }

  // ADD LABOUR OR SPARE PART

  addServiceItem(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.jobCardId) {
      this.errorMessage = 'Please select a Job Card first.';
      return;
    }

    if (!this.itemForm.description.trim()) {
      this.errorMessage = 'Please enter item description.';
      return;
    }

    if (
      !this.itemForm.quantity ||
      this.itemForm.quantity <= 0 ||
      this.itemForm.unit_price < 0
    ) {
      this.errorMessage = 'Enter a valid quantity and unit price.';
      return;
    }

    this.itemSaving = true;

    const payload = {
      item_type: this.itemForm.item_type,
      description: this.itemForm.description.trim(),
      quantity: Number(this.itemForm.quantity),
      unit_price: Number(this.itemForm.unit_price)
    };

    this.http.post<any>(
      `${this.apiUrl}/job-cards/${this.jobCardId}/items`,
      payload
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response?.message || 'Service item added successfully.';

        this.itemForm = {
          item_type: 'Labour',
          description: '',
          quantity: 1,
          unit_price: 0
        };

        this.itemSaving = false;
        this.loadServiceItems();
      },
      error: (error) => {
        console.error('Add service item error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to add service item.';
        this.itemSaving = false;
      }
    });
  }

  // DELETE SERVICE ITEM

  deleteServiceItem(item: ServiceItem): void {
    if (!confirm(`Delete ${item.description}?`)) {
      return;
    }

    this.http.delete<any>(
      `${this.apiUrl}/items/${item.id}`
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response?.message || 'Service item deleted successfully.';
        this.loadServiceItems();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to delete service item.';
      }
    });
  }

  // SUBTOTAL

  getSubtotal(): number {
    return this.serviceItems.reduce(
      (total, item) => total + Number(item.line_total || 0),
      0
    );
  }

  // GST 18%

  getGSTAmount(): number {
    return Number(
      (this.getSubtotal() * this.gstPercentage / 100).toFixed(2)
    );
  }

  // GRAND TOTAL

  getGrandTotal(): number {
    return Number(
      (this.getSubtotal() + this.getGSTAmount()).toFixed(2)
    );
  }

  // LOAD BILLS

  loadBills(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<any>(`${this.apiUrl}/bills`).subscribe({
      next: (response) => {
        this.bills = Array.isArray(response)
          ? response
          : response?.bills || [];

        this.loading = false;
      },
      error: (error) => {
        console.error('Bill loading error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load service bills.';
        this.loading = false;
      }
    });
  }

  // CREATE BILL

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
      this.errorMessage = 'Paid amount cannot exceed the Grand Total.';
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
          response?.message || 'Service bill generated successfully.';

        this.jobCardId = null;
        this.initialPaidAmount = 0;
        this.newBillPaymentMethod = 'Cash';
        this.serviceItems = [];

        this.saving = false;
        this.loadBills();
      },
      error: (error) => {
        console.error('Create bill error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to generate service bill.';
        this.saving = false;
      }
    });
  }

  // SUMMARY

  getTotalBilling(): number {
    return this.bills.reduce(
      (total, bill) => total + Number(bill.total_amount || 0),
      0
    );
  }

  getTotalPaid(): number {
    return this.bills.reduce(
      (total, bill) => total + Number(bill.paid_amount || 0),
      0
    );
  }

  getTotalBalance(): number {
    return this.bills.reduce(
      (total, bill) => total + Number(bill.balance_amount || 0),
      0
    );
  }

  // SELECT BILL FOR PAYMENT

  selectBillForPayment(bill: ServiceBill): void {
    this.selectedBillId = bill.id;
    this.paymentAmount = Number(bill.balance_amount) || 0;
    this.paymentMethod = 'Cash';
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelPayment(): void {
    this.selectedBillId = null;
    this.paymentAmount = 0;
    this.paymentMethod = 'Cash';
  }

  // COLLECT PAYMENT

  collectPayment(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedBillId || this.paymentAmount <= 0) {
      this.errorMessage = 'Enter a valid payment amount.';
      return;
    }

    const bill = this.bills.find(
      item => item.id === this.selectedBillId
    );

    if (!bill) {
      this.errorMessage = 'Selected bill was not found.';
      return;
    }

    if (this.paymentAmount > Number(bill.balance_amount)) {
      this.errorMessage = 'Payment cannot exceed outstanding balance.';
      return;
    }

    this.processingPayment = true;

    this.http.put<any>(
      `${this.apiUrl}/bills/${this.selectedBillId}/payment`,
      {
        amount: Number(this.paymentAmount),
        payment_method: this.paymentMethod
      }
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response?.message || 'Payment recorded successfully.';

        this.cancelPayment();
        this.processingPayment = false;
        this.loadBills();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to record payment.';
        this.processingPayment = false;
      }
    });
  }

  // PAYMENT STATUS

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

  // CURRENCY FORMAT

  formatAmount(amount: number | null | undefined): string {
    return Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // DATE FORMAT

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

  // PRINT INVOICE

  printBill(bill: ServiceBill): void {
    const printWindow = window.open('', '_blank', 'width=900,height=700');

    if (!printWindow) {
      this.errorMessage =
        'Please allow pop-ups in your browser to print the invoice.';
      return;
    }

    const subtotal = Number(bill.subtotal || 0);
    const gst = Number(bill.gst_amount || 0);
    const total = Number(bill.total_amount || 0);
    const paid = Number(bill.paid_amount || 0);
    const balance = Number(bill.balance_amount || 0);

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
          h1, h3 {
            text-align: center;
            color: #102747;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }
          th, td {
            border: 1px solid #ccc;
            padding: 12px;
            text-align: left;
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
        </style>
      </head>
      <body>
        <div class="invoice">
          <h1>SAI CARS SHOWROOM</h1>
          <h3>SERVICE BILL / INVOICE</h3>
          <hr>

          <p><strong>Invoice No:</strong> ${this.escapeHtml(bill.bill_number)}</p>
          <p><strong>Bill Date:</strong> ${this.escapeHtml(this.formatDate(bill.created_at))}</p>
          <p><strong>Job Card ID:</strong> ${Number(bill.job_card_id)}</p>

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
              <td>GST (${Number(bill.gst_percentage)}%)</td>
              <td class="amount">${this.formatAmount(gst)}</td>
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

          <p><strong>Payment Method:</strong> ${this.escapeHtml(bill.payment_method || '-')}</p>
          <p><strong>Payment Status:</strong> ${this.escapeHtml(bill.payment_status || 'Pending')}</p>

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

  private escapeHtml(value: string | number | null | undefined): string {
    return String(value ?? '').replace(/[&<>"']/g, character => {
      const entities: { [key: string]: string } = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      };

      return entities[character];
    });
  }
}
