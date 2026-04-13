import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-payment-modal',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './payment-modal.component.html',
    styleUrls: ['./payment-modal.component.css']
})
export class PaymentModalComponent {
    @Input() booking: any; // Input booking details
    @Output() close = new EventEmitter<void>();
    @Output() paymentSuccess = new EventEmitter<any>();

    private api = inject(ApiService);
    private auth = inject(AuthService);

    paymentData = {
        paymentMethod: 'credit_card',
        cardNumber: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: '',
        cardholderName: '',
        billingAddress: {
            name: '',
            email: '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
            country: 'USA'
        }
    };

    loading = false;
    error = '';

    expiryMonths = Array.from({ length: 12 }, (_, i) => i + 1);
    expiryYears = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i);

    digitsOnly(s: string) {
        return (s || '').replace(/\D/g, '');
    }

    handleInputChange(e: any, field: string = '') {
        // In Angular handled via ngModel usually, but matching React structure if needed.
        // We will use ngModel in template directly.
    }

    formatCardNumber(value: string) {
        return value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
    }

    onCardNumberChange(value: string) {
        const formatted = this.formatCardNumber(value);
        if (this.digitsOnly(formatted).length <= 16) {
            this.paymentData.cardNumber = formatted;
        }
    }

    validatePayment() {
        const number = this.digitsOnly(this.paymentData.cardNumber);
        const month = Number(this.paymentData.expiryMonth);
        const year = Number(this.paymentData.expiryYear);
        const cvv = this.digitsOnly(this.paymentData.cvv);

        if (number.length !== 16) return 'Please enter a valid 16-digit card number.';
        if (!(month >= 1 && month <= 12)) return 'Please select a valid expiry month.';
        if (!(year >= new Date().getFullYear())) return 'Please select a valid expiry year.';
        if (!(cvv.length === 3 || cvv.length === 4)) return 'Please enter a valid CVV (3-4 digits).';
        if (!this.paymentData.cardholderName.trim()) return 'Please enter the cardholder name.';
        return '';
    }

    async handleSubmit() {
        this.loading = true;
        this.error = '';

        const validationMessage = this.validatePayment();
        if (validationMessage) {
            this.error = validationMessage;
            this.loading = false;
            return;
        }

        try {
      const token = this.auth.token();
      if (!token) { // Ensure user is authenticated before calling protected /payments endpoint
                this.error = 'You must be logged in to complete payment.';
                this.loading = false;
                return;
            }

      const headers = { 'Authorization': `Bearer ${token}` };

            const payload = {
                bookingId: this.booking._id || this.booking.id,
                amount: Number(this.booking.totalPrice) || 0,
                paymentMethod: this.paymentData.paymentMethod,
                cardDetails: {
                    cardNumber: this.digitsOnly(this.paymentData.cardNumber),
                    expiryMonth: Number(this.paymentData.expiryMonth),
                    expiryYear: Number(this.paymentData.expiryYear),
                    cvv: this.digitsOnly(this.paymentData.cvv),
                    cardholderName: this.paymentData.cardholderName,
                    brand: 'visa'
                },
                billingAddress: this.paymentData.billingAddress
            };

      const result: any = await this.api.post('/payments', payload, { headers });
            this.paymentSuccess.emit(result);

        } catch (err: any) {
            console.error('Payment error:', err);
            this.error = err.message || 'Payment could not be completed. Please try again.';
        } finally {
            this.loading = false;
        }
    }
}
