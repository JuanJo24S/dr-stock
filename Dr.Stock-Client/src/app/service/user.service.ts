import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User } from '../model/user.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/account`;

    // List method, make the request to the backend to get all users
    list() {
      return this.http.get<User[]>(this.apiUrl);
    }

    deleteUser(id: number){
      return this.http.delete<void>(`${this.apiUrl}/delete/${id}`);
    }

    update(id: number, user: User){
      return this.http.put<User>(`${this.apiUrl}/update/${id}`, user);
    }

    constructor() { }
}
