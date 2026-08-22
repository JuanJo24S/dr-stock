import { LoginResponse, User } from '../model/user.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError, tap } from 'rxjs';

const TOKEN_KEY = 'authToken';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

  // Login method, make the request to the backend
  login(account: User) {
    return this.http.post<LoginResponse>('http://localhost:8080/api/auth/logIn', account).pipe(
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
    return this.http.post<User>('http://localhost:8080/api/auth/create', user).pipe(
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
    return this.http.get<User>(`http://localhost:8080/api/account/getUser/${id}`);
  }

  changePassword(id: number, user: User){
    return this.http.put<User>(`http://localhost:8080/api/auth/changePassword/${id}`, user);
  }

}
