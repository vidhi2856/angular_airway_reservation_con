import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { PaymentModalComponent } from '../../components/payment-modal/payment-modal.component';

interface Seat {
    id: string;
    row: number;
    letter: string;
    class: string;
    isOccupied: boolean;
    isSelected: boolean;
}

interface RowData {
    row: number;
    seats: Seat[];
}

@Component({
    selector: 'app-booking',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, PaymentModalComponent],
    templateUrl: './booking.component.html',
    styleUrls: ['./booking.component.css']
})
export class BookingComponent implements OnInit {
    auth = inject(AuthService);
    private api = inject(ApiService);
    private router = inject(Router);
    // private route = inject(ActivatedRoute); // Angular router doesn't pass history.state directly in route snapshot params usually, uses currentNavigation or window.history

    selectedFlightFromSearch: any = null;
    initialPassengers = 1;

    passengers: any[] = [];
    selectedSeats: string[] = [];
    passengerCount = 1;
    showPaymentModal = false;
    currentBooking: any = null;

    // Demo occupied seats
    occupiedSeats = [
        'PLATINUM1A', 'PLATINUM2B', 'BUSINESS3C', 'BUSINESS5A', 'BUSINESS7B',
        'ECONOMY12C', 'ECONOMY15A', 'ECONOMY18B', 'ECONOMY20C'
    ];

    platinumSeats: RowData[] = [];
    businessSeats: RowData[] = [];
    economySeats: RowData[] = [];

    constructor() {
        const nav: any = this.router.getCurrentNavigation();
        if (nav?.extras?.state) {
            this.selectedFlightFromSearch = nav.extras.state.flight;
            this.initialPassengers = Number(nav.extras.state.passengers) || 1;
        } else {
            // Fallback or handle direct navigation without state (empty)
            // React effect says: if !selectedFlightFromSearch, no-op (layout still works)
        }

        // Initialize component state based on valid nav state or defaults
        this.passengerCount = this.initialPassengers;
        this.passengers = Array.from({ length: this.initialPassengers }, () => ({ fullName: "", passportNumber: "", dob: "" }));

        this.platinumSeats = this.generateSeats(3, 4, ['A', 'B', 'C', 'D'], 'platinum');
        this.businessSeats = this.generateSeats(11, 4, ['A', 'B', 'C', 'D'], 'business');
        this.economySeats = this.generateSeats(25, 6, ['A', 'B', 'C', 'D', 'E', 'F'], 'economy');
    }

    ngOnInit() {
        // Page loads; checks for flight data are handled in template or createBooking
    }

    // ... (generateSeats method remains the same)

    generateSeats(rows: number, seatsPerRow: number, seatLetters: string[], classType: string): RowData[] {
        const seats: RowData[] = [];
        for (let row = 1; row <= rows; row++) {
            const rowSeats: Seat[] = [];
            seatLetters.forEach(letter => {
                const seatId = `${classType.toUpperCase()}${row}${letter}`;
                rowSeats.push({
                    id: seatId,
                    row,
                    letter,
                    class: classType,
                    isOccupied: this.occupiedSeats.includes(seatId),
                    isSelected: false // managed via selectedSeats array, but for rendering we check array
                });
            });
            seats.push({ row, seats: rowSeats });
        }
        return seats;
    }

    handleSeatClick(seatId: string, isOccupied: boolean) {
        if (isOccupied) return;

        if (this.selectedSeats.includes(seatId)) {
            this.selectedSeats = this.selectedSeats.filter(s => s !== seatId);
        } else {
            if (this.selectedSeats.length < this.passengerCount) {
                this.selectedSeats.push(seatId);
            } else {
                alert(`You can only select ${this.passengerCount} seat(s) for ${this.passengerCount} passenger(s)`);
            }
        }
    }

    isSeatSelected(seatId: string): boolean {
        return this.selectedSeats.includes(seatId);
    }

    handlePassengerCountChange(count: any) { // count comes as string from select
        const n = Number(count) || 1;
        this.passengerCount = n;

        const currentLen = this.passengers.length;
        if (currentLen < n) {
            for (let i = currentLen; i < n; i++) {
                this.passengers.push({ fullName: "", passportNumber: "", dob: "" });
            }
        } else if (currentLen > n) {
            this.passengers = this.passengers.slice(0, n);
        }

        if (this.selectedSeats.length > n) {
            this.selectedSeats = this.selectedSeats.slice(0, n);
        }
    }

    async createBooking() {
        if (this.selectedSeats.length === 0) {
            alert("Please select at least one seat before booking.");
            return;
        }

        if (this.selectedSeats.length !== this.passengerCount) {
            alert(`Please select exactly ${this.passengerCount} seat(s) for ${this.passengerCount} passenger(s).`);
            return;
        }

        if (!this.auth.user()) {
            alert('Please login to make a booking.');
            this.router.navigate(['/login']);
            return;
        }

        if (!this.selectedFlightFromSearch?._id) {
            alert('Invalid flight selection. Please search again.');
            this.router.navigate(['/search']);
            return;
        }

        try {
            const flightId = this.selectedFlightFromSearch._id;

            let totalPrice = 0;
            if (this.selectedFlightFromSearch?.price) {
                totalPrice = (this.selectedFlightFromSearch.price || 0) * this.passengerCount;
            } else {
                this.selectedSeats.forEach(seatId => {
                    const seatClass = seatId.match(/^[A-Z]+/)?.[0] || '';
                    switch (seatClass) {
                        case 'PLATINUM': totalPrice += 1200; break;
                        case 'BUSINESS': totalPrice += 810; break;
                        case 'ECONOMY': totalPrice += 330; break;
                        default: totalPrice += 330;
                    }
                });
            }

            const payload = {
                flight: flightId,
                seats: this.passengerCount,
                seatNumbers: this.selectedSeats.map(seat => seat.replace(/^[A-Z]+/, '')),
                seatClasses: this.selectedSeats.map(seat => seat.match(/^[A-Z]+/)?.[0]?.toLowerCase()),
                totalPrice,
                passengerDetails: this.passengers
            };

            const token = this.auth.token();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const booking: any = await this.api.post('/bookings', payload, { headers });

            alert(`Booking confirmed! ID: ${booking._id.slice(-6)}. Redirecting to payment...`);

            // Redirect to payment page
            this.router.navigate(['/pay', booking._id]);

        } catch (err: any) {
            console.error('Booking error:', err);
            alert(err.message || 'Failed to create booking. Please try again.');
        }
    }

    handlePaymentSuccess(result: any) {
        // This method might be obsolete if we redirect, but keeping it for now
        alert(`Payment successful! Transaction ID: ${result.payment.transactionId}`);
        this.showPaymentModal = false;
        this.currentBooking = null;
        this.selectedSeats = [];
        this.passengerCount = 1;
        this.passengers = [{ fullName: '', passportNumber: '', dob: '' }];
        this.router.navigate(['/my-bookings']);
    }

    // Calculation helpers for template
    calculatePrice(): number {
        if (this.selectedFlightFromSearch?.price) {
            return (this.selectedFlightFromSearch.price || 0) * this.passengerCount;
        }
        // Logic for seat-based pricing
        if (this.selectedSeats.length > 0) {
            return this.selectedSeats.map(seatId => {
                const seatClass = seatId.match(/^[A-Z]+/)?.[0];
                switch (seatClass) {
                    case 'PLATINUM': return 1200;
                    case 'BUSINESS': return 810;
                    case 'ECONOMY': return 330;
                    default: return 330;
                }
            }).reduce((a, b) => a + b, 0);
        }
        return 0;
    }

    getFormattedSelectedSeats(): string {
        return this.selectedSeats.map(seat => seat.replace(/^[A-Z]+/, '')).join(', ');
    }

    checkPrice() {
        if (this.selectedSeats.length === 0) {
            alert('Please select seats first');
            return;
        }
        if (this.selectedSeats.length !== this.passengerCount) {
            alert(`Please select exactly ${this.passengerCount} seat(s)`);
            return;
        }
        const price = this.calculatePrice();
        const seats = this.selectedSeats.map(s => s.replace(/^[A-Z]+/, '')).join(', ');
        alert(`Total Price: $${price} for ${this.passengerCount} passenger(s)\nSelected Seats: ${seats}`);
    }
}
