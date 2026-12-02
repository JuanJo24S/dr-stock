import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { ServerStatusService } from './server-status.service';
import { environment } from '../../../environments/environment';

const HEALTH_URL = `${environment.apiUrl}/health`;

/** WebSocket de mentira: deja disparar los eventos a mano desde el test. */
class FakeWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  readyState = FakeWebSocket.CONNECTING;

  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
  }

  open(): void {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }

  emit(data: unknown): void {
    this.onmessage?.({ data });
  }

  close(): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.();
  }
}

describe('ServerStatusService', () => {

  let service: ServerStatusService;
  let httpMock: HttpTestingController;
  let originalWebSocket: typeof WebSocket;

  beforeEach(() => {
    originalWebSocket = window.WebSocket;
    FakeWebSocket.instances = [];
    (window as unknown as { WebSocket: unknown }).WebSocket = FakeWebSocket;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ServerStatusService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    (window as unknown as { WebSocket: unknown }).WebSocket = originalWebSocket;
  });

  it('arranca sin afirmar nada sobre el servidor', () => {
    expect(service.current).toBe('checking');
    expect(service.currentDatabase).toBe('checking');
  });

  it('consulta el estado apenas se inicia, para ir despertando el servidor', () => {
    service.start();

    const request = httpMock.expectOne(HEALTH_URL);
    expect(request.request.method).toBe('GET');
  });

  it('marca el servidor y la base como activos cuando la API responde', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    expect(service.current).toBe('online');
    expect(service.currentDatabase).toBe('connected');
  });

  it('informa la base caída aunque la API responda', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'unavailable' });

    expect(service.current).toBe('online');
    expect(service.currentDatabase).toBe('unavailable');
  });

  it('no afirma que la base está bien si la API no lo informa', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online' });

    expect(service.currentDatabase).toBe('unknown');
  });

  it('deduce desde cuándo está encendido el servidor', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected', uptimeMs: 90_000 });

    // Se compara con margen: entre la respuesta y la lectura pasa tiempo real.
    expect(service.currentUptime).toBeGreaterThanOrEqual(90_000);
    expect(service.currentUptime).toBeLessThan(95_000);
  });

  it('no inventa un tiempo encendido si la API no lo informa', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    expect(service.currentUptime).toBeNull();
  });

  it('olvida el tiempo encendido cuando el servidor deja de responder', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected', uptimeMs: 90_000 });

    const socket = FakeWebSocket.instances[0];
    socket.open();
    socket.close();

    expect(service.currentUptime).toBeNull();
  });

  it('trata la falta de respuesta como "iniciando", no como caído', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).error(new ProgressEvent('error'), { status: 0 });

    expect(service.current).toBe('waking');
    expect(service.currentDatabase).toBe('unknown');
  });

  it('abre el WebSocket derivando la URL de la API', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    expect(FakeWebSocket.instances.length).toBe(1);
    expect(FakeWebSocket.instances[0].url).toMatch(/^wss?:\/\/.+\/ws\/health$/);
  });

  it('actualiza el estado con cada latido del WebSocket', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    const socket = FakeWebSocket.instances[0];
    socket.open();
    socket.emit(JSON.stringify({ status: 'online', database: 'unavailable' }));

    expect(service.currentDatabase).toBe('unavailable');
  });

  it('sobrevive a un mensaje ilegible sin romper el estado', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    const socket = FakeWebSocket.instances[0];
    socket.open();
    socket.emit('esto no es json');

    expect(service.current).toBe('online');
    expect(service.currentDatabase).toBe('unknown');
  });

  it('vuelve a "iniciando" si el socket se cierra', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    const socket = FakeWebSocket.instances[0];
    socket.open();
    socket.close();

    expect(service.current).toBe('waking');
    expect(service.currentDatabase).toBe('unknown');
  });

  it('reintenta de inmediato cuando se le pide', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).error(new ProgressEvent('error'), { status: 0 });

    service.retryNow();

    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });
    expect(service.current).toBe('online');
  });

  it('no vuelve a arrancar si ya está en marcha', () => {
    service.start();
    httpMock.expectOne(HEALTH_URL).flush({ status: 'online', database: 'connected' });

    service.start();

    httpMock.expectNone(HEALTH_URL);
    expect(FakeWebSocket.instances.length).toBe(1);
  });
});
