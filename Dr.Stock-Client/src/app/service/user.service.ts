import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User } from '../model/user.interface';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private http = inject(HttpClient);

  getUser(id: number) {
    return this.http.get<User>(`http://localhost:8080/api/account/${id}`);
  }

  constructor() { }
}
