import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DatabaseStatus, ServerStatus, ServerStatusService } from '../../core/health/server-status.service';
import { ServerStatusComponent } from '../../shared/ui/server-status/server-status.component';
import { formatUptime, justStarted } from '../../shared/ui/server-status/uptime';

interface ServiceNote {
  text: string;
  tone: string;
  icon: string;
}

/**
 * Qué se le dice al visitante según el estado del servidor. La página pública
 * suele ser justo donde llega quien encontró la API dormida, así que el aviso
 * responde a lo que está pasando ahora y no a un caso genérico.
 */
const SERVICE_NOTES: Record<ServerStatus, ServiceNote> = {
  checking: { text: 'Comprobando si está despierto…', tone: 'border-divider', icon: 'bg-surface-2 text-fg-muted' },
  online: {
    text: 'Ahora mismo está activo, así que puedes ingresar sin esperar.',
    tone: 'border-success/30',
    icon: 'bg-success-tint text-success',
  },
  waking: {
    text: 'Se está iniciando en este momento. Suele tardar cerca de un minuto; el estado se actualiza solo en cuanto responda.',
    tone: 'border-warning/30',
    icon: 'bg-warning-tint text-warning',
  },
  offline: {
    text: 'No está respondiendo. Puede seguir iniciándose o estar caído: se sigue intentando de forma automática, y mientras tanto esta página funciona igual.',
    tone: 'border-danger/30',
    icon: 'bg-danger-tint text-danger',
  },
};

/** Servidor en pie con la base caída: ni "todo bien" ni "servidor caído". */
const DATABASE_DOWN_NOTE: ServiceNote = {
  text: 'El servidor responde, pero sin base de datos la aplicación no puede funcionar.',
  tone: 'border-danger/30',
  icon: 'bg-danger-tint text-danger',
};

const DATABASE_EXPLANATION: Partial<Record<DatabaseStatus, string>> = {
  unavailable:
    'En el plan gratuito las bases de datos caducan pasado un tiempo, así que lo más probable es que haya ' +
    'expirado y tenga que crearse una nueva; también puede tratarse de una caída temporal.',
};

interface Screen {
  title: string;
  description: string;
  image: string;
  alt: string;
  height: number;
}

const SCREENS: Screen[] = [
  {
    title: 'Inventario',
    description:
      'Cifras del negocio arriba —productos, valor del inventario, stock bajo y agotados— y una tabla que se ' +
      'filtra por nombre, categoría o proveedor. Cada producto tiene su propio stock mínimo, y su estado se lee ' +
      'con ícono y palabra, no solo con color.',
    image: 'assets/screens/inventory.png',
    alt: 'Pantalla de inventario con cifras del negocio y tabla de productos',
    height: 969,
  },
  {
    title: 'Punto de venta',
    description:
      'Catálogo con búsqueda y carrito con el total siempre a la vista. No deja vender más de lo que hay, la venta ' +
      'se registra una sola vez aunque se pulse dos veces, y al terminar se descarga el recibo en PDF.',
    image: 'assets/screens/invoices.png',
    alt: 'Pantalla de punto de venta con catálogo y carrito',
    height: 970,
  },
  {
    title: 'Reposición',
    description:
      'Reúne los productos en o por debajo de su mínimo, del más urgente al menos urgente, y sugiere cuántas ' +
      'unidades pedir de cada uno.',
    image: 'assets/screens/management.png',
    alt: 'Listado de productos que necesitan reposición',
    height: 967,
  },
  {
    title: 'Alta de productos',
    description:
      'Incluye una calculadora de precio: a partir del costo por unidad y el margen deseado, propone el precio de venta.',
    image: 'assets/screens/create-product.png',
    alt: 'Formulario de creación de producto',
    height: 969,
  },
  {
    title: 'Usuarios y roles',
    description:
      'Las cuentas las crea un administrador con una contraseña temporal que la persona cambia al primer ingreso. ' +
      'Los permisos se validan en el servidor, no solo en la interfaz.',
    image: 'assets/screens/admin-control-users.png',
    alt: 'Panel de administración de usuarios',
    height: 968,
  },
];

@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [RouterLink, ServerStatusComponent],
  templateUrl: './info.page.html',
})
export default class InfoPage {
  private readonly serverStatus = inject(ServerStatusService);

  /** Contacto para coordinar una demostración. El código no es público, así que no se enlaza un repositorio. */
  protected readonly contactUrl = 'https://www.linkedin.com/in/juan-jose-valbuena-camacho-848549278';
  protected readonly screens = SCREENS;
  protected readonly stack =
    'Angular 17 · TypeScript · Tailwind CSS · Spring Boot 3 · Java 17 · Spring Security · JWT · PostgreSQL · Docker';

  protected readonly status = toSignal(this.serverStatus.status$, { initialValue: 'checking' as ServerStatus });
  protected readonly database = toSignal(this.serverStatus.database$, { initialValue: 'checking' as DatabaseStatus });
  protected readonly uptime = toSignal(this.serverStatus.uptime$, { initialValue: null });

  protected note(): ServiceNote {
    return this.databaseIsDown() ? DATABASE_DOWN_NOTE : SERVICE_NOTES[this.status()];
  }

  protected databaseExplanation(): string | null {
    return this.status() === 'online' ? DATABASE_EXPLANATION[this.database()] ?? null : null;
  }

  /** ¿Estaba en marcha o lo despertó esta visita? Un uptime de segundos delata lo segundo. */
  protected uptimeNote(): string | null {
    if (this.status() !== 'online') { return null; }
    const uptime = this.uptime();
    const elapsed = formatUptime(uptime);
    if (elapsed === null) { return null; }

    return justStarted(uptime)
      ? `Lleva encendido ${elapsed}: lo más probable es que lo haya despertado esta visita.`
      : `Lleva encendido ${elapsed}, así que ya estaba en marcha antes de esta visita.`;
  }

  protected canEnter(): boolean {
    return this.status() === 'online' && !this.databaseIsDown();
  }

  /** Con `<base href="/">` un enlace `#pantallas` iría a la raíz: el salto se hace a mano. */
  protected scrollTo(event: Event, id: string): void {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) { return; }

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  }

  private databaseIsDown(): boolean {
    return this.status() === 'online' && this.database() === 'unavailable';
  }
}
