import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-create-account',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './create-account.component.html',
    styleUrls: ['./create-account.component.css']
})
export class CreateAccountComponent {
    private auth = inject(AuthService);
    private router = inject(Router);

    form = {
        name: '',
        email: '',
        phone: '',
        password: '',
        terms: false
    };

    roleChoice = 'user';

    loading = false;
    error = '';
    success = '';

    async handleSubmit() {
        this.error = '';
        this.success = '';
        this.loading = true;

        try {
            const payload = {
                name: this.form.name.trim(),
                email: this.form.email.trim(),
                password: this.form.password,
                role: this.roleChoice
                // React matches: name, email, password. Phone is ignored in React logic.
            };

            const result = await this.auth.register(payload);

            if (result.success) {
                this.success = "Account created successfully. Please login.";
                setTimeout(() => this.router.navigate(['/login']), 800);
            } else {
                this.error = result.error || "Registration failed";
            }
        } catch (err: any) {
            this.error = err.message || "Registration failed";
        } finally {
            this.loading = false;
        }
    }
}
