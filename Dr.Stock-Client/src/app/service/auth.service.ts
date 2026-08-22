import { LoginResponse, User } from '../model/user.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError, tap } from 'rxjs';
import { environment } from '../../environments/environment';

const TOKEN_KEY = 'authToken';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private authUrl = `${environment.apiUrl}/auth`;
  private accountUrl = `${environment.apiUrl}/account`;

  // Login method, make the request to the backend
  login(account: User) {
    return this.http.post<LoginResponse>(`${this.authUrl}/logIn`, account).pipe(
      tap((response) => {
        this.setSession(response);
      }),
      catchError((error) => {
        console.error('Login error', error);
        return throwError(error);
      })
    );
  }

  // Sing up method, make the request to the backend
  createAccount(user: User) {
    return this.http.post<User>(`${this.authUrl}/create`, user).pipe(
      catchError((error) => {
        console.error('Creación de cuenta error', error);
        return throwError(error);
      })
    );
  }

  private setSession(response: LoginResponse) {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(TOKEN_KEY, response.token);
      localStorage.setItem('userId', response.id.toString());
      localStorage.setItem('userName', response.userName);
      localStorage.setItem('userRole', response.role);
    }
  }

  logOut() {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }
  }

  getToken(): string | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getId(): number | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      const id = localStorage.getItem('userId');
      return id ? +id : null;
    }
    return null;
  }

  getUserById(id: number) {
    return this.http.get<User>(`${this.accountUrl}/getUser/${id}`);
  }

  changePassword(id: number, user: User){
    return this.http.put<User>(`${this.authUrl}/changePassword/${id}`, user);
  }

}
