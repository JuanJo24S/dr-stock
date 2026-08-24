import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, combineLatest, map } from 'rxjs';
import { DatabaseStatus, ServerStatus, ServerStatusService } from '../service/server-status.service';
import { ServerStatusComponent } from '../shared/server-status/server-status.component';
import { formatUptime, justStarted } from '../shared/server-status/uptime';

/**
 * Qué se le dice al visitante según el estado del servidor. La página pública
 * suele ser justo donde se cae quien encontró la API dormida, así que el aviso
 * responde a lo que está pasando en ese momento y no a un caso genérico.
 */
const DEMO_NOTE: Record<ServerStatus, { text: string; tone: string; icon: string }> = {
  checking: {
    text: 'Comprobando si está despierto…',
    tone: 'border-slate-200 bg-slate-50',
    icon: 'bg-slate-100 text-slate-500',
  },
  online: {
    text: 'Ahora mismo está activo, así que puedes ingresar sin esperar.',
    tone: 'border-emerald-200 bg-emerald-50/60',
    icon: 'bg-emerald-100 text-emerald-600',
  },
  waking: {
    text: 'Se está iniciando en este momento. Suele tardar cerca de un minuto; ' +
          'el estado de aquí al lado se actualiza solo en cuanto responda.',
    tone: 'border-amber-200 bg-amber-50/60',
    icon: 'bg-amber-100 text-amber-600',
  },
  offline: {
    text: 'No está respondiendo. Puede seguir iniciándose o estar caído: se sigue ' +
          'intentando de forma automática, y mientras tanto esta página funciona igual.',
    tone: 'border-rose-200 bg-rose-50/60',
    icon: 'bg-rose-100 text-rose-600',
  },
};

/**
 * Aviso cuando el servidor responde pero la base no. Se trata aparte porque
 * no es ni "todo bien" ni "servidor caído": el servicio está en pie y aun así
 * no se puede usar.
 */
const DATABASE_DOWN_NOTE = {
  text: 'El servidor responde, pero sin base de datos la aplicación no puede funcionar.',
  tone: 'border-rose-200 bg-rose-50/60',
  icon: 'bg-rose-100 text-rose-600',
};

/**
 * Qué se dice de la base de datos. Solo aplica con el servidor respondiendo:
 * si no responde, no hay forma de consultarla y no se afirma nada.
 */
const DATABASE_NOTE: Partial<Record<DatabaseStatus, string>> = {
  unavailable:
    'En el plan gratuito las bases de datos caducan pasado un tiempo, así que lo más ' +
    'probable es que haya expirado y tenga que crearse una nueva; también puede ' +
    'tratarse de una caída temporal.',
};

interface Screen {
  title: string;
  description: string;
  image: string;
  alt: string;
}

@Component({
  selector: 'app-info',
  standalone: true,
  imports: [CommonModule, ServerStatusComponent],
  templateUrl: './info.component.html',
  styleUrl: './info.component.css',
})
export default class InfoComponent {

  /** Estado del servidor, para que el aviso sobre la demo diga la verdad. */
  readonly status$: Observable<ServerStatus>;

  /**
   * Vía de contacto para coordinar una demostración en vivo. El código fuente
   * no se comparte, así que no se enlaza ningún repositorio.
   */
  readonly contactUrl =
    'https://www.linkedin.com/in/juan-jose-valbuena-camacho-848549278';

  readonly demoNote = DEMO_NOTE;
  readonly databaseNote = DATABASE_NOTE;

  /** Estado de la base, para explicar por qué la aplicación puede no responder. */
  readonly database$: Observable<DatabaseStatus>;

  /** Las dos señales juntas: la plantilla necesita decidir con ambas. */
  readonly health$: Observable<{ status: ServerStatus; database: DatabaseStatus }>;

  /** Milisegundos encendido, para contar desde cuándo está en marcha. */
  readonly uptime$: Observable<number | null>;

  readonly stack = [
    'Angular 17', 'TypeScript', 'Tailwind CSS',
    'Spring Boot 3.3', 'Java 17', 'Spring Security', 'JWT',
    'PostgreSQL', 'Docker',
  ];

  readonly screens: Screen[] = [
    {
      title: 'Inventario',
      description:
        'Los indicadores resumen el estado del negocio: productos registrados, valor total del ' +
        'inventario y alertas de reposición. La tabla filtra por nombre, categoría o proveedor, y ' +
        'el nivel de stock se comunica con color e ícono para interpretarlo sin leer la cifra.',
      image: 'assets/screens/inventory.png',
      alt: 'Panel de inventario con indicadores y tabla de productos',
    },
    {
      title: 'Punto de venta',
      description:
        'El flujo de venta completo en una pantalla: catálogo buscable, datos del cliente y carrito ' +
        'con el total siempre visible. Al agregar productos se valida el stock disponible ' +
        'considerando lo que ya está en el carrito.',
      image: 'assets/screens/invoices.png',
      alt: 'Pantalla de punto de venta con carrito de compra',
    },
    {
      title: 'Alertas de stock',
      description:
        'Reúne los productos por debajo del umbral, ordenados de más a menos crítico, y calcula ' +
        'cuántas unidades faltan en total para volver a un nivel saludable.',
      image: 'assets/screens/management.png',
      alt: 'Listado de productos que necesitan reposición',
    },
    {
      title: 'Alta de productos',
      description:
        'Incluye una calculadora de precio sugerido: a partir del costo por unidad y el margen de ' +
        'ganancia deseado, devuelve el precio de venta.',
      image: 'assets/screens/create-product.png',
      alt: 'Formulario de creación de producto',
    },
    {
      title: 'Usuarios y roles',
      description:
        'La gestión de cuentas está restringida al rol de administrador, con la validación aplicada ' +
        'en el servidor y no solo en la interfaz. No existe registro público: las cuentas las crea ' +
        'un administrador.',
      image: 'assets/screens/admin-control-users.png',
      alt: 'Panel de administración de usuarios',
    },
  ];

  constructor(private router: Router, private serverStatus: ServerStatusService) {
    this.status$ = this.serverStatus.status$;
    this.database$ = this.serverStatus.database$;
    this.health$ = combineLatest([this.status$, this.database$]).pipe(
      map(([status, database]) => ({ status, database }))
    );
    this.uptime$ = this.serverStatus.uptime$;
  }

  /**
   * Responde a la pregunta que de verdad importa: ¿estaba en marcha, o lo
   * levantó esta visita? Un uptime de segundos delata lo segundo, y es la
   * señal de que el servicio pasa dormido la mayor parte del tiempo.
   */
  uptimeNote(uptimeMs: number | null): string | null {
    const encendido = formatUptime(uptimeMs);
    if (encendido === null) { return null; }

    return justStarted(uptimeMs)
      ? `Lleva encendido ${encendido}: lo más probable es que lo haya despertado esta visita.`
      : `Lleva encendido ${encendido}, así que ya estaba en marcha antes de esta visita.`;
  }

  /**
   * El aviso combina las dos señales: un servidor en pie con la base caída no
   * es un servicio disponible, y pintarlo en verde invitaría a entrar a una
   * aplicación que va a fallar.
   */
  note(status: ServerStatus, database: DatabaseStatus) {
    return this.databaseIsDown(status, database) ? DATABASE_DOWN_NOTE : DEMO_NOTE[status];
  }

  canEnter(status: ServerStatus, database: DatabaseStatus): boolean {
    return status === 'online' && !this.databaseIsDown(status, database);
  }

  private databaseIsDown(status: ServerStatus, database: DatabaseStatus): boolean {
    return status === 'online' && database === 'unavailable';
  }

  goToLogin() {
    this.router.navigate(['/auth']);
  }
}
