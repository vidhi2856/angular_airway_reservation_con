import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-domestic-flights',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './domestic-flights.component.html',
    styleUrls: ['./domestic-flights.component.css']
})
export class DomesticFlightsComponent { }
