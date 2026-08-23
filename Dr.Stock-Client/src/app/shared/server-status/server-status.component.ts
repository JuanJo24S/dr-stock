import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { ServerStatus, ServerStatusService } from '../../service/server-status.service';

/**
 * Texto, ícono y color de cada estado. El color nunca viaja solo: siempre
 * acompaña a un ícono y a una etiqueta legible.
 */
const LABELS: Record<ServerStatus, { text: string; short: string; icon: string; onDark: string }> = {
  checking: { text: 'Comprobando el servidor…', short: 'Comprobando',   icon: 'bi-arrow-repeat animate-spin', onDark: 'text-white/70' },
  online:   { text: 'Servidor activo',          short: 'En línea',      icon: 'bi-check-circle-fill',         onDark: 'text-emerald-300' },
  waking:   { text: 'Iniciando el servidor…',   short: 'Iniciando',     icon: 'bi-clock-history',             onDark: 'text-amber-300' },
  offline:  { text: 'Servidor no disponible',   short: 'Sin conexión',  icon: 'bi-exclamation-triangle-fill', onDark: 'text-rose-300' },
};

@Component({
  selector: 'app-server-status',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './server-status.component.html',
})
export class ServerStatusComponent {

  /** `navbar` usa la versión reducida y adaptada al fondo oscuro de la barra. */
  @Input() variant: 'default' | 'navbar' = 'default';

  readonly status$: Observable<ServerStatus>;

  constructor(private serverStatus: ServerStatusService) {
    this.status$ = this.serverStatus.status$;
  }

  label(status: ServerStatus): string {
    return this.variant === 'navbar' ? LABELS[status].short : LABELS[status].text;
  }

  title(status: ServerStatus): string {
    return LABELS[status].text;
  }

  icon(status: ServerStatus): string {
    return LABELS[status].icon;
  }

  /** Se apoya en las clases de estado globales para no repetir paletas. */
  badgeClass(status: ServerStatus): string {
    if (this.variant === 'navbar') { return `badge-on-dark ${LABELS[status].onDark}`; }

    switch (status) {
      case 'online':  return 'badge-success';
      case 'waking':  return 'badge-warning';
      case 'offline': return 'badge-danger';
      default:        return 'badge-neutral';
    }
  }

  retry(): void {
    this.serverStatus.retryNow();
  }
}
