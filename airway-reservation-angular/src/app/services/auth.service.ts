import { Injectable, computed, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Router } from '@angular/router';

export interface User {
    _id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
    phone?: string;
    address?: string;
    [key: string]: any;
}

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private userSignal = signal<User | null>(null);
    private tokenSignal = signal<string | null>(null);
    private loadingSignal = signal<boolean>(true);

    readonly user = this.userSignal.asReadonly();
    readonly token = this.tokenSignal.asReadonly();
    readonly loading = this.loadingSignal.asReadonly();
    readonly isAuthenticated = computed(() => !!this.token() && !!this.user());
    readonly isAdmin = computed(() => this.user()?.role === 'admin');

    constructor(private api: ApiService, private router: Router) {
        this.initializeAuth();
    }

    private initializeAuth() {
        const storedToken = localStorage.getItem('token') || sessionStorage.getItem('token');
        const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');

        if (storedToken && storedUser) {
            try {
                this.tokenSignal.set(storedToken);
                this.userSignal.set(JSON.parse(storedUser));
            } catch (error) {
                this.clearStorage();
            }
        }
        this.loadingSignal.set(false);
    }

    async login(email: string, password: string, remember: boolean = true): Promise<{ success: boolean; error?: string }> {
        try {
            const data = await this.api.post<{ token: string; user: User; message?: string }>('/users/login', { email, password });

            this.tokenSignal.set(data.token);
            this.userSignal.set(data.user);

            const storage = remember ? localStorage : sessionStorage;
            const other = remember ? sessionStorage : localStorage;

            storage.setItem('token', data.token);
            storage.setItem('user', JSON.stringify(data.user));

            other.removeItem('token');
            other.removeItem('user');

            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    async register(userData: any): Promise<{ success: boolean; data?: any; error?: string }> {
        try {
            const data = await this.api.post('/users', userData);
            return { success: true, data };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    async updateProfile(profileData: any): Promise<{ success: boolean; data?: any; error?: string }> {
        try {
            // In Angular HttpClient, headers are generic, but we might need to attach Authorization manually if ApiService doesn't do it automatically.
            // Current ApiService generic implementation allows passing headers.
            // We should ideally use an Interceptor, but for direct port let's invoke with headers.
            const token = this.tokenSignal();
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const data = await this.api.put<User>('/users/profile', profileData, { headers });

            this.userSignal.set(data);
            localStorage.setItem('user', JSON.stringify(data)); // Assuming localStorage is primary

            return { success: true, data };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    logout() {
        this.tokenSignal.set(null);
        this.userSignal.set(null);
        this.clearStorage();
        // Navigate is usually done in component, but we can helper here
    }

    private clearStorage() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
    }
}
