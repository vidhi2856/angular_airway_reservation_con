import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-destinations',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './destinations.component.html',
    styleUrls: ['./destinations.component.css']
})
export class DestinationsComponent {
    private api = inject(ApiService);
    destinations = signal<any[]>([]);

    async ngOnInit() {
        try {
            const data: any = await this.api.get('/destinations');
            const arr = Array.isArray(data) ? data : (data?.items || data?.data || []);
            this.destinations.set(arr);
        } catch (err) {
            console.error('Error fetching destinations:', err);
        }
    }
}
