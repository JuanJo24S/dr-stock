import { Pipe, PipeTransform } from '@angular/core';
import { formatInteger, formatMoney } from './money';
import { formatDate, formatDateTime } from './date';

@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatMoney(value);
  }
}

@Pipe({ name: 'integer', standalone: true })
export class IntegerPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatInteger(value);
  }
}

@Pipe({ name: 'dateTime', standalone: true })
export class DateTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatDateTime(value);
  }
}

@Pipe({ name: 'shortDate', standalone: true })
export class ShortDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatDate(value);
  }
}
