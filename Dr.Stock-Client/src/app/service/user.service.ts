import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User } from '../model/user.interface';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private http = inject(HttpClient);

    // List method, make the request to the backend to get all users
    list() {
      return this.http.get<User[]>('http://localhost:8080/api/account');
    }

    deleteUser(id: number){
      return this.http.delete<void>(`http://localhost:8080/api/account/delete/${id}`);
    }

    update(id: number, user: User){
      return this.http.put<User>(`http://localhost:8080/api/account/update/${id}`, user);
    }

    constructor() { }
}
