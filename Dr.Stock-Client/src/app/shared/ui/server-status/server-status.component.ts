import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import {
  DatabaseStatus,
  ServerStatus,
  ServerStatusService,
} from '../../../core/health/server-status.service';
import { formatUptimeShort } from './uptime';

/**
 * Texto, ícono y color de cada estado. El color nunca viaja solo: siempre
 * acompaña a un ícono y a una etiqueta legible.
 */
const LABELS: Record<ServerStatus, { text: string; short: string; icon: string; onDark: string }> = {
  checking: { text: 'Comprobando el servidor…', short: 'Comprobando',   icon: 'bi-arrow-repeat motion-safe:animate-spin', onDark: 'text-white/80' },
  online:   { text: 'Servidor activo',          short: 'En línea',      icon: 'bi-check-circle-fill',         onDark: 'text-emerald-200' },
  waking:   { text: 'Iniciando el servidor…',   short: 'Iniciando',     icon: 'bi-clock-history',             onDark: 'text-amber-200' },
  offline:  { text: 'Servidor no disponible',   short: 'Sin conexión',  icon: 'bi-exclamation-triangle-fill', onDark: 'text-rose-200' },
};

/**
 * La base se informa aparte del servidor: la API puede responder perfectamente
 * con la base caída, y en ese caso la aplicación no sirve para nada.
 */
const DATABASE_LABELS: Record<DatabaseStatus, { text: string; short: string; icon: string; onDark: string }> = {
  checking:    { text: 'Conectando con la base de datos…', short: 'Conectando',  icon: 'bi-arrow-repeat motion-safe:animate-spin', onDark: 'text-white/80' },
  connected:   { text: 'Base de datos activa',             short: 'Base activa', icon: 'bi-database-check',            onDark: 'text-emerald-200' },
  unavailable: { text: 'Base de datos no disponible',      short: 'Base caída',  icon: 'bi-database-exclamation',      onDark: 'text-rose-200' },
  unknown:     { text: 'Base de datos sin verificar',      short: 'Sin verificar', icon: 'bi-database-dash',           onDark: 'text-white/80' },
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

  /** Muestra además el estado de la base de datos. */
  @Input() withDatabase = false;

  /** Añade al distintivo cuánto lleva encendido el servidor. */
  @Input() withUptime = false;

  /** En la barra, la etiqueta se oculta a la vista en móvil pero sigue para lectores de pantalla. */
  get textClass(): string {
    return this.variant === 'navbar' ? 'sr-only sm:not-sr-only' : '';
  }

  readonly status$: Observable<ServerStatus>;
  readonly database$: Observable<DatabaseStatus>;
  readonly uptime$: Observable<number | null>;

  constructor(private serverStatus: ServerStatusService) {
    this.status$ = this.serverStatus.status$;
    this.database$ = this.serverStatus.database$;
    this.uptime$ = this.serverStatus.uptime$;
  }

  /** Solo tiene sentido junto a "activo": sin servidor no hay tiempo que contar. */
  uptimeLabel(status: ServerStatus, uptimeMs: number | null): string | null {
    if (!this.withUptime || status !== 'online') { return null; }

    return formatUptimeShort(uptimeMs);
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

  /**
   * En la barra de navegación la base solo se muestra cuando hay algo que
   * mirar: un segundo distintivo permanente diciendo "todo bien" es ruido.
   */
  showDatabase(status: DatabaseStatus): boolean {
    if (!this.withDatabase) { return false; }

    return this.variant !== 'navbar' || status === 'unavailable';
  }

  databaseLabel(status: DatabaseStatus): string {
    return this.variant === 'navbar' ? DATABASE_LABELS[status].short : DATABASE_LABELS[status].text;
  }

  databaseTitle(status: DatabaseStatus): string {
    return DATABASE_LABELS[status].text;
  }

  databaseIcon(status: DatabaseStatus): string {
    return DATABASE_LABELS[status].icon;
  }

  /** Se apoya en las clases de estado globales para no repetir paletas. */
  badgeClass(status: ServerStatus): string {
    if (this.variant === 'navbar') { return `chip-on-dark ${LABELS[status].onDark}`; }

    switch (status) {
      case 'online':  return 'chip-success';
      case 'waking':  return 'chip-warning';
      case 'offline': return 'chip-danger';
      default:        return 'chip-neutral';
    }
  }

  databaseBadgeClass(status: DatabaseStatus): string {
    if (this.variant === 'navbar') { return `chip-on-dark ${DATABASE_LABELS[status].onDark}`; }

    switch (status) {
      case 'connected':   return 'chip-success';
      case 'unavailable': return 'chip-danger';
      default:            return 'chip-neutral';
    }
  }

  retry(): void {
    this.serverStatus.retryNow();
  }
}
