import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-about-us',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './about-us.component.html',
    styleUrls: ['./about-us.component.css']
})
export class AboutUsComponent {
    activeAccordion = 0;

    accordionData = [
        {
            title: "Fast And Easy Service",
            content: "We have made the booking process simple and fast. Search for a flight, pick the seats as you wish, complete the payment. It's that easy! Our streamlined interface ensures you can book your perfect flight in just a few clicks."
        },
        {
            title: "Why Online Booking",
            content: "Online booking offers unmatched convenience and flexibility. Book anytime, anywhere, compare prices instantly, choose your preferred seats, and get immediate confirmation. No waiting in lines or phone calls - just quick, secure, and efficient service at your fingertips."
        },
        {
            title: "24 Hours Customer Support",
            content: "Our dedicated customer support team is available 24/7 to assist you with any queries or concerns. Whether you need help with booking, flight changes, or travel information, our experienced agents are always ready to provide prompt and professional assistance."
        },
        {
            title: "Recent Awards",
            content: "RVM Airways has been recognized with multiple prestigious awards including 'Best Customer Service 2024', 'Most Reliable Airline', and 'Excellence in Digital Innovation'. These accolades reflect our commitment to providing exceptional travel experiences and industry-leading service quality."
        }
    ];

    toggleAccordion(index: number) {
        this.activeAccordion = this.activeAccordion === index ? -1 : index;
    }
}
