
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Car {
  id: number;
  brand: string;
  model: string;
  variant: string;
  fuel_type: string;
  transmission: string;
  color: string;
  manufacturing_year: number;
  price: number;
  stock_quantity: number;
}

@Component({
  selector: 'app-car-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './car-inventory.component.html',
  styleUrl: './car-inventory.component.css'
})
export class CarInventoryComponent implements OnInit {

  apiUrl = 'http://127.0.0.1:5000/api/cars';

  cars: Car[] = [];
  filteredCars: Car[] = [];

  searchText = '';
  selectedFuel = 'All';
  viewMode: 'cards' | 'table' = 'cards';

  showForm = false;
  isEditing = false;
  loading = false;
  message = '';
  errorMessage = '';

  carForm: Car = this.emptyCar();

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCars();
  }

  emptyCar(): Car {
    return {
      id: 0,
      brand: '',
      model: '',
      variant: '',
      fuel_type: 'Petrol',
      transmission: 'Manual',
      color: '',
      manufacturing_year: new Date().getFullYear(),
      price: 0,
      stock_quantity: 1
    };
  }

  loadCars(): void {
    this.loading = true;

    this.http.get<Car[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.cars = data;
        this.filterCars();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load cars. Please check Flask server.';
        this.loading = false;
      }
    });
  }

  filterCars(): void {
    const search = this.searchText.toLowerCase().trim();

    this.filteredCars = this.cars.filter(car => {
      const matchesSearch =
        car.brand.toLowerCase().includes(search) ||
        car.model.toLowerCase().includes(search) ||
        (car.variant || '').toLowerCase().includes(search) ||
        car.fuel_type.toLowerCase().includes(search);

      const matchesFuel =
        this.selectedFuel === 'All' ||
        car.fuel_type.toLowerCase() === this.selectedFuel.toLowerCase();

      return matchesSearch && matchesFuel;
    });
  }

  setView(mode: 'cards' | 'table'): void {
    this.viewMode = mode;
  }

  getCarImage(car: Car): string {
    const brand = car.brand.toLowerCase();

    if (brand.includes('kia')) {
      return 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=85';
    }

    if (brand.includes('hyundai')) {
      return 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=85';
    }

    if (brand.includes('bmw')) {
      return 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=85';
    }

    if (brand.includes('mercedes')) {
      return 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=85';
    }

    return 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85';
  }

  openAddForm(): void {
    this.carForm = this.emptyCar();
    this.isEditing = false;
    this.showForm = true;
    this.message = '';
    this.errorMessage = '';
  }

  editCar(car: Car): void {
    this.carForm = { ...car };
    this.isEditing = true;
    this.showForm = true;
    this.message = '';
    this.errorMessage = '';
  }

  saveCar(): void {
    if (
      !this.carForm.brand.trim() ||
      !this.carForm.model.trim() ||
      this.carForm.price <= 0 ||
      this.carForm.stock_quantity < 0
    ) {
      this.errorMessage = 'Enter brand, model, valid price and stock quantity.';
      return;
    }

    this.errorMessage = '';
    this.message = '';

    if (this.isEditing) {
      this.http.put(`${this.apiUrl}/${this.carForm.id}`, this.carForm).subscribe({
        next: () => {
          this.message = 'Car updated successfully.';
          this.showForm = false;
          this.loadCars();
        },
        error: (error) => {
          this.errorMessage = error.error?.message || 'Unable to update car.';
        }
      });
    } else {
      this.http.post(this.apiUrl, this.carForm).subscribe({
        next: () => {
          this.message = 'Car added successfully.';
          this.showForm = false;
          this.loadCars();
        },
        error: (error) => {
          this.errorMessage = error.error?.message || 'Unable to add car.';
        }
      });
    }
  }

  deleteCar(car: Car): void {
    const confirmed = confirm(
      `Are you sure you want to delete ${car.brand} ${car.model}?`
    );

    if (!confirmed) {
      return;
    }

    this.http.delete(`${this.apiUrl}/${car.id}`).subscribe({
      next: () => {
        this.message = 'Car deleted successfully.';
        this.errorMessage = '';
        this.loadCars();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to delete car. It may have sales.';
      }
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.errorMessage = '';
  }

  get totalStock(): number {
    return this.cars.reduce(
      (total, car) => total + Number(car.stock_quantity), 0
    );
  }

  get availableModels(): number {
    return this.cars.filter(car => Number(car.stock_quantity) > 0).length;
  }

  get totalValue(): number {
    return this.cars.reduce(
      (total, car) =>
        total + Number(car.price) * Number(car.stock_quantity), 0
    );
  }
}
