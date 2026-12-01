import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Person } from '../models/person.model';

@Injectable({ providedIn: 'root' })
export class PersonService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  /** Lista personas; si se envía status filtra activas (1) o eliminadas (0). */
  findAll(status?: number): Observable<Person[]> {
    let params = new HttpParams();
    if (status !== undefined) params = params.set('status', status);
    return this.http.get<Person[]>(this.api, { params });
  }

  findById(id: number): Observable<Person> {
    return this.http.get<Person>(`${this.api}/${id}`);
  }

  save(person: Person): Observable<Person> {
    return this.http.post<Person>(this.api, person);
  }

  update(id: number, person: Person): Observable<Person> {
    return this.http.put<Person>(`${this.api}/${id}`, person);
  }

  /** Eliminación lógica (status = 0). */
  delete(id: number): Observable<Person> {
    return this.http.delete<Person>(`${this.api}/${id}`);
  }

  /** Restauración lógica (status = 1). */
  restore(id: number): Observable<Person> {
    return this.http.patch<Person>(`${this.api}/${id}/restore`, {});
  }

  importFile(file: File): Observable<{ message: string; imported: number }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ message: string; imported: number }>(`${this.api}/import`, form);
  }

  exportPdf(): Observable<Blob> {
    return this.http.get(`${this.api}/export/pdf`, { responseType: 'blob' });
  }

  exportExcel(): Observable<Blob> {
    return this.http.get(`${this.api}/export/excel`, { responseType: 'blob' });
  }
}
