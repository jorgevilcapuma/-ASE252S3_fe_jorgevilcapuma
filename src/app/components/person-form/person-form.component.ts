import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PersonService } from '../../services/person.service';
import { Person } from '../../models/person.model';

/** Solo letras (incluye tildes y ñ), espacios, punto, apóstrofo y guion. */
const NAME_PATTERN = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü][A-Za-zÁÉÍÓÚáéíóúÑñÜü\s.'-]*$/;
/** Documento: solo dígitos, entre 8 y 15 (DNI, carné de extranjería, etc.). */
const DOCUMENT_PATTERN = /^\d{8,15}$/;
/** Teléfono: solo dígitos, entre 7 y 15. */
const PHONE_PATTERN = /^\d{7,15}$/;

@Component({
  selector: 'app-person-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './person-form.component.html',
  styleUrl: './person-form.component.css'
})
export class PersonFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private personService = inject(PersonService);
  private router = inject(Router);

  /** Parámetro :id de la ruta (solo en modo edición). */
  id = input<string>();

  saving = signal(false);
  loading = signal(false);
  serverError = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), Validators.pattern(NAME_PATTERN)]],
    document: ['', [Validators.required, Validators.pattern(DOCUMENT_PATTERN)]],
    phoneNumber: ['', [Validators.pattern(PHONE_PATTERN)]],
    address: ['', [Validators.maxLength(100)]]
  });

  get isEdit(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    if (!this.isEdit) return;
    this.loading.set(true);
    this.personService.findById(Number(this.id())).subscribe({
      next: p => {
        this.form.patchValue({
          name: p.name,
          document: p.document,
          phoneNumber: p.phoneNumber ?? '',
          address: p.address ?? ''
        });
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.serverError.set(this.errorMessage(err, 'No se encontró la persona'));
      }
    });
  }

  /** Devuelve true si el campo debe mostrarse en rojo. */
  invalid(field: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[field];
    return c.invalid && (c.touched || c.dirty);
  }

  /** Mensaje de error de cada campo según la validación que falló. */
  message(field: keyof typeof this.form.controls): string {
    const e = this.form.controls[field].errors;
    if (!e) return '';
    if (e['required']) return 'Este campo es obligatorio.';
    if (e['minlength']) return `Debe tener al menos ${e['minlength'].requiredLength} caracteres.`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
    if (e['pattern']) {
      switch (field) {
        case 'name': return 'Solo se permiten letras y espacios.';
        case 'document': return 'Solo números, entre 8 y 15 dígitos.';
        case 'phoneNumber': return 'Solo números, entre 7 y 15 dígitos.';
      }
    }
    return 'Valor no válido.';
  }

  submit(): void {
    this.serverError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const person: Person = {
      name: raw.name.trim().replace(/\s+/g, ' '),
      document: raw.document.trim(),
      phoneNumber: raw.phoneNumber.trim() || null,
      address: raw.address.trim() || null
    };

    this.saving.set(true);
    const request = this.isEdit
      ? this.personService.update(Number(this.id()), person)
      : this.personService.save(person);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/personas']);
      },
      error: err => {
        this.saving.set(false);
        this.serverError.set(this.errorMessage(err, 'No se pudo guardar el registro'));
      }
    });
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    return err?.error?.message || fallback;
  }
}
