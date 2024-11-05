import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SharedService {

  private booleanValueSubject = new BehaviorSubject<boolean>(false); // Valor inicial
  booleanValue$ = this.booleanValueSubject.asObservable();

  toggleBooleanValue(value: boolean) {
    this.booleanValueSubject.next(value); // Establecer valor
  }

  constructor() { }
}
