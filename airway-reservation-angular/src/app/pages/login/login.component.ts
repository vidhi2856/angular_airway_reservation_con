import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css']
})
export class LoginComponent {
    private auth = inject(AuthService);
    private router = inject(Router);

    email = '';
    password = '';
    roleChoice = 'user'; // UI only, as per React code
    remember = false;
    error = signal('');
    loading = signal(false);

    async handleSubmit() {
        this.error.set('');

        // Instant Client-Side Validation
        if (!this.email || !this.password) {
            this.error.set('Please enter both email and password');
            return;
        }

        this.loading.set(true);
        console.time('LoginRequest');

        try {
            const result = await this.auth.login(this.email, this.password, this.remember);
            console.timeEnd('LoginRequest');

            if (result.success) {
                const user = this.auth.user();
                if (user?.role === 'admin') {
                    await this.router.navigate(['/admin/dashboard']);
                } else {
                    await this.router.navigate(['/']);
                }
            } else {
                this.error.set(result.error || 'Login failed');
            }
        } catch (e: any) {
            console.timeEnd('LoginRequest');
            this.error.set("An unexpected error occurred.");
            console.error('LoginComponent.handleSubmit catch:', e);
        } finally {
            this.loading.set(false);
        }
    }
}
