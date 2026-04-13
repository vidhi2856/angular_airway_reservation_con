import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
    selector: 'app-contact-page',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './contact-page.component.html',
    styleUrls: ['./contact-page.component.css']
})
export class ContactPageComponent {
    private api = inject(ApiService);

    formData = {
        name: '',
        email: '',
        subject: '',
        message: ''
    };

    loading = false;
    success = '';
    error = '';

    async handleSubmit() {
        this.loading = true;
        this.error = '';
        this.success = '';

        try {
            const response: any = await this.api.post('/contacts', this.formData);
            this.success = response.message || 'Message sent successfully!';
            this.formData = { name: '', email: '', subject: '', message: '' };
        } catch (e: any) {
            console.error('Contact form error:', e);
            this.error = e.message || 'Error connecting to server. Please try again.';
        } finally {
            this.loading = false;
        }
    }
}
