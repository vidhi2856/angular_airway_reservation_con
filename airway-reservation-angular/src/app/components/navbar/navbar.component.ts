import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
    private auth = inject(AuthService);
    private router = inject(Router);

    menuOpen = signal(false);

    // Expose auth signals
    user = this.auth.user;
    isAuthenticated = this.auth.isAuthenticated;
    isAdmin = this.auth.isAdmin;

    // Track if we are on an admin route
    isAdminRoute = toSignal(
        this.router.events.pipe(
            filter(event => event instanceof NavigationEnd),
            map(() => this.router.url.startsWith('/admin'))
        ),
        { initialValue: false }
    );

    // Also check initial url (optional, but toSignal handles it if we start on admin?) 
    // actually router.url is available immediately? 
    // simple getter might be enough if change detection runs on navigation.
    // But signals are better.

    get isHome() {
        return this.router.url === '/';
    }

    toggleMenu() {
        this.menuOpen.update(v => !v);
    }

    logout() {
        this.auth.logout();
        this.router.navigate(['/']);
    }
}
