import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, map, shareReplay, timer } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * `checking` es el arranque: todavía no hay respuesta del servidor y no se
 * puede afirmar ni que está caído ni que está vivo.
 * `waking` significa que no respondió pero se sigue intentando, que es el caso
 * habitual del plan gratuito saliendo de la suspensión.
 */
export type ServerStatus = 'checking' | 'online' | 'waking' | 'offline';

/**
 * Estado de la base de datos, informado por la API. `unknown` es cuando el
 * servidor no responde: desde el cliente no hay forma de saber si la base
 * sigue viva, y suponerlo sería inventar.
 */
export type DatabaseStatus = 'checking' | 'connected' | 'unavailable' | 'unknown';

/** Respuesta de la API, tanto por HTTP como por WebSocket. */
interface HealthPayload {
  status?: string;
  database?: string;
  uptimeMs?: number;
}

/** Cada cuánto se recalcula el tiempo encendido para mostrarlo. */
const UPTIME_TICK_MS = 20_000;

/** Sin señal durante este tiempo, la conexión se da por muerta. */
const HEARTBEAT_TIMEOUT_MS = 60_000;

/** Espera entre reintentos: crece hasta el último valor y ahí se queda. */
const RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 20_000, 30_000];

/** A partir de aquí se deja de hablar de "despertando" y se asume caído. */
const WAKING_GRACE_MS = 90_000;

/**
 * Cada cuánto se vuelve a llamar al backend mientras la aplicación está
 * abierta y visible. El latido del WebSocket viaja del servidor al cliente, y
 * lo que cuenta como actividad para no suspender el servicio son las
 * peticiones entrantes: por eso el cliente también toca la puerta.
 */
const KEEP_ALIVE_MS = 4 * 60_000;

@Injectable({ providedIn: 'root' })
export class ServerStatusService {

  private readonly status = new BehaviorSubject<ServerStatus>('checking');
  private readonly database = new BehaviorSubject<DatabaseStatus>('checking');

  /**
   * Momento en que arrancó el servidor, según el reloj local.
   *
   * Se guarda el instante de arranque y no el tiempo transcurrido para poder
   * recalcularlo entre latidos sin que se quede viejo, y para no depender de
   * que el reloj del servidor coincida con el del navegador.
   */
  private readonly bootedAt = new BehaviorSubject<number | null>(null);

  /** Estado observable del backend. Emite el valor actual al suscribirse. */
  readonly status$: Observable<ServerStatus> = this.status.asObservable();

  /** Estado observable de la base de datos. */
  readonly database$: Observable<DatabaseStatus> = this.database.asObservable();

  /** Milisegundos que lleva encendido el servidor, o `null` si no se sabe. */
  readonly uptime$: Observable<number | null> = combineLatest([
    this.bootedAt,
    timer(0, UPTIME_TICK_MS),
  ]).pipe(
    map(([bootedAt]) => (bootedAt === null ? null : Date.now() - bootedAt)),
    // Un solo temporizador para todos los suscriptores.
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private socket: WebSocket | null = null;
  private retryAttempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;

  /** Momento del primer intento fallido, para diferenciar "despertando" de "caído". */
  private unreachableSince: number | null = null;

  private started = false;

  constructor(private http: HttpClient) {}

  get current(): ServerStatus {
    return this.status.value;
  }

  get currentDatabase(): DatabaseStatus {
    return this.database.value;
  }

  get currentUptime(): number | null {
    return this.bootedAt.value === null ? null : Date.now() - this.bootedAt.value;
  }

  /**
   * Arranca el monitoreo. Se llama una sola vez, al iniciar la aplicación: la
   * primera petición HTTP también sirve para despertar el servidor antes de
   * que el usuario intente iniciar sesión.
   */
  start(): void {
    if (this.started || typeof window === 'undefined') { return; }

    this.started = true;
    this.ping();
    this.connect();
    this.keepAlive();
    this.watchBrowser();
  }

  /** Fuerza una comprobación inmediata, sin esperar al siguiente reintento. */
  retryNow(): void {
    this.clearTimer('retry');
    this.retryAttempt = 0;
    this.ping();
    this.connect();
  }

  /**
   * Mantiene el servicio despierto mientras alguien lo está usando. Solo actúa
   * con la pestaña visible: una pestaña olvidada en segundo plano no debería
   * consumir las horas del plan gratuito.
   */
  private keepAlive(): void {
    setInterval(() => {
      if (document.visibilityState === 'visible') { this.ping(); }
    }, KEEP_ALIVE_MS);
  }

  /**
   * Al volver a la pestaña o al recuperar la red conviene comprobar de
   * inmediato: mientras estuvo en segundo plano el navegador ralentiza los
   * temporizadores, y tras suspender el equipo el socket suele estar muerto
   * aunque el navegador todavía no lo sepa.
   */
  private watchBrowser(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { this.retryNow(); }
    });

    window.addEventListener('online', () => this.retryNow());
    window.addEventListener('offline', () => this.markUnreachable());
  }

  /**
   * Sondeo HTTP. Cubre el caso de que el WebSocket esté bloqueado por un proxy
   * y, sobre todo, despierta al servidor suspendido.
   */
  private ping(): void {
    this.http.get<HealthPayload>(`${environment.apiUrl}/health`).subscribe({
      next: (payload) => this.markOnline(payload),
      error: () => this.markUnreachable(),
    });
  }

  private connect(): void {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    let socket: WebSocket;
    try {
      socket = new WebSocket(this.buildSocketUrl());
    } catch {
      this.markUnreachable();
      this.scheduleRetry();
      return;
    }

    this.socket = socket;

    socket.onopen = () => {
      this.retryAttempt = 0;
      this.armWatchdog();
    };

    // Cada latido del servidor renueva el plazo del watchdog y trae consigo el
    // estado de la base, que puede cambiar sin que la conexión se caiga.
    socket.onmessage = (event) => {
      this.markOnline(this.parse(event.data));
      this.armWatchdog();
    };

    socket.onerror = () => socket.close();

    socket.onclose = () => {
      this.clearTimer('watchdog');
      if (this.socket === socket) { this.socket = null; }
      this.markUnreachable();
      this.scheduleRetry();
    };
  }

  /**
   * El servidor puede quedar inalcanzable sin que el navegador lo note (la
   * conexión sigue "abierta" pero no llega nada). El watchdog corta esa
   * situación cuando pasa demasiado tiempo sin latidos.
   */
  private armWatchdog(): void {
    this.clearTimer('watchdog');
    this.watchdogTimer = setTimeout(() => this.socket?.close(), HEARTBEAT_TIMEOUT_MS);
  }

  private scheduleRetry(): void {
    if (this.retryTimer) { return; }

    const delay = RETRY_DELAYS_MS[Math.min(this.retryAttempt, RETRY_DELAYS_MS.length - 1)];
    this.retryAttempt++;

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      // El ping va primero: mantiene despierto al servidor aunque el
      // WebSocket no logre establecerse.
      this.ping();
      this.connect();
    }, delay);
  }

  private markOnline(payload?: HealthPayload): void {
    this.unreachableSince = null;
    this.setStatus('online');

    // Si la API respondió pero no informó el estado de la base, no se afirma
    // nada: es preferible "desconocido" a un "conectada" sin respaldo.
    this.database.next(payload?.database === 'connected' ? 'connected'
      : payload?.database === 'unavailable' ? 'unavailable'
      : 'unknown');

    this.bootedAt.next(
      typeof payload?.uptimeMs === 'number' && payload.uptimeMs >= 0
        ? Date.now() - payload.uptimeMs
        : null
    );
  }

  /** El servidor manda JSON; un mensaje ilegible se trata como sin datos. */
  private parse(data: unknown): HealthPayload | undefined {
    if (typeof data !== 'string') { return undefined; }

    try {
      return JSON.parse(data) as HealthPayload;
    } catch {
      return undefined;
    }
  }

  private markUnreachable(): void {
    if (this.status.value === 'online') {
      // Acaba de perderse: vuelve a la fase de espera antes de darlo por caído.
      this.unreachableSince = null;
    }

    this.unreachableSince ??= Date.now();

    const waitedTooLong = Date.now() - this.unreachableSince > WAKING_GRACE_MS;
    this.setStatus(waitedTooLong ? 'offline' : 'waking');

    // Sin servidor no hay forma de consultar la base ni de saber su arranque.
    this.database.next('unknown');
    this.bootedAt.next(null);
  }

  private setStatus(next: ServerStatus): void {
    if (this.status.value !== next) { this.status.next(next); }
  }

  private clearTimer(which: 'retry' | 'watchdog'): void {
    const timer = which === 'retry' ? this.retryTimer : this.watchdogTimer;
    if (timer) { clearTimeout(timer); }

    if (which === 'retry') { this.retryTimer = null; } else { this.watchdogTimer = null; }
  }

  /** Deriva ws(s)://host/ws/health de la URL de la API, sin configuración aparte. */
  private buildSocketUrl(): string {
    const apiUrl = new URL(environment.apiUrl, window.location.origin);
    const protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';

    return `${protocol}//${apiUrl.host}/ws/health`;
  }
}
