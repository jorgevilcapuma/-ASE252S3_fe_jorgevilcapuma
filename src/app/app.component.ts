import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/personas">
        <span class="brand-mark">P</span> PersonApp
      </a>
      <span class="topbar-tag">CRUD de personas · Angular 19</span>
    </header>
    <main class="page">
      <router-outlet />
    </main>
    <footer class="footer">
      <span class="brand"><span class="brand-mark">P</span> PersonApp</span>
      <span>Spring Boot + SQL Server · Angular 19</span>
    </footer>
  `
})
export class AppComponent {}
