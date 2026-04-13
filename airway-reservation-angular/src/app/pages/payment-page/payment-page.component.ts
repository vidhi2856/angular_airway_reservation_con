import { Component, inject, OnInit, OnDestroy, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
    selector: 'app-payment-page',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './payment-page.component.html',
    styleUrls: ['./payment-page.component.css']
})
export class PaymentPageComponent implements OnInit, OnDestroy {
    auth = inject(AuthService);
    private api = inject(ApiService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private cdr = inject(ChangeDetectorRef);

    bookingId: string | null = null;
    activeTab = 'card';
    loading = false;
    error = '';
    message = '';
    booking: any = null;
    status = 'unpaid';
    justPaid = false;

    card = {
        name: '',
        number: '',
        expiry: '',
        cvv: ''
    };
    saveCard = false;
    upiId = '';
    bankRef = '';

    private pollInterval: any = null;

    ngOnInit() {
        this.route.paramMap.subscribe(params => {
            this.bookingId = params.get('bookingId');
            if (this.bookingId) {
                this.loadBooking();
                this.startPolling();
            }
        });
    }

    ngOnDestroy() {
        if (this.pollInterval) clearInterval(this.pollInterval);
    }

    get amount(): number {
        return Number(this.booking?.totalPrice) || 0;
    }

    async loadBooking() {
        this.error = '';
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            let data: any;
            try {
                data = await this.api.get(`/bookings/${this.bookingId}`, { headers });
            } catch (e) {
                // Fallback
                const list: any[] = await this.api.get('/bookings', { headers });
                data = list.find(b => b._id === this.bookingId || b.id === this.bookingId);
                if (!data) throw new Error('Booking not found');
            }

            this.booking = data;
            this.status = data?.paymentStatus || 'unpaid';
        } catch (e) {
            this.error = 'Could not load booking details.';
        }
    }

    startPolling() {
        this.pollInterval = setInterval(async () => {
            if (!this.bookingId || String(this.status).toLowerCase() === 'paid') return;
            try {
                const token = this.auth.token();
                const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
                const data: any = await this.api.get(`/bookings/${this.bookingId}`, { headers });
                this.booking = data;
                this.status = data?.paymentStatus || 'unpaid';
            } catch (e) { }
        }, 3000);
    }

    formatCardNumber(val: string) {
        this.card.number = val.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
    }

    digitsOnly(s: string) {
        return (s || '').replace(/\D/g, '');
    }

    validateCard() {
        const number = this.digitsOnly(this.card.number);
        const [mm, yy] = (this.card.expiry || '').split('/');
        const month = Number(mm);
        const year = Number(yy?.length === 2 ? `20${yy}` : yy);

        if (!this.card.name.trim()) return 'Please enter cardholder name';
        if (number.length !== 16) return 'Please enter a valid 16-digit card number';
        if (!(month >= 1 && month <= 12)) return 'Please enter a valid month (MM)';
        if (!year || year < new Date().getFullYear()) return 'Please enter a valid year (YY)';
        if (![3, 4].includes(this.digitsOnly(this.card.cvv).length)) return 'Please enter a valid CVV';
        return '';
    }

    async handlePay() {
        if (!this.auth.token()) {
            this.router.navigate(['/login']);
            return;
        }

        this.loading = true;
        this.error = '';
        this.message = '';

        try {
            let payload: any = {
                bookingId: this.booking?._id || this.bookingId,
                amount: this.amount,
                paymentMethod: this.activeTab === 'card' ? 'credit_card' : (this.activeTab === 'upi' ? 'upi' : 'bank_transfer'),
                billingAddress: { country: 'IN' }
            };

            if (this.activeTab === 'card') {
                const err = this.validateCard();
                if (err) {
                    this.error = err;
                    this.loading = false;
                    this.cdr.detectChanges(); // Explicitly detect changes on error
                    return;
                }
                const [mm, yy] = this.card.expiry.split('/');
                payload.cardDetails = {
                    cardNumber: this.digitsOnly(this.card.number),
                    brand: 'visa',
                    expiryMonth: Number(mm),
                    expiryYear: Number(yy?.length === 2 ? `20${yy}` : yy),
                    cvv: this.digitsOnly(this.card.cvv),
                    cardholderName: this.card.name
                };
            } else if (this.activeTab === 'upi') {
                if (!this.upiId || !/^[\w.-]+@[\w.-]+$/.test(this.upiId)) {
                    this.error = 'Enter a valid UPI ID, e.g., username@upi';
                    this.loading = false;
                    this.cdr.detectChanges(); // Explicitly detect changes on error
                    return;
                }
                payload.cardDetails = { cardNumber: '4111111111111111', brand: 'visa', expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: '123', cardholderName: 'UPI Demo' };
            } else {
                if (!this.bankRef.trim()) {
                    this.error = 'Enter a bank reference number';
                    this.loading = false;
                    this.cdr.detectChanges(); // Explicitly detect changes on error
                    return;
                }
                payload.cardDetails = { cardNumber: '4111111111111111', brand: 'visa', expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: '123', cardholderName: 'Bank Transfer Demo' };
            }

            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const res: any = await this.api.post('/payments', payload, { headers });

            // ApiService post returns data if success, throws if not
            const data = res; // Assuming success if no throw

            this.message = `Payment successful. Transaction: ${data?.payment?.transactionId || ''}. You can view your ticket in My Bookings.`;
            this.status = 'paid';

            // Refresh booking to reflect paid state
            try {
                // Re-fetch booking
                const r: any = await this.api.get(`/bookings/${this.booking?._id || this.bookingId}`, { headers });
                this.booking = r;
            } catch (e) { }

            this.justPaid = true;
            if (this.booking) {
                this.booking.paymentStatus = 'paid';
            }

            // Explicitly disable loading on success
            this.loading = false;
            this.cdr.detectChanges(); // Explicitly detect changes on success

        } catch (e: any) {
            console.error('Payment error', e);
            this.error = e.message || 'Payment could not be completed.';
            this.loading = false;
            this.cdr.detectChanges(); // Explicitly detect changes on error
        }
    }

    openTicket(autoDownload = false) {
        if (!this.booking) return;
        const w = window.open('', '_blank');
        if (!w) { alert('Please allow popups to view tickets.'); return; }
        const isPaid = String(this.booking.paymentStatus || '').toLowerCase() === 'paid';

        // Using inline style from React code
        const html = `
      <html>
      <head><title>Ticket #${String(this.booking._id || '').slice(-6)}</title></head>
      <body>
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width:800px; margin:0 auto; border:1px solid #ddd; border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div style="font-weight:700; font-size:20px;">Boarding Pass</div>
            <div style="color:#555;">Ticket #${String(this.booking._id || '').slice(-6)}</div>
          </div>
          <table style="width:100%; border-collapse:collapse;">
            <tr><th style="text-align:left; padding:8px;">Flight</th><td style="padding:8px;">${this.booking?.flight?.flightNumber || '-'}</td></tr>
            <tr><th style="text-align:left; padding:8px;">Route</th><td style="padding:8px;">${this.booking?.flight?.origin || '-'} → ${this.booking?.flight?.destination || '-'}</td></tr>
            <tr><th style="text-align:left; padding:8px;">Departure</th><td style="padding:8px;">${this.booking?.flight?.departureTime ? new Date(this.booking.flight.departureTime).toLocaleString() : '-'}</td></tr>
            <tr><th style="text-align:left; padding:8px;">Seats</th><td style="padding:8px;">${this.booking?.seats || '-'}</td></tr>
            <tr><th style="text-align:left; padding:8px;">Total ${isPaid ? 'Paid' : 'Due'}</th><td style="padding:8px;">$${this.booking?.totalPrice || 0}</td></tr>
            <tr><th style="text-align:left; padding:8px;">Status</th><td style="padding:8px;">${isPaid ? '<span style="background:#e6ffed;color:#0a7f2e;padding:4px 8px;border-radius:999px;font-weight:600;font-size:12px;">Confirmed & Paid</span>' : '<span style="background:#ffecec;color:#b10e0e;padding:4px 8px;border-radius:999px;font-weight:600;font-size:12px;">Payment Pending</span>'}</td></tr>
          </table>
          ${isPaid ? '' : '<div style="margin-top:10px;color:#b10e0e;font-size:12px;">This ticket is provisional and not valid until payment is completed.</div>'}
          ${autoDownload ? '' : '<div style="margin-top:12px;"><button onclick="window.print()" style="padding:8px 12px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;">Print / Save PDF</button></div>'}
        </div>
        ${autoDownload ? '<script>window.onload = () => window.print();</script>' : ''}
      </body>
      </html>`;
        w.document.write(html);
        w.document.close();
    }

    goToMyBookings() {
        // Pass state via router
        // create state object
        const state = { focusBookingId: this.booking?._id || this.bookingId, expectPaid: String(this.status).toLowerCase() === 'paid' };
        this.router.navigate(['/my-bookings'], { state });
    }

    getStatusClass(status: string) {
        return String(status).toLowerCase() === 'paid' ? 'paid' : 'pending';
    }
}
