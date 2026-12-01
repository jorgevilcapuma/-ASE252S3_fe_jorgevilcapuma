import { Routes } from '@angular/router';
import { PersonListComponent } from './components/person-list/person-list.component';
import { PersonFormComponent } from './components/person-form/person-form.component';

export const routes: Routes = [
  { path: '', redirectTo: 'personas', pathMatch: 'full' },
  { path: 'personas', component: PersonListComponent, title: 'Personas' },
  { path: 'personas/nueva', component: PersonFormComponent, title: 'Nueva persona' },
  { path: 'personas/:id/editar', component: PersonFormComponent, title: 'Editar persona' },
  { path: '**', redirectTo: 'personas' }
];
