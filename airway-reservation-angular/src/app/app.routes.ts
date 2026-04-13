import { Routes } from '@angular/router';

import { HomeComponent } from './pages/home/home.component';
import { CreateAccountComponent } from './pages/create-account/create-account.component';
import { LoginComponent } from './pages/login/login.component';
import { FlightSearchComponent } from './pages/flight-search/flight-search.component';

import { BookingComponent } from './pages/booking/booking.component';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { PaymentPageComponent } from './pages/payment-page/payment-page.component';
import { AboutUsComponent } from './pages/about-us/about-us.component';
import { ContactPageComponent } from './pages/contact/contact-page.component';
import { TermsConditionsComponent } from './pages/terms-conditions/terms-conditions.component';
import { DomesticFlightsComponent } from './pages/domestic-flights/domestic-flights.component';
import { DestinationsComponent } from './pages/destinations/destinations.component';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'login', component: LoginComponent },
    { path: 'create-account', component: CreateAccountComponent },
    { path: 'search', component: FlightSearchComponent },
    { path: 'book', component: BookingComponent },
    { path: 'dashboard', component: UserDashboardComponent },
    { path: 'my-bookings', component: UserDashboardComponent, data: { mode: 'bookings' } },
    { path: 'manage-booking', component: UserDashboardComponent, data: { mode: 'bookings' } },
    { path: 'check-in', component: UserDashboardComponent, data: { mode: 'bookings' } },
    { path: 'my-messages', component: UserDashboardComponent, data: { mode: 'messages' } },
    { path: 'admin/dashboard', component: AdminDashboardComponent },
    { path: 'pay/:bookingId', component: PaymentPageComponent },
    { path: 'about', component: AboutUsComponent },
    { path: 'contact', component: ContactPageComponent },
    { path: 'terms-conditions', component: TermsConditionsComponent },
    { path: 'flights/domestic', component: DomesticFlightsComponent },
    { path: 'destinations', component: DestinationsComponent },
];
