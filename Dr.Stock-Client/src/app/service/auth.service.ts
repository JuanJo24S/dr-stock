import { Auth } from './../model/auth.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

    // Login method, make the request to the backend
    login(account: Auth ) {
      return this.http.post<string>('http://localhost:8080/api/auth/logIn', account).pipe(
          catchError((error) => {
              console.error('Login error', error);//corregir
              return throwError(error);
          })
      );
  }

    // Sing up method, make the request to the backend
    createAccount(account: Auth) {
    return this.http.post<Auth>('http://localhost:8080/api/auth/signUp', account).pipe(
          catchError((error) => {
              console.error('Creación de cuenta error', error);
              return throwError(error);
          })
      );

    }


  // List method, make the request to the backend to get all users
  list() {
    return this.http.get<Auth[]>('http://localhost:8080/api/account');
  }

  /*
  get(id: number) {
    return this.http.get<users>('http://localhost:8080/api/account/${id}');
  }

  create(account: any) {
    return this.http.post<users>('http://localhost:8080/api/account', account);
  }

  update(id: number, account: any) {
    return this.http.put<users>('http://localhost:8080/api/account/${id}', account);
  }

  delete(id: number) {
    return this.http.delete<void>('http://localhost:8080/api/account/${id}');
  }
    */

}
