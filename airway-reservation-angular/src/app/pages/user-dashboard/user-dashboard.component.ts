import { Component, inject, OnInit, Input, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
    selector: 'app-user-dashboard',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './user-dashboard.component.html',
    styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
    auth = inject(AuthService);
    private api = inject(ApiService);
    private router = inject(Router);
    private route = inject(ActivatedRoute);
    private cdr = inject(ChangeDetectorRef);

    @Input() mode: string = ''; // Can be injected via router binding or data

    bookings: any[] = [];
    paymentsByBooking: { [key: string]: any[] } = {};
    messages: any[] = [];
    bookingsLoading = false;
    profileLoading = false;
    passwordLoading = false;
    messagesLoading = false;
    message = '';
    error = '';

    profileData = {
        name: '',
        email: '',
        phone: '',
        address: ''
    };

    pwdForm = {
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    };

    optimisticPaid = new Set<string>();

    ngOnInit() {
        // Check route data for mode if not passed as Input
        this.route.data.subscribe(data => {
            if (data['mode']) {
                this.mode = data['mode'];
            }

            const user = this.auth.user();
            if (user) {
                this.profileData = {
                    name: user.name || '',
                    email: user.email || '',
                    phone: user.phone || '',
                    address: user.address || ''
                };
                if (this.mode === 'bookings') {
                    this.loadBookings();
                } else if (this.mode === 'messages') {
                    this.loadMessages();
                }
            } else {
                this.router.navigate(['/login']);
            }
        });

        // Handle router state for messages (e.g. from payment)
        const nav = this.router.getCurrentNavigation(); // This only works in constructor usually? 
        // In ngOnInit, we can try to access history state if router params are gone.
        // However, Angular doesn't clear history.state automatically.
        const state = history.state;
        if (state?.paymentSuccess) {
            const tx = state.transactionId ? ` Transaction ID: ${state.transactionId}` : '';
            this.message = `Payment successful!${tx}`;
            setTimeout(() => this.message = '', 5000);
            // Clear state? In Angular tricky without navigation
        }
    }

    logout() {
        this.auth.logout();
    }

    // Summary Card Getters
    get totalBookings(): number {
        return this.bookings.length;
    }
    get confirmedBookings(): number {
        return this.bookings.filter(b => b.status === 'confirmed').length;
    }
    get cancelledBookings(): number {
        return this.bookings.filter(b => b.status === 'cancelled').length;
    }
    get paidBookings(): number {
        return this.bookings.filter(b => b.paymentStatus === 'paid').length;
    }

    async handleCancelBooking(booking: any) {
        if (booking.status === 'cancelled') return;

        // Show native prompt
        const reason = window.prompt("Enter reason for cancellation (Required):", "");
        if (reason === null) return; // user clicked Cancel
        if (!reason.trim()) {
            this.error = "Cancellation reason is required.";
            return;
        }

        try {
            this.bookingsLoading = true;
            this.error = '';

            // Call the new cancel endpoint
            await this.api.put(`/bookings/${booking._id}/cancel`, { cancelReason: reason });

            this.message = "Booking cancelled successfully.";
            setTimeout(() => this.message = "", 4000);

            await this.loadBookings();
        } catch (e: any) {
            console.error('Cancellation error', e);
            this.error = e.message || 'Failed to cancel booking.';
        } finally {
            this.bookingsLoading = false;
        }
    }

    async loadBookings() { // Renamed from fetchBookings
        try {
            this.bookingsLoading = true;
            this.error = '';
            // Headers handled via auth token check? 
            // Use explicit headers as we did in BookingComponent to be safe
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const response: any = await this.api.get('/bookings/my-bookings', { headers });

            // Handle different API wrapper formats
            if (Array.isArray(response)) {
                this.bookings = response;
            } else if (response && Array.isArray(response.data)) {
                this.bookings = response.data;
            } else if (response && Array.isArray(response.items)) {
                this.bookings = response.items;
            } else {
                this.bookings = [];
                console.warn('Unexpected API response format for bookings', response);
            }
        } catch (error: any) {
            console.error('Error fetching bookings:', error);
            this.error = error.message || 'Failed to load bookings. Please try again.';
        } finally {
            this.bookingsLoading = false;
            this.cdr.detectChanges();
        }
    }

    async loadMessages() {
        try {
            this.messagesLoading = true;
            this.error = '';

            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const response: any = await this.api.get('/contacts/my-messages', { headers });

            if (Array.isArray(response)) {
                this.messages = response;
            } else if (response && Array.isArray(response.data)) {
                this.messages = response.data;
            } else if (response && Array.isArray(response.items)) {
                this.messages = response.items;
            } else {
                this.messages = [];
            }
        } catch (error: any) {
            console.error('Error fetching messages:', error);
            this.error = error.message || 'Failed to load messages. Please try again.';
        } finally {
            this.messagesLoading = false;
            this.cdr.detectChanges();
        }
    }

    async handleProfileUpdate() {
        this.profileLoading = true;
        // Optimistic UI: Update immediately
        const originalProfile = { ...this.profileData }; // Backup for rollback
        this.message = 'Profile updated successfully!';

        // Clear message after delay
        setTimeout(() => {
            if (this.message === 'Profile updated successfully!') {
                this.message = '';
            }
        }, 3000);

        try {
            // Background Sync
            const res = await this.auth.updateProfile(this.profileData);
            if (!res.success) {
                throw new Error(res.error || 'Failed to update profile');
            }
        } catch (error: any) {
            // Rollback on error
            console.error('Profile update failed', error);
            this.profileData = originalProfile;
            this.message = 'Error updating profile: ' + (error.message || 'Unknown error');
        } finally {
            this.profileLoading = false;
        }
    }

    async handleChangePassword() {
        if (this.pwdForm.newPassword !== this.pwdForm.confirmPassword) {
            this.message = 'New password and confirm do not match';
            setTimeout(() => this.message = '', 3000);
            return;
        }

        this.passwordLoading = true;
        // Optimistic UI
        this.message = 'Password updated successfully';
        const formBackup = { ...this.pwdForm };
        // Reset form immediately
        this.pwdForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            await this.api.put('/users/change-password', {
                currentPassword: formBackup.currentPassword,
                newPassword: formBackup.newPassword
            }, { headers });

        } catch (error: any) {
            this.message = error.message || 'Error updating password';
            // Restore form on error
            this.pwdForm = formBackup;
        } finally {
            this.passwordLoading = false;
            setTimeout(() => this.message = '', 4000);
        }
    }

    handlePayment(booking: any) {
        this.router.navigate(['/pay', booking._id]);
    }

    async loadPaymentDetails(bookingId: string) {
        if (this.paymentsByBooking[bookingId]) return;

        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            const data: any = await this.api.get(`/payments?bookingId=${bookingId}`, { headers });

            this.paymentsByBooking[bookingId] = Array.isArray(data) ? data : [data];
        } catch (error) {
            console.error('Failed to load payment details', error);
        }
    }

    getStatusBadgeClass(status: string): string {
        const statusClasses: any = {
            confirmed: "status-confirmed",
            pending: "status-pending",
            cancelled: "status-cancelled",
            paid: "status-paid",
            unpaid: "status-unpaid",
            refunded: "status-refunded",
        };
        return statusClasses[status] || "";
    }

    getStatusLabel(status: string): string {
        const code = String(status || "").toLowerCase();
        if (code === "paid") return "SUCCESS";
        if (code === "unpaid") return "PENDING";
        return (status || "").toString();
    }

    viewTicket(booking: any, autoDownload = false, paymentStatus = "paid") {
        const flight = booking.flight || {};
        const date = booking.flight?.departureTime ? new Date(booking.flight.departureTime) : null;
        const isPaid = String(paymentStatus).toLowerCase() === "paid";
        const statusText = isPaid ? "Confirmed & Paid" : "Payment Pending";
        const statusColors = isPaid ? { bg: "#e6ffed", fg: "#0a7f2e" } : { bg: "#ffecec", fg: "#b10e0e" };

        const html = `
      <html>
      <head>
        <title>Ticket #${booking._id.slice(-6)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #222; }
          .ticket { border: 1px solid #ddd; border-radius: 8px; padding: 24px; max-width: 800px; margin: 0 auto; }
          .header { display:flex; justify-content: space-between; align-items:center; margin-bottom: 16px; }
          .title { font-size: 20px; font-weight: 700; }
          .meta { color:#555; }
          .section { margin-top: 16px; }
          table { width:100%; border-collapse: collapse; }
          th, td { text-align: left; padding: 8px; }
          tr:nth-child(even) { background: #fafafa; }
          .badge { display:inline-block; padding: 4px 8px; border-radius: 999px; font-weight:600; font-size: 12px; background: ${statusColors.bg}; color: ${statusColors.fg}; }
          .print { margin-top: 16px; }
          .controls { margin-top: 16px; display: ${autoDownload ? "none" : "block"}; }
          .btn { padding: 8px 12px; background: #2563eb; color: #fff; border:none; border-radius: 6px; cursor:pointer; }
          .note { margin-top: 12px; font-size: 12px; color: ${isPaid ? "#555" : "#b10e0e"}; }
        </style>
      </head>
      <body>
        <div class="ticket">
          <div class="header">
            <div class="title">Boarding Pass</div>
            <div class="meta">Ticket #${booking._id.slice(-6)}</div>
          </div>
          <div class="section">
            <table>
              <tr><th>Passenger</th><td>${this.auth.user()?.name || ""}</td></tr>
              <tr><th>Flight</th><td>${flight.flightNumber || "—"}</td></tr>
              <tr><th>Route</th><td>${flight.origin || "—"} → ${flight.destination || "—"}</td></tr>
              <tr><th>Departure</th><td>${date ? date.toLocaleString() : "—"}</td></tr>
              <tr><th>Seats</th><td>${booking.seats || "—"}</td></tr>
              <tr><th>Total ${isPaid ? "Paid" : "Due"}</th><td>$${booking.totalPrice || 0}</td></tr>
              <tr><th>Status</th><td><span class="badge">${statusText}</span></td></tr>
            </table>
            ${isPaid ? "" : '<div class="note">This ticket is provisional and not valid for travel until payment is completed.</div>'}
          </div>
          <div class="print">
            <small>Presented by RVM Airways • This is your e-ticket. Keep a copy for your records.</small>
          </div>
          <div class="controls">
            <button class="btn" onclick="window.print()">Print / Save PDF</button>
          </div>
        </div>
        ${autoDownload ? "<script>window.onload = () => window.print();</script>" : ""}
      </body>
      </html>
      `;

        const w = window.open("", "_blank");
        if (!w) {
            alert("Please allow popups to view tickets.");
            return;
        }
        w.document.write(html);
        w.document.close();
    }
}
