import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
    selector: 'app-flight-search',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './flight-search.component.html',
    styleUrls: ['./flight-search.component.css']
})
export class FlightSearchComponent implements OnInit {
    auth = inject(AuthService);
    private api = inject(ApiService);
    private router = inject(Router);
    private route = inject(ActivatedRoute);

    searchParams = {
        origin: '',
        destination: '',
        date: '',
        passengers: 1
    };

    private loadInProgress = false;

    flights = signal<any[]>([]);
    loading = signal(false);
    error = signal('');

    // Booking State
    selectedFlight = signal<any>(null);
    bookingSeats = 1;
    bookingLoading = signal(false);
    bookingSuccess = signal('');
    lastBooking = signal<any>(null);

    // Search State
    hasNoMatches = signal(false);

    // Payment State
    showPayment = signal(false);
    paymentError = signal('');
    paymentLoading = signal(false);
    paymentForm = {
        cardNumber: '',
        expiryMonth: '',
        expiryYear: '',
        cardholderName: '',
        paymentMethod: 'credit_card',
        billingAddress: {
            name: '',
            email: '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
            country: ''
        }
    };

    passengersOptions = [1, 2, 3, 4, 5, 6, 7, 8];

    async ngOnInit() {
        this.route.queryParams.subscribe(async params => {
            this.searchParams.origin = params['origin'] || '';
            this.searchParams.destination = params['destination'] || '';
            this.searchParams.date = params['date'] || '';
            this.searchParams.passengers = parseInt(params['passengers']) || 1;

            if (this.searchParams.origin || this.searchParams.destination || this.searchParams.date) {
                await this.performSearch();
            } else {
                await this.fetchAllFlights();
            }
        });
    }

    async performSearch() {
        if (this.loadInProgress) {
            console.log('FlightSearch: Search already in progress, skipping.');
            return;
        }

        console.log('FlightSearch: Performing search with params:', this.searchParams);
        this.loading.set(true);
        this.error.set('');
        this.hasNoMatches.set(false);
        this.loadInProgress = true;

        try {
            let query = `?`;
            if (this.searchParams.origin) query += `origin=${this.searchParams.origin}&`;
            if (this.searchParams.destination) query += `destination=${this.searchParams.destination}&`;
            if (this.searchParams.date) query += `date=${this.searchParams.date}&`;
            if (this.searchParams.passengers) query += `passengers=${this.searchParams.passengers}`;

            console.log('FlightSearch: Calling API with query:', query);
            const data = await this.api.get<any[]>(`/flights${query}`);
            console.log('FlightSearch: API returned', data.length, 'flights');
            this.flights.set(data);

            if (data.length === 0) {
                if (this.searchParams.origin || this.searchParams.destination || this.searchParams.date) {
                    this.hasNoMatches.set(true);
                    // Fetch all flights but keep hasNoMatches true
                    await this.fetchAllFlightsInternal();
                } else {
                    this.error.set('No flights available at the moment.');
                }
            }
        } catch (err) {
            this.error.set('Error connecting to server. Please check your connection and try again.');
            console.error('FlightSearch: Error in performSearch:', err);
        } finally {
            this.loading.set(false);
            this.loadInProgress = false;
        }
    }

    async fetchAllFlights() {
        if (this.loadInProgress) return;
        await this.fetchAllFlightsInternal();
    }

    private async fetchAllFlightsInternal() {
        try {
            console.log('FlightSearch: Fetching all flights...');
            this.loading.set(true);
            this.loadInProgress = true;
            const data = await this.api.get<any[]>('/flights');
            console.log('FlightSearch: All flights API returned', data.length, 'flights');
            this.flights.set(data);
        } catch (err) {
            console.error('FlightSearch: Error fetching flights:', err);
            this.error.set('Failed to load flights. Please try again.');
        } finally {
            this.loading.set(false);
            this.loadInProgress = false;
        }
    }

    handleSearch() {
        const queryParams: any = {};
        if (this.searchParams.origin) queryParams.origin = this.searchParams.origin;
        if (this.searchParams.destination) queryParams.destination = this.searchParams.destination;
        if (this.searchParams.date) queryParams.date = this.searchParams.date;
        queryParams.passengers = this.searchParams.passengers;

        this.router.navigate(['/search'], { queryParams });
    }

    openBookingModal(flight: any) {
        if (!this.auth.user()) {
            this.router.navigate(['/login']);
            return;
        }
        // Navigate to Booking page with flight data in state
        this.router.navigate(['/book'], {
            state: {
                flight: flight,
                passengers: this.searchParams.passengers || 1
            }
        });
    }

    closeBookingModal() {
        this.selectedFlight.set(null);
    }

    async handleBooking() {
        const flight = this.selectedFlight();
        if (!flight) return;

        this.bookingLoading.set(true);
        this.error.set('');
        this.bookingSuccess.set('');

        try {
            const payload = {
                flight: flight._id,
                seats: this.bookingSeats
            };

            const data: any = await this.api.post('/bookings', payload);

            this.bookingSuccess.set(`Booking confirmed! Booking ID: ${data._id.slice(-6)}`);
            this.selectedFlight.set(null);
            await this.fetchAllFlights(); // Refresh availability

            this.lastBooking.set(data);
            this.showPayment.set(true);
        } catch (err: any) {
            this.error.set(err.message || 'Booking failed');
        } finally {
            this.bookingLoading.set(false);
        }
    }

    submitPayment() {
        const lastBooking = this.lastBooking();
        if (!lastBooking) return;

        this.paymentError.set('');
        this.paymentLoading.set(true);

        const payload = {
            bookingId: lastBooking._id,
            amount: lastBooking.totalPrice,
            paymentMethod: this.paymentForm.paymentMethod,
            cardDetails: {
                cardNumber: this.paymentForm.cardNumber,
                brand: 'visa',
                expiryMonth: Number(this.paymentForm.expiryMonth),
                expiryYear: Number(this.paymentForm.expiryYear),
                cardholderName: this.paymentForm.cardholderName
            },
            billingAddress: this.paymentForm.billingAddress
        };

        this.api.post<any>('/payments', payload).then((data) => {
            this.showPayment.set(false);
            // Reset form
            this.paymentForm = {
                cardNumber: '', expiryMonth: '', expiryYear: '', cardholderName: '', paymentMethod: 'credit_card',
                billingAddress: { name: '', email: '', address: '', city: '', state: '', zipCode: '', country: '' }
            };
            this.bookingSuccess.set('Payment successful! ' + (data?.payment?.transactionId ? `Txn: ${data.payment.transactionId}` : ''));
        }).catch(err => {
            this.paymentError.set(err.message || 'Payment failed');
        }).finally(() => {
            this.paymentLoading.set(false);
        });
    }

    getSeatArray(max: number): number[] {
        const limit = Math.min(max, 8);
        return Array.from({ length: limit }, (_, i) => i + 1);
    }
}
