
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

interface Sale {
  id: number;
  sale_number: string;
  sale_date: string | null;

  customer_id: number;
  customer_name: string;
  customer_phone: string;

  car_id: number;
  car_name: string;

  quantity: number;
  unit_price: number;

  taxable_amount: number;
  gst_percentage: number;
  gst_amount: number;

  total_amount: number;

  payment_method: string | null;
  payment_amount: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  // Dashboard statistics
  totalCars = 0;
  totalCustomers = 0;
  totalSales = 0;
  totalRevenue = 0;

  // Recent sales
  recentSales: Sale[] = [];

  loading = false;
  salesLoading = false;

  errorMessage = '';
  salesErrorMessage = '';

  private apiUrl = 'http://127.0.0.1:5000/api';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  // =====================================
  // LOAD DASHBOARD DATA
  // =====================================

  loadDashboard(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<any>(
      `${this.apiUrl}/dashboard`
    ).subscribe({

      next: (response) => {

        this.totalCars = response.total_cars ?? 0;

        this.totalCustomers =
          response.total_customers ?? 0;

        this.totalSales =
          response.total_sales ?? 0;

        this.totalRevenue =
          response.total_revenue ?? 0;

        this.loading = false;

        // Load recent sales after dashboard
        this.loadRecentSales();
      },

      error: (error) => {

        console.error(
          'Dashboard API error:',
          error
        );

        this.errorMessage =
          'Unable to load dashboard data.';

        this.loading = false;

        // Still attempt to load sales
        this.loadRecentSales();
      }

    });
  }

  // =====================================
  // LOAD RECENT SALES
  // =====================================

  loadRecentSales(): void {

    this.salesLoading = true;
    this.salesErrorMessage = '';

    this.http.get<Sale[]>(
      `${this.apiUrl}/sales`
    ).subscribe({

      next: (response) => {

        this.recentSales = (response || [])
          .slice(0, 5);

        this.salesLoading = false;
      },

      error: (error) => {

        console.error(
          'Recent sales API error:',
          error
        );

        this.salesErrorMessage =
          'Unable to load recent sales.';

        this.salesLoading = false;
      }

    });
  }

  // =====================================
  // REFRESH DASHBOARD
  // =====================================

  refreshDashboard(): void {

    this.loadDashboard();
  }

  // =====================================
  // PRINT GST TAX INVOICE
  // =====================================

  printInvoice(sale: Sale): void {

    const printWindow = window.open(
      '',
      '_blank',
      'width=900,height=750'
    );

    if (!printWindow) {

      alert(
        'Please allow pop-ups to print the invoice.'
      );

      return;
    }

    const safe = (value: unknown): string => {

      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    const currency = (value: number): string => {

      return Number(value || 0).toLocaleString(
        'en-IN',
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      );
    };

    const invoiceDate = sale.sale_date
      ? new Date(sale.sale_date).toLocaleDateString('en-IN')
      : '';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${safe(sale.sale_number)}</title>

        <style>

          @page {
            size: A4;
            margin: 15mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #222;
            margin: 0;
            padding: 20px;
          }

          .invoice {
            width: 100%;
            max-width: 800px;
            margin: auto;
          }

          .header {
            text-align: center;
            border-bottom: 3px solid #183b2c;
            padding-bottom: 18px;
          }

          .header h1 {
            color: #183b2c;
            font-size: 28px;
            margin: 0 0 8px;
          }

          .header h2 {
            font-size: 18px;
            margin: 5px 0;
          }

          .invoice-details {
            display: flex;
            justify-content: space-between;
            margin: 25px 0;
            line-height: 1.8;
          }

          .section-title {
            background: #183b2c;
            color: white;
            padding: 9px;
            font-weight: bold;
            margin-top: 20px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 11px;
            text-align: left;
          }

          th {
            background: #edf2ef;
          }

          .amount {
            text-align: right;
          }

          .totals {
            width: 55%;
            margin-left: auto;
          }

          .grand-total {
            background: #183b2c;
            color: white;
            font-size: 18px;
            font-weight: bold;
          }

          .footer {
            text-align: center;
            margin-top: 60px;
            border-top: 1px solid #ccc;
            padding-top: 15px;
          }

          .signature {
            text-align: right;
            margin-top: 55px;
          }

          @media print {
            body {
              padding: 0;
            }
          }

        </style>
      </head>

      <body>

        <div class="invoice">

          <div class="header">

            <h1>SAI CAR SHOWROOM</h1>

            <h2>GST TAX INVOICE</h2>

            <p>Car Sales Invoice</p>

          </div>

          <div class="invoice-details">

            <div>
              <strong>Invoice Number:</strong>
              ${safe(sale.sale_number)}
              <br>

              <strong>Invoice Date:</strong>
              ${safe(invoiceDate)}
            </div>

            <div>
              <strong>Customer Details</strong>
              <br>
              ${safe(sale.customer_name)}
              <br>
              Phone: ${safe(sale.customer_phone)}
            </div>

          </div>

          <div class="section-title">
            VEHICLE DETAILS
          </div>

          <table>

            <thead>
              <tr>
                <th>Vehicle Description</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th class="amount">Taxable Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>${safe(sale.car_name)}</td>
                <td>${safe(sale.quantity)}</td>
                <td>₹${currency(sale.unit_price)}</td>
                <td class="amount">
                  ₹${currency(sale.taxable_amount)}
                </td>
              </tr>
            </tbody>

          </table>

          <div class="section-title">
            GST AND PAYMENT DETAILS
          </div>

          <table class="totals">

            <tr>
              <td>Taxable Amount</td>
              <td class="amount">
                ₹${currency(sale.taxable_amount)}
              </td>
            </tr>

            <tr>
              <td>GST (${safe(sale.gst_percentage)}%)</td>
              <td class="amount">
                ₹${currency(sale.gst_amount)}
              </td>
            </tr>

            <tr class="grand-total">
              <td>Grand Total</td>
              <td class="amount">
                ₹${currency(sale.total_amount)}
              </td>
            </tr>

          </table>

          <p>
            <strong>Payment Method:</strong>
            ${safe(sale.payment_method || 'Not available')}
          </p>

          <p>
            <strong>Payment Amount:</strong>
            ₹${currency(sale.payment_amount)}
          </p>

          <div class="signature">
            <p>For SAI CAR SHOWROOM</p>
            <br><br>
            <strong>Authorised Signature</strong>
          </div>

          <div class="footer">
            <strong>Thank you for choosing SAI CAR SHOWROOM!</strong>
            <p>This is a computer-generated invoice.</p>
          </div>

        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>

      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

}
