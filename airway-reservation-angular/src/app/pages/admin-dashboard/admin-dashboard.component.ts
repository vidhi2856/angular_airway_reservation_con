import { Component, inject, OnInit, OnDestroy, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './admin-dashboard.component.html',
    styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
    auth = inject(AuthService);
    private api = inject(ApiService);
    private router = inject(Router);
    private cdr = inject(ChangeDetectorRef);

    activeTab = 'profile';
    users: any[] = [];
    flights: any[] = [];
    bookings: any[] = [];
    contacts: any[] = [];
    payments: any[] = [];
    destinations: any[] = []; // New

    refundLoadingId: string | null = null;
    captureLoadingId: string | null = null;
    initialLoading = true;
    loading = false;
    message = '';

    showModal = false;
    modalType = '';
    selectedItem: any = null;
    modalError = '';

    replyMessage = '';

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

    userForm = {
        name: '',
        email: '',
        password: '',
        role: 'user',
        isActive: true
    };

    flightForm = {
        flightNumber: '',
        origin: '',
        destination: '',
        departureTime: '',
        arrivalTime: '',
        price: '',
        seatsAvailable: ''
    };

    bookingForm = {
        seats: '',
        status: 'confirmed'
    };

    destinationForm = {
        city: '',
        country: '',
        image: '',
        description: '',
        price: ''
    };

    // To avoid synthetic pending rows flicker
    suppressPendingFor = new Set<string>();

    private intervals: any[] = [];

    ngOnInit() {
        const user = this.auth.user();

        // Redirect non-admin
        if (user && user.role !== 'admin') {
            this.router.navigate(['/']);
            return;
        }

        if (user) {
            this.profileData = {
                name: user.name || '',
                email: user.email || '',
                phone: user.phone || '',
                address: user.address || ''
            };
        }

        this.fetchOverviewData();
        // Removed aggressive polling to improve performance
    }

    ngOnDestroy() {
        // Clean up any remaining intervals if re-introduced
        this.intervals.forEach(id => clearInterval(id));
    }

    setActiveTab(tab: string) {
        this.activeTab = tab;
        if (tab === 'profile') this.fetchProfile();
        else if (tab === 'users') this.fetchUsers();
        else if (tab === 'flights') this.fetchFlights();
        else if (tab === 'bookings') this.fetchBookings();
        else if (tab === 'contacts') this.fetchContacts();
        else if (tab === 'payments') this.fetchAdminPayments();
        else if (tab === 'destinations') this.fetchDestinations();
    }

    // Fetch methods
    async fetchOverviewData() {
        this.initialLoading = true;
        try {
            await Promise.all([
                this.fetchUsers(),
                this.fetchFlights(),
                this.fetchBookings(),
                this.fetchContacts(),
                this.fetchAdminPayments(),
                this.fetchDestinations(),
                this.fetchProfile()
            ]);
        } catch (error) {
            console.error('Error fetching admin overview data', error);
        } finally {
            this.initialLoading = false;
            this.cdr.detectChanges();
        }
    }

    async fetchDestinations() {
        try {
            const data: any = await this.api.get('/destinations');
            this.destinations = Array.isArray(data) ? data : (data?.items || data?.data || []);
        } catch (error) {
            console.error(error);
            this.destinations = [];
        }
    }


    async fetchUsers() {
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            this.users = await this.api.get<any[]>('/users', { headers });
        } catch (error) { console.error(error); }
    }

    async fetchFlights() {
        try {
            this.flights = await this.api.get<any[]>('/flights');
        } catch (error) { console.error(error); }
    }

    async fetchBookings() {
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            this.bookings = await this.api.get<any[]>('/bookings', { headers });
        } catch (error) { console.error(error); }
    }

    async fetchContacts() {
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            this.contacts = await this.api.get<any[]>('/contacts', { headers });
        } catch (error) { console.error(error); }
    }

    async fetchAdminPayments() {
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            let data: any;
            try {
                data = await this.api.get('/payments/admin/all', { headers });
            } catch (e) {
                data = await this.api.get('/payments', { headers });
            }

            this.payments = Array.isArray(data) ? data : (data?.items || []);
        } catch (error) { console.error(error); this.payments = []; }
    }

    async fetchProfile() {
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            const data: any = await this.api.get('/users/profile', { headers });
            this.profileData = {
                name: data.name || '',
                email: data.email || '',
                phone: data.phone || '',
                address: data.address || ''
            };
        } catch (error) { console.error(error); }
    }

    handleLogout() {
        this.auth.logout();
        this.router.navigate(['/']);
    }

    // Refund Logic
    async handleRefund(paymentId: string) {
        const reason = window.prompt("Enter refund reason (optional):", "Admin refund");
        if (reason === null) return; // Cancelled

        const originalPayments = [...this.payments];
        const originalBookings = [...this.bookings];

        // Optimistic Update: Find payment and mark as refunded
        const pIdx = this.payments.findIndex(p => p._id === paymentId);
        let bookingId: string | null = null;
        if (pIdx !== -1) {
            const p = { ...this.payments[pIdx], status: 'refunded' };
            this.payments[pIdx] = p;
            bookingId = typeof p.bookingId === 'object' ? p.bookingId._id : p.bookingId;
        }

        // Also update booking status if linked
        if (bookingId) {
            const bIdx = this.bookings.findIndex(b => b._id === bookingId);
            if (bIdx !== -1) {
                this.bookings[bIdx] = { ...this.bookings[bIdx], paymentStatus: 'refunded' };
            }
        }

        this.message = "Payment refunded successfully";

        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            await this.api.post(`/payments/${paymentId}/refund`, { refundReason: reason || "Admin refund" }, { headers });

            // Sync to be sure
            // this.fetchAdminPayments();
            // this.fetchBookings();
        } catch (e: any) {
            this.message = `Error: ${e.message}`;
            // Rollback
            this.payments = originalPayments;
            this.bookings = originalBookings;
        }
    }

    async handleRefundBooking(bookingId: string) {
        const reason = window.prompt("Enter refund reason (optional):", "Admin refund");
        if (reason === null) return;

        // We can't easily be optimistic here without knowing WHICH payment to refund if we don't have it handy.
        // But we can try finding it from the payments list if loaded.
        // For safety and complexity, we might keep this one loading BUT make the UX better?
        // Or we try to find the payment first (synchronously if possible or via quick lookup).
        // The original code fetches payments first. 
        // Let's keep the fetch but make the refund action distinct.
        // Actually, user wants "no loading".
        // Let's optimistic update the booking STATUS first, then do the work.

        const originalBookings = [...this.bookings];
        const bIdx = this.bookings.findIndex(b => b._id === bookingId);
        if (bIdx !== -1) {
            this.bookings[bIdx] = { ...this.bookings[bIdx], paymentStatus: 'refunded' };
        }
        this.message = "Booking refunded successfully";

        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const payments: any[] = await this.api.get(`/payments?bookingId=${bookingId}`, { headers });
            const completedPayment = payments.find(p => p.status === 'completed');

            if (completedPayment) {
                await this.api.post(`/payments/${completedPayment._id}/refund`, { refundReason: reason || "Admin refund" }, { headers });
                // Success confirmed
                this.fetchAdminPayments(); // Background refresh
            } else {
                this.message = "No completed payment found for this booking";
                this.bookings = originalBookings; // Revert
            }
        } catch (e: any) {
            this.message = `Error: ${e.message}`;
            this.bookings = originalBookings; // Revert
        }
    }

    async handleMarkSuccess(item: any) {
        // Validation and duplication check
        const booking = item.bookingId;
        if (!booking?._id) return;

        const existing = this.payments.find(p => p.bookingId?._id === booking._id && (p.status === 'completed' || p.status === 'paid'));
        if (existing) {
            this.message = "This booking already has a completed payment.";
            setTimeout(() => this.message = "", 4000);
            return;
        }

        // Snapshot
        const originalPayments = [...this.payments];
        const originalBookings = [...this.bookings];

        // Optimistic Update
        // 1. Update Payment status in list
        const pIdx = this.payments.findIndex(p => p._id === item._id);
        if (pIdx !== -1) {
            this.payments[pIdx] = { ...this.payments[pIdx], status: 'completed' };
        }
        // 2. Update Booking payment status
        const bIdx = this.bookings.findIndex(b => b._id === booking._id);
        if (bIdx !== -1) {
            this.bookings[bIdx] = { ...this.bookings[bIdx], paymentStatus: 'paid' };
        }

        this.message = "Payment captured successfully";

        // Prevent pending flicker logic remains useful but less critical if we update state directly
        this.suppressPendingFor.add(String(booking._id));
        setTimeout(() => this.suppressPendingFor.delete(String(booking._id)), 20000);

        try {
            const year = new Date().getFullYear() + 2;
            const payload = {
                bookingId: booking._id,
                amount: booking.totalPrice || item.amount || 0,
                paymentMethod: "credit_card",
                cardDetails: {
                    cardNumber: "4111111111111111",
                    brand: "visa",
                    expiryMonth: 12,
                    expiryYear: year,
                    cvv: "123",
                    cardholderName: "Admin Capture",
                },
                billingAddress: {
                    name: booking.user?.name || "Admin Capture",
                    email: booking.user?.email || "admin@example.com",
                    address: "1 Admin Way",
                    city: "Admin City",
                    state: "CA",
                    zipCode: "90001",
                    country: "USA",
                },
            };

            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            await this.api.post('/payments', payload, { headers });

            // Background Refresh to be sure
            // this.fetchAdminPayments();
            // this.fetchBookings();

        } catch (e: any) {
            this.message = `Error: ${e.message}`;
            // Rollback
            this.payments = originalPayments;
            this.bookings = originalBookings;
        } finally {
            setTimeout(() => this.message = "", 3000);
        }
    }

    // Profile Update
    async handleProfileUpdate() {
        this.loading = true;
        try {
            const res = await this.auth.updateProfile(this.profileData);
            if (res.success) this.message = "Profile updated successfully";
            else this.message = res.error || "Failed to update profile";
        } catch (e) {
            this.message = "Error updating profile";
        } finally {
            this.loading = false;
            setTimeout(() => this.message = "", 3000);
        }
    }

    async handleChangePassword() {
        if (this.pwdForm.newPassword !== this.pwdForm.confirmPassword) {
            this.message = "New password and confirm do not match";
            return;
        }

        // Optimistic: Assume success
        this.message = "Password updated successfully";
        const formBackup = { ...this.pwdForm };
        this.pwdForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            await this.api.put('/users/change-password', {
                currentPassword: formBackup.currentPassword,
                newPassword: formBackup.newPassword
            }, { headers });

        } catch (e: any) {
            this.message = e.message || "Error updating password";
            this.pwdForm = formBackup; // Restore form on error so they can retry
        } finally {
            setTimeout(() => this.message = "", 3000);
        }
    }

    // Generic Delete


    // Modal Handlers
    openModal(type: string, item: any = null) {
        this.modalType = type;
        this.selectedItem = item;
        this.showModal = true;
        this.modalError = '';

        if (type === 'user') {
            if (item) {
                this.userForm = {
                    name: item.name,
                    email: item.email,
                    role: item.role,
                    isActive: item.isActive,
                    password: ''
                };
            } else {
                this.resetUserForm();
            }
        } else if (type === 'flight') {
            if (item) {
                this.flightForm = {
                    flightNumber: item.flightNumber,
                    origin: item.origin,
                    destination: item.destination,
                    departureTime: item.departureTime ? item.departureTime.split('T')[0] + 'T' + item.departureTime.split('T')[1].slice(0, 5) : '',
                    arrivalTime: item.arrivalTime ? item.arrivalTime.split('T')[0] + 'T' + item.arrivalTime.split('T')[1].slice(0, 5) : '',
                    price: item.price,
                    seatsAvailable: item.seatsAvailable
                };
            } else {
                this.resetFlightForm();
            }
        } else if (type === 'booking') {
            if (item) {
                this.bookingForm = {
                    seats: item.seats,
                    status: item.status
                };
            } else {
                this.resetBookingForm();
            }
        } else if (type === 'destination') {
            if (item) {
                this.destinationForm = {
                    city: item.city,
                    country: item.country,
                    image: item.image,
                    description: item.description,
                    price: item.price
                };
            } else {
                this.resetDestinationForm();
            }
        }
    }

    resetUserForm() {
        this.userForm = { name: '', email: '', password: '', role: 'user', isActive: true };
    }
    resetFlightForm() {
        this.flightForm = { flightNumber: '', origin: '', destination: '', departureTime: '', arrivalTime: '', price: '', seatsAvailable: '' };
    }
    resetBookingForm() {
        this.bookingForm = { seats: '', status: 'confirmed' };
    }

    async handleUserSubmit() {
        // Validation
        if (!this.userForm.name) { this.message = "Name is required"; return; }
        if (!this.userForm.email) { this.message = "Email is required"; return; }
        if (!this.selectedItem && !this.userForm.password) { this.message = "Password is required"; return; }

        // 1. Capture Data
        const formValue = {
            name: this.userForm.name,
            email: this.userForm.email,
            role: this.userForm.role,
            isActive: this.userForm.isActive
        };
        const isEdit = !!this.selectedItem;
        const originalItem = this.selectedItem;
        const tempId = isEdit ? this.selectedItem._id : `temp_${Date.now()}`;

        // 2. Prepare Payload
        const payload: any = { ...formValue };
        if (!isEdit || this.userForm.password) {
            payload.password = this.userForm.password;
        }

        // Local representation (password usually not shown in list, so safe)
        const localItem = { ...payload, _id: tempId };

        // 3. Optimistic Local Update
        if (isEdit) {
            const index = this.users.findIndex(u => u._id === originalItem._id);
            if (index !== -1) {
                localItem._id = originalItem._id;
                this.users[index] = { ...originalItem, ...localItem };
            }
        } else {
            // New user defaults
            localItem.createdAt = new Date().toISOString();
            this.users.push(localItem);
        }

        // 4. Close UI Immediately
        this.message = `User ${isEdit ? 'updated' : 'created'} successfully!`;
        this.showModal = false;
        this.resetUserForm();

        // 5. Background Sync
        const url = isEdit ? `/users/${originalItem._id}` : '/users';
        const token = this.auth.token();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        try {
            let result: any;
            if (isEdit) {
                result = await this.api.put(url, payload, { headers });
            } else {
                result = await this.api.post(url, payload, { headers });
            }

            // 6. Confirm Sync
            // Handle inconsistent id vs _id from backend register endpoint
            if (!result._id && result.id) result._id = result.id;

            if (!isEdit) {
                const idx = this.users.findIndex(u => u._id === tempId);
                if (idx !== -1) this.users[idx] = result;
            } else {
                const idx = this.users.findIndex(u => u._id === originalItem._id);
                if (idx !== -1) this.users[idx] = result;
            }

        } catch (e: any) {
            console.error("Optimistic user save failed", e);
            // 7. Rollback
            if (isEdit) {
                const idx = this.users.findIndex(u => u._id === originalItem._id);
                if (idx !== -1) this.users[idx] = originalItem;
            } else {
                this.users = this.users.filter(u => u._id !== tempId);
            }
            this.message = `Failed to save user: ${e.message}`;
        }
    }

    // ... handleFlightSubmit is already optimized ...

    // ... handleBookingSubmit ... (skipping optimization for now as it's less critical and complex state)

    // Generic Delete
    async handleDelete(type: string, id: string) {
        if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

        // 1. Capture Original State for Rollback
        let originalList: any[] = [];
        if (type === 'user') originalList = [...this.users];
        else if (type === 'flight') originalList = [...this.flights];
        else if (type === 'booking') originalList = [...this.bookings];

        // 2. Optimistic Update (Immediate)
        if (type === 'user') this.users = this.users.filter(u => u._id !== id);
        else if (type === 'flight') this.flights = this.flights.filter(f => f._id !== id);
        else if (type === 'booking') this.bookings = this.bookings.filter(b => b._id !== id);

        this.message = `${type} deleted successfully!`; // Optimistic message

        // 3. Background Sync
        try {
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
            await this.api.delete(`/${type}s/${id}`, { headers });
            // Success - nothing to do, UI is already correct
        } catch (e: any) {
            console.error("Optimistic delete failed", e);
            // 4. Rollback
            if (type === 'user') this.users = originalList;
            else if (type === 'flight') this.flights = originalList;
            else if (type === 'booking') this.bookings = originalList;

            this.message = `Failed to delete ${type}: ${e.message}`;
        }
    }

    async handleFlightSubmit() {
        // Frontend Validation
        if (!this.flightForm.flightNumber) { this.message = "Flight Number is required"; return; }
        if (!this.flightForm.origin) { this.message = "Origin is required"; return; }
        if (!this.flightForm.destination) { this.message = "Destination is required"; return; }
        if (!this.flightForm.price) { this.message = "Price is required"; return; }
        if (!this.flightForm.seatsAvailable) { this.message = "Seats Available is required"; return; }
        if (!this.flightForm.departureTime) { this.message = "Departure Time is required"; return; }
        if (!this.flightForm.arrivalTime) { this.message = "Arrival Time is required"; return; }

        // Client-side Duplicate Check
        const dup = this.flights.find(f => f.flightNumber === this.flightForm.flightNumber && (!this.selectedItem || f._id !== this.selectedItem._id));
        if (dup) {
            this.modalError = "Flight Number already exists (Client-side check)";
            this.message = "Error: Flight Number already exists";
            return;
        }

        // 1. Capture Form Data
        const formValue = {
            ...this.flightForm,
            price: parseFloat(this.flightForm.price),
            seatsAvailable: parseInt(this.flightForm.seatsAvailable),
            departureTime: new Date(this.flightForm.departureTime).toISOString(),
            arrivalTime: new Date(this.flightForm.arrivalTime).toISOString()
        };
        const isEdit = !!this.selectedItem;
        const originalItem = this.selectedItem; // Failure rollback reference
        const tempId = isEdit ? this.selectedItem._id : `temp_${Date.now()}`;

        // 2. Prepare Payload
        const payload = { ...formValue };
        // For local display, we need _id
        const localItem = { ...payload, _id: tempId };

        // 3. Optimistic Local Update
        if (isEdit) {
            const index = this.flights.findIndex(f => f._id === originalItem._id);
            if (index !== -1) {
                // Keep original ID for local update
                localItem._id = originalItem._id;
                this.flights[index] = localItem;
            }
        } else {
            this.flights.push(localItem);
        }

        // 4. Close UI Immediately
        this.message = `Flight ${isEdit ? 'updated' : 'created'} successfully!`;
        this.showModal = false;
        this.resetFlightForm();

        // 5. Background API Sync
        const url = isEdit ? `/flights/${originalItem._id}` : '/flights';
        const token = this.auth.token();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        try {
            let result: any;
            if (isEdit) {
                result = await this.api.put(url, payload, { headers });
            } else {
                result = await this.api.post(url, payload, { headers });
            }

            // 6. Confirm Sync (Replace temp ID with real ID for new items)
            if (!isEdit) {
                const idx = this.flights.findIndex(f => f._id === tempId);
                if (idx !== -1) this.flights[idx] = result;
            } else {
                // For edit, good to update with server response to ensure consistency
                const idx = this.flights.findIndex(f => f._id === originalItem._id);
                if (idx !== -1) this.flights[idx] = result;
            }

        } catch (e: any) {
            // 7. Rollback on Failure
            console.error("Optimistic update failed", e);

            // Revert UI changes
            if (isEdit) {
                const idx = this.flights.findIndex(f => f._id === originalItem._id);
                if (idx !== -1) this.flights[idx] = originalItem;
            } else {
                this.flights = this.flights.filter(f => f._id !== tempId);
            }

            // Show error
            let msg = e.message;
            if (msg.includes('duplicate key') || msg.includes('E11000')) {
                msg = "Flight Number already exists.";
            } else if (msg === "Flight Number already exists") {
                // Keep as is
            } else {
                msg = `Failed to save flight: ${msg}`;
            }
            // Show error INSIDE modal so it's visible
            this.modalError = msg;
            // Also update global message but it might be hidden by modal overlay (or visibly behind it)
            this.message = "Error saving flight. See details in form.";
        }
    }

    async handleDestinationSubmit() {
        // Validation
        if (!this.destinationForm.city) { this.message = "City is required"; return; }
        if (!this.destinationForm.country) { this.message = "Country is required"; return; }
        if (!this.destinationForm.price) { this.message = "Price is required"; return; }
        if (!this.destinationForm.description) { this.message = "Description is required"; return; }
        if (!this.destinationForm.image) { this.message = "Image is required"; return; }

        const payload = {
            city: this.destinationForm.city,
            country: this.destinationForm.country,
            image: this.destinationForm.image,
            description: this.destinationForm.description,
            price: Number(this.destinationForm.price)
        };

        const isEdit = !!this.selectedItem;
        const originalItem = this.selectedItem;
        const tempId = isEdit ? this.selectedItem._id : `temp_${Date.now()}`;
        const localItem = { ...payload, _id: tempId };

        if (isEdit) {
            const index = this.destinations.findIndex(d => d._id === originalItem._id);
            if (index !== -1) {
                this.destinations[index] = { ...originalItem, ...localItem };
            }
        } else {
            this.destinations.unshift(localItem);
        }

        const url = isEdit ? `/destinations/${originalItem._id}` : '/destinations';
        const token = this.auth.token();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        this.message = `Destination ${isEdit ? 'updated' : 'added'} successfully`;
        this.showModal = false;
        this.resetDestinationForm();

        try {
            let result: any;
            if (isEdit) {
                result = await this.api.put(url, payload, { headers });
            } else {
                result = await this.api.post(url, payload, { headers });
            }

            if (!isEdit) {
                const idx = this.destinations.findIndex(d => d._id === tempId);
                if (idx !== -1) this.destinations[idx] = result;
            } else {
                const idx = this.destinations.findIndex(d => d._id === originalItem._id);
                if (idx !== -1) this.destinations[idx] = result;
            }
        } catch (e: any) {
            this.message = `Error saving destination: ${e.message}`;
            if (isEdit) {
                const idx = this.destinations.findIndex(d => d._id === originalItem._id);
                if (idx !== -1) this.destinations[idx] = originalItem;
            } else {
                this.destinations = this.destinations.filter(d => d._id !== tempId);
            }
            this.modalError = this.message;
        }
    }

    resetDestinationForm() {
        this.destinationForm = { city: '', country: '', image: '', description: '', price: '' };
    }

    onImageSelect(event: any) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e: any) => {
                this.destinationForm.image = e.target.result;
            };
            reader.readAsDataURL(file);
        }
    }

    // Contact Message Reply
    openReplyModal(contact: any) {
        this.selectedItem = contact;
        this.replyMessage = contact.replyMessage || '';
        this.modalType = 'contactReply';
        this.modalError = '';
        this.showModal = true;
    }

    async handleReplySubmit() {
        if (!this.replyMessage.trim()) {
            this.modalError = 'Reply message cannot be empty.';
            return;
        }

        try {
            this.loading = true;
            this.modalError = '';
            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const response: any = await this.api.post(`/contacts/${this.selectedItem._id}/reply`, {
                replyMessage: this.replyMessage
            }, { headers });

            const idx = this.contacts.findIndex(c => c._id === this.selectedItem._id);
            if (idx !== -1) {
                this.contacts[idx] = response.contact;
            }

            this.showModal = false;
            this.message = 'Reply sent successfully!';
        } catch (error: any) {
            console.error('Error sending reply:', error);
            this.modalError = error.message || 'Failed to send reply.';
        } finally {
            this.loading = false;
        }
    }

    async handleBookingSubmit() {
        // Validation
        if (!this.selectedItem || !this.selectedItem._id) return;

        // 1. Snapshot for Rollback
        const originalBooking = { ...this.selectedItem };
        const originalList = [...this.bookings];

        // 2. Optimistic Update
        const updatedBooking = {
            ...originalBooking,
            seats: parseInt(this.bookingForm.seats),
            status: this.bookingForm.status
        };

        // Update local list
        const idx = this.bookings.findIndex(b => b._id === originalBooking._id);
        if (idx !== -1) {
            this.bookings[idx] = updatedBooking;
        }

        // Close UI immediately
        this.message = "Booking updated successfully!";
        this.showModal = false;
        this.resetBookingForm();

        // 3. Background Sync
        try {
            const url = `/bookings/${originalBooking._id}`;
            const payload = {
                seats: updatedBooking.seats,
                status: updatedBooking.status
            };

            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            await this.api.put(url, payload, { headers });

            // Optional: Fetch fresh data to ensure consistency (can be skipped for pure speed)
            // this.fetchBookings(); 

        } catch (e: any) {
            console.error("Optimistic booking update failed", e);

            // 4. Rollback
            this.bookings = originalList;
            this.message = `Error updating booking: ${e.message}`;
            // Re-open modal? Maybe not, just show error.
        }
    }

    // Helpers
    paymentStatusLabel(status: string) {
        const code = String(status || "").toLowerCase();
        if (code === "completed" || code === "success" || code === "paid") return "SUCCESS";
        if (code === "refunded") return "REFUNDED";
        if (code === "failed") return "FAILED";
        return "PENDING";
    }

    bookingPaymentBadgeClass(status: string) {
        const code = String(status || "").toLowerCase();
        if (code === 'paid') return 'paid';
        if (code === 'refunded') return 'refunded';
        return 'pending';
    }

    isCompleted(p: any) {
        const s = String(p?.status || "").toLowerCase();
        return s === "completed" || s === "paid" || s === "success";
    }

    getCombinedPayments() {
        const completedIds = new Set(this.payments.filter(p => this.isCompleted(p)).map(p => p.bookingId?._id || p.bookingId));

        const pendingFromBookings = this.bookings.filter(b =>
            b.status === 'confirmed' &&
            b.paymentStatus !== 'paid' &&
            b.paymentStatus !== 'refunded' &&
            !completedIds.has(b._id) &&
            !this.suppressPendingFor.has(String(b._id))
        ).map(b => ({
            _id: `b_${b._id}`,
            createdAt: b.createdAt,
            transactionId: "-",
            status: "pending",
            userId: b.user || {},
            bookingId: b,
            amount: b.totalPrice,
            paymentMethod: "-",
        }));

        return [...this.payments, ...pendingFromBookings].sort((a: any, b: any) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
    }
}
