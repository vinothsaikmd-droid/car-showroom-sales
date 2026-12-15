
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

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

interface CarForm {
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
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './car-inventory.component.html',
  styleUrl: './car-inventory.component.css'
})
export class CarInventoryComponent implements OnInit {

  private apiUrl = 'http://127.0.0.1:5000/api/cars';

  cars: Car[] = [];
  filteredCars: Car[] = [];

  loading = false;
  saving = false;

  message = '';
  errorMessage = '';

  showForm = false;
  isEditing = false;
  editingCarId: number | null = null;

  searchText = '';
  selectedFuel = 'All';

  viewMode: 'cards' | 'table' = 'cards';

  carForm: CarForm = this.emptyCarForm();

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCars();
  }

  // Empty form
  private emptyCarForm(): CarForm {
    return {
      brand: '',
      model: '',
      variant: '',
      fuel_type: 'Petrol',
      transmission: 'Manual',
      color: '',
      manufacturing_year: new Date().getFullYear(),
      price: 0,
      stock_quantity: 0
    };
  }

  // Load cars from Flask and PostgreSQL
  loadCars(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Car[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.cars = data || [];
        this.filterCars();
        this.loading = false;
      },
      error: (error) => {
        console.error('Car loading error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to load cars. Please check Flask server and login.';

        this.loading = false;
      }
    });
  }

  // Total stock
  get totalStock(): number {
    return this.cars.reduce(
      (total, car) => total + Number(car.stock_quantity || 0),
      0
    );
  }

  // Models currently available
  get availableModels(): number {
    return this.cars.filter(
      car => Number(car.stock_quantity) > 0
    ).length;
  }

  // Total inventory value
  get totalValue(): number {
    return this.cars.reduce(
      (total, car) =>
        total +
        Number(car.price || 0) *
        Number(car.stock_quantity || 0),
      0
    );
  }

  // Search and fuel filter
  filterCars(): void {
    const search = this.searchText.trim().toLowerCase();

    this.filteredCars = this.cars.filter(car => {

      const matchesSearch =
        !search ||
        `${car.brand} ${car.model} ${car.variant} ${car.color}`
          .toLowerCase()
          .includes(search);

      const matchesFuel =
        this.selectedFuel === 'All' ||
        car.fuel_type?.toLowerCase() ===
        this.selectedFuel.toLowerCase();

      return matchesSearch && matchesFuel;
    });
  }

  // Change card/table view
  setView(view: 'cards' | 'table'): void {
    this.viewMode = view;
  }

  // Car image
  getCarImage(car: Car): string {
    return 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900';
  }

  // Open add form
  openAddForm(): void {
    this.isEditing = false;
    this.editingCarId = null;
    this.carForm = this.emptyCarForm();
    this.errorMessage = '';
    this.message = '';
    this.showForm = true;
  }

  // Open edit form
  editCar(car: Car): void {
    this.isEditing = true;
    this.editingCarId = car.id;

    this.carForm = {
      brand: car.brand,
      model: car.model,
      variant: car.variant || '',
      fuel_type: car.fuel_type || 'Petrol',
      transmission: car.transmission || 'Manual',
      color: car.color || '',
      manufacturing_year: Number(car.manufacturing_year),
      price: Number(car.price),
      stock_quantity: Number(car.stock_quantity)
    };

    this.errorMessage = '';
    this.message = '';
    this.showForm = true;
  }

  // Close form
  closeForm(): void {
    this.showForm = false;
    this.isEditing = false;
    this.editingCarId = null;
    this.errorMessage = '';
  }

  // Add or update car
  saveCar(): void {

    this.message = '';
    this.errorMessage = '';

    if (!this.carForm.brand.trim()) {
      this.errorMessage = 'Please enter car brand.';
      return;
    }

    if (!this.carForm.model.trim()) {
      this.errorMessage = 'Please enter car model.';
      return;
    }

    if (Number(this.carForm.price) <= 0) {
      this.errorMessage = 'Please enter a valid car price.';
      return;
    }

    if (
      Number(this.carForm.stock_quantity) < 0 ||
      !Number.isInteger(Number(this.carForm.stock_quantity))
    ) {
      this.errorMessage = 'Please enter valid stock quantity.';
      return;
    }

    const carData = {
      ...this.carForm,
      brand: this.carForm.brand.trim(),
      model: this.carForm.model.trim(),
      price: Number(this.carForm.price),
      stock_quantity: Number(this.carForm.stock_quantity),
      manufacturing_year: Number(this.carForm.manufacturing_year)
    };

    this.saving = true;

    const request = this.isEditing && this.editingCarId !== null
      ? this.http.put(
          `${this.apiUrl}/${this.editingCarId}`,
          carData
        )
      : this.http.post(
          this.apiUrl,
          carData
        );

    request.subscribe({
      next: (response: any) => {
        this.message =
          response?.message ||
          (this.isEditing
            ? 'Car updated successfully.'
            : 'Car added successfully.');

        this.saving = false;
        this.closeForm();
        this.loadCars();
      },
      error: (error) => {
        console.error('Car saving error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to save car. Please try again.';

        this.saving = false;
      }
    });
  }

  // Delete car
  deleteCar(car: Car): void {

    const confirmed = window.confirm(
      `Are you sure you want to delete ${car.brand} ${car.model}?`
    );

    if (!confirmed) {
      return;
    }

    this.message = '';
    this.errorMessage = '';

    this.http.delete(`${this.apiUrl}/${car.id}`).subscribe({
      next: (response: any) => {
        this.message =
          response?.message || 'Car deleted successfully.';

        this.loadCars();
      },
      error: (error) => {
        console.error('Car delete error:', error);

        this.errorMessage =
          error.error?.message ||
          'Unable to delete car. Please try again.';
      }
    });
  }
}
