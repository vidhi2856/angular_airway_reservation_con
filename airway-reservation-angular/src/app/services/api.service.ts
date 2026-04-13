import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, firstValueFrom } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiBase = '/api'; // Proxy handles forwarding to backend

  private defaultHeaders = new HttpHeaders({ 'Content-Type': 'application/json' });

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An error occurred';
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Backend error
      // Try to parse the error message from backend
      if (typeof error.error === 'string') {
        errorMessage = error.error;
      } else if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Backend returned code ${error.status}`;
      }
    }
    return throwError(() => new Error(errorMessage));
  }

  async get<T>(path: string, options: any = {}): Promise<T> {
    const url = this.resolveUrl(path);
    console.log(`ApiService: GET ${url}`, options);
    return firstValueFrom(
      (this.http.get<T>(url, { ...options, headers: this.mergeHeaders(options.headers) }) as Observable<T>)
        .pipe(
          timeout(10000),
          catchError((err) => {
            console.error(`ApiService: GET ${url} failed:`, err);
            return this.handleError(err);
          })
        )
    ).then(data => {
      console.log(`ApiService: GET ${url} success`);
      return data;
    });
  }

  async post<T>(path: string, body: any, options: any = {}): Promise<T> {
    const url = this.resolveUrl(path);
    console.log(`ApiService: POST ${url}`, body);
    return firstValueFrom(
      (this.http.post<T>(url, body, { ...options, headers: this.mergeHeaders(options.headers) }) as Observable<T>)
        .pipe(
          timeout(10000),
          catchError((err) => {
            console.error(`ApiService: POST ${url} failed:`, err);
            return this.handleError(err);
          })
        )
    ).then(data => {
      console.log(`ApiService: POST ${url} success`, data);
      return data;
    });
  }

  async put<T>(path: string, body: any, options: any = {}): Promise<T> {
    const url = this.resolveUrl(path);
    console.log(`ApiService: PUT ${url}`, body);
    return firstValueFrom(
      (this.http.put<T>(url, body, { ...options, headers: this.mergeHeaders(options.headers) }) as Observable<T>)
        .pipe(
          timeout(10000),
          catchError((err) => {
            console.error(`ApiService: PUT ${url} failed:`, err);
            return this.handleError(err);
          })
        )
    ).then(data => {
      console.log(`ApiService: PUT ${url} success`, data);
      return data;
    });
  }

  async delete<T>(path: string, options: any = {}): Promise<T> {
    const url = this.resolveUrl(path);
    console.log(`ApiService: DELETE ${url}`);
    return firstValueFrom(
      (this.http.delete<T>(url, { ...options, headers: this.mergeHeaders(options.headers) }) as Observable<T>)
        .pipe(
          timeout(10000),
          catchError((err) => {
            console.error(`ApiService: DELETE ${url} failed:`, err);
            return this.handleError(err);
          })
        )
    ).then(data => {
      console.log(`ApiService: DELETE ${url} success`, data);
      return data;
    });
  }

  private resolveUrl(path: string): string {
    if (path.startsWith('http')) return path;
    if (path.startsWith('/api')) return path; // Already has prefix
    if (path.startsWith('/')) return `/api${path}`; // Prepend /api
    return `/api/${path}`; // Prepend /api/
  }

  private mergeHeaders(headers: any): HttpHeaders {
    let merged = this.defaultHeaders;
    if (headers) {
      for (const key of Object.keys(headers)) {
        merged = merged.set(key, headers[key]);
      }
    }
    return merged;
  }
}
