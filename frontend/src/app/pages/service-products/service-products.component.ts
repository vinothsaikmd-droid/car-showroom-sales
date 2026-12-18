
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

interface ServiceProduct {
  id?: number;
  item_code: string;
  item_name: string;
  category: string;
  brand: string;
  unit: string;
  purchase_price: number;
  selling_price: number;
  stock_quantity: number;
  minimum_stock: number;
  status: string;
  low_stock?: boolean;
}

@Component({
  selector: 'app-service-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './service-products.component.html',
  styleUrl: './service-products.component.css'
})
export class ServiceProductsComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api/service-products';

  products: ServiceProduct[] = [];

  searchText = '';
  selectedCategory = 'All';

  loading = false;
  saving = false;
  editing = false;

  errorMessage = '';
  successMessage = '';

  product: ServiceProduct = this.emptyProduct();

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  private emptyProduct(): ServiceProduct {
    return {
      item_code: '',
      item_name: '',
      category: '',
      brand: '',
      unit: 'Piece',
      purchase_price: 0,
      selling_price: 0,
      stock_quantity: 0,
      minimum_stock: 5,
      status: 'Active'
    };
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token') || '';

    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<ServiceProduct[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage =
          error.status === 401
            ? 'Login expired. Please login again.'
            : 'Unable to load service products. Check Flask server.';
      }
    });
  }

  get filteredProducts(): ServiceProduct[] {
    const search = this.searchText.toLowerCase().trim();

    return this.products.filter(item => {
      const matchesSearch =
        item.item_name.toLowerCase().includes(search) ||
        item.item_code.toLowerCase().includes(search) ||
        (item.brand || '').toLowerCase().includes(search);

      const matchesCategory =
        this.selectedCategory === 'All' ||
        item.category === this.selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }

  get categories(): string[] {
    return [
      'All',
      ...new Set(this.products.map(item => item.category))
    ];
  }
// Existing database values for dropdown suggestions

get itemCodeOptions(): string[] {
  return [...new Set(this.products.map(p => p.item_code).filter(Boolean))];
}

get itemNameOptions(): string[] {
  return [...new Set(this.products.map(p => p.item_name).filter(Boolean))];
}

get categoryOptions(): string[] {
  return [...new Set(this.products.map(p => p.category).filter(Boolean))];
}

get brandOptions(): string[] {
  return [...new Set(this.products.map(p => p.brand).filter(Boolean))];
}

get purchasePriceOptions(): number[] {
  return [...new Set(
    this.products.map(p => Number(p.purchase_price))
      .filter(p => Number.isFinite(p))
  )];
}

  get totalProducts(): number {
    return this.products.length;
  }

  get totalStock(): number {
    return this.products.reduce(
      (total, item) => total + Number(item.stock_quantity), 0
    );
  }

  get lowStockCount(): number {
    return this.products.filter(
      item => Number(item.stock_quantity) <= Number(item.minimum_stock)
    ).length;
  }

  get inventoryValue(): number {
    return this.products.reduce(
      (total, item) =>
        total + Number(item.purchase_price) * Number(item.stock_quantity),
      0
    );
  }

  saveProduct(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.product.item_code.trim() ||
      !this.product.item_name.trim() ||
      !this.product.category.trim() ||
      !this.product.unit.trim()
    ) {
      this.errorMessage = 'Please fill all required fields.';
      return;
    }

    const numericFields = [
      this.product.purchase_price,
      this.product.selling_price,
      this.product.stock_quantity,
      this.product.minimum_stock
    ];

    if (
      numericFields.some(value =>
        !Number.isFinite(Number(value)) || Number(value) < 0
      )
    ) {
      this.errorMessage = 'Enter valid non-negative prices and quantities.';
      return;
    }

    this.saving = true;

    const request = this.editing && this.product.id
      ? this.http.put(
          `${this.apiUrl}/${this.product.id}`,
          this.product,
          { headers: this.getHeaders() }
        )
      : this.http.post(
          this.apiUrl,
          this.product,
          { headers: this.getHeaders() }
        );

    request.subscribe({
      next: () => {
        this.successMessage = this.editing
          ? 'Service product updated successfully.'
          : 'Service product added successfully.';

        this.saving = false;
        this.resetForm();
        this.loadProducts();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage =
          error.error?.message || 'Unable to save service product.';
      }
    });
  }

  editProduct(item: ServiceProduct): void {
    this.product = { ...item };
    this.editing = true;
    this.errorMessage = '';
    this.successMessage = '';

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteProduct(item: ServiceProduct): void {
    if (!item.id) return;

    const confirmed = window.confirm(
      `Delete ${item.item_name} (${item.item_code})?`
    );

    if (!confirmed) return;

    this.http.delete(
      `${this.apiUrl}/${item.id}`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.successMessage = 'Service product deleted successfully.';
        this.loadProducts();

        if (this.product.id === item.id) {
          this.resetForm();
        }
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to delete product.';
      }
    });
  }

  resetForm(): void {
    this.product = this.emptyProduct();
    this.editing = false;
  }

  isLowStock(item: ServiceProduct): boolean {
    return Number(item.stock_quantity) <= Number(item.minimum_stock);
  }
}
