import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PersonService } from '../../services/person.service';
import { Person } from '../../models/person.model';

type Tab = 'active' | 'deleted';

@Component({
  selector: 'app-person-list',
  imports: [RouterLink],
  templateUrl: './person-list.component.html',
  styleUrl: './person-list.component.css'
})
export class PersonListComponent implements OnInit {
  private personService = inject(PersonService);

  readonly pageSize = 5;

  persons = signal<Person[]>([]);
  tab = signal<Tab>('active');
  search = signal('');
  page = signal(1);
  loading = signal(false);
  busy = signal(false);
  toast = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  confirmTarget = signal<Person | null>(null);

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.persons();
    return this.persons().filter(p =>
      [p.name, p.document, p.phoneNumber, p.address]
        .some(v => (v ?? '').toLowerCase().includes(q)));
  });
  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  paged = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  rangeStart = computed(() => this.filtered().length === 0 ? 0 : (this.page() - 1) * this.pageSize + 1);
  rangeEnd = computed(() => Math.min(this.page() * this.pageSize, this.filtered().length));

  ngOnInit(): void {
    this.load();
  }

  /** Lista los registros desde la base de datos (activos = 1, eliminados = 0). */
  load(): void {
    this.loading.set(true);
    this.personService.findAll(this.tab() === 'active' ? 1 : 0).subscribe({
      next: data => {
        this.persons.set(data.sort((a, b) => (a.personId ?? 0) - (b.personId ?? 0)));
        if (this.page() > this.totalPages()) this.page.set(this.totalPages());
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.persons.set([]);
        this.notify('error', this.errorMessage(err, 'No se pudo cargar la lista. ¿Está encendido el backend?'));
      }
    });
  }

  changeTab(tab: Tab): void {
    if (this.tab() === tab) return;
    this.tab.set(tab);
    this.page.set(1);
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  askDelete(person: Person): void {
    this.confirmTarget.set(person);
  }

  /** Eliminación lógica: el backend cambia status a 0. */
  confirmDelete(): void {
    const person = this.confirmTarget();
    if (!person?.personId) return;
    this.confirmTarget.set(null);
    this.personService.delete(person.personId).subscribe({
      next: () => { this.notify('success', `"${person.name}" fue eliminado`); this.load(); },
      error: err => this.notify('error', this.errorMessage(err, 'No se pudo eliminar'))
    });
  }

  /** Restauración lógica: el backend cambia status a 1. */
  restore(person: Person): void {
    if (!person.personId) return;
    this.personService.restore(person.personId).subscribe({
      next: () => { this.notify('success', `"${person.name}" fue restaurado`); this.load(); },
      error: err => this.notify('error', this.errorMessage(err, 'No se pudo restaurar'))
    });
  }

  onImport(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      this.notify('error', 'Solo se permiten archivos .csv o .xlsx');
      return;
    }
    this.busy.set(true);
    this.personService.importFile(file).subscribe({
      next: res => {
        this.busy.set(false);
        this.notify('success', `Importación completada: ${res.imported} registro(s)`);
        this.load();
      },
      error: err => { this.busy.set(false); this.notify('error', this.errorMessage(err, 'Error al importar')); }
    });
  }

  exportPdf(): void {
    this.download(this.personService.exportPdf(), 'reporte-personas.pdf');
  }

  exportExcel(): void {
    this.download(this.personService.exportExcel(), 'reporte-personas.xlsx');
  }

  private download(source: Observable<Blob>, filename: string): void {
    this.busy.set(true);
    source.subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        this.busy.set(false);
        this.notify('success', `Reporte ${filename} generado`);
      },
      error: () => { this.busy.set(false); this.notify('error', 'No se pudo generar el reporte'); }
    });
  }

  private notify(type: 'success' | 'error', text: string): void {
    this.toast.set({ type, text });
    setTimeout(() => this.toast.set(null), 3500);
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    return err?.error?.message || fallback;
  }
}
