import { User } from '../model/user.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private id: number | null = null;
  private rol: string ='';

  // Login method, make the request to the backend
  login(account: User) {
    return this.http.post<string>('http://localhost:8080/api/auth/logIn', account).pipe(
      tap(() => {
        if (account.id != null) {
          this.setId(account.id); // Establece el ID cuando el login es exitoso
        }
      }),
      catchError((error) => {
        console.error('Login error', error);
        return throwError(error);
      })
    );
  }

  // Método para establecer el ID
  private setId(id: number) {
    this.id = id;
  }

  // Método para obtener el ID
  getId() {
    return this.id;
  }



  getUserById(id: number) {
    return this.http.get<User>(`http://localhost:8080/api/account/getUser/${id}`);
  }

  // Sing up method, make the request to the backend
  createAccount(account: User) {
    return this.http.post<User>('http://localhost:8080/api/auth/signUp', account).pipe(
      catchError((error) => {
        console.error('Creación de cuenta error', error);
        return throwError(error);
      })
    );
  }

  // List method, make the request to the backend to get all users
  list() {
    return this.http.get<User[]>('http://localhost:8080/api/account');
  }
}
