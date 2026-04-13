import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.css']
})
export class HomeComponent {
    private router = inject(Router);

    searchData = {
        origin: '',
        destination: '',
        date: ''
    };

    handleSearch() {
        const queryParams: any = {};
        if (this.searchData.origin) queryParams.origin = this.searchData.origin;
        if (this.searchData.destination) queryParams.destination = this.searchData.destination;
        if (this.searchData.date) queryParams.date = this.searchData.date;

        this.router.navigate(['/search'], { queryParams });
    }
}
