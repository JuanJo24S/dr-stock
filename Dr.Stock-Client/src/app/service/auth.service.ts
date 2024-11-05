import { User } from '../model/user.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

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

  // Sing up method, make the request to the backend
  createAccount(user: User) {
    return this.http.post<User>('http://localhost:8080/api/auth/create', user).pipe(
      catchError((error) => {
        console.error('Creación de cuenta error', error);
        return throwError(error);
      })
    );
  }
  // Método para establecer el ID
  private setId(id: number) {
    if (typeof window !== 'undefined' && window.localStorage) { // Comprobación de entorno
      localStorage.setItem('currentUserId', id.toString());
    }
  }

  getId(): number | null {
    if (typeof window !== 'undefined' && window.localStorage) { // Comprobación de entorno
      const id = localStorage.getItem('currentUserId');
      return id ? +id : null;
    }
    return null; // Devuelve null si no está en un entorno de navegador
  }



  getUserById(id: number) {
    return this.http.get<User>(`http://localhost:8080/api/account/getUser/${id}`);
  }


  changePassword(id: number, user: User){
    return this.http.put<User>(`http://localhost:8080/api/auth/changePassword/${id}`, user);
  }


}
