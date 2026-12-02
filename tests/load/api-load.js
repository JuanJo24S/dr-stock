// Prueba de carga de la API con k6 (https://k6.io).
//
// Simula vendedores que consultan el catálogo y registran ventas. Escribe datos, así que se
// corre en local o staging, nunca en producción:
//
//   docker run --rm -i --network host -e BASE_URL=http://localhost:8080 \
//     -e USERNAME=admin -e PASSWORD=... grafana/k6 run - < tests/load/api-load.js
//
// PROFILE=smoke (1 usuario, 30 s) · average (20 usuarios, por defecto) · stress (60 usuarios)
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

const PROFILES = {
  smoke: [{ duration: '30s', target: 1 }],
  average: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 20 },
    { duration: '15s', target: 0 },
  ],
  stress: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 60 },
    { duration: '30s', target: 0 },
  ],
};

export const options = {
  stages: PROFILES[__ENV.PROFILE || 'average'],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{endpoint:catalog}': ['p(95)<300'],
    'http_req_duration{endpoint:sale}': ['p(95)<500'],
  },
};

const JSON_HEADERS = { headers: { 'Content-Type': 'application/json' } };

export function setup() {
  const login = http.post(`${BASE_URL}/api/auth/login`,
    JSON.stringify({ username: __ENV.USERNAME, password: __ENV.PASSWORD }), JSON_HEADERS);
  check(login, { 'login 200': (r) => r.status === 200 });
  const session = login.json();
  if (session.user.mustChangePassword) {
    throw new Error('La cuenta debe cambiar su contraseña antes de la prueba de carga');
  }
  const auth = { headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } };
  // Producto con stock de sobra para que las ventas no se agoten durante la prueba.
  const product = http.post(`${BASE_URL}/api/products`, JSON.stringify({
    name: `Carga ${Date.now()}`, price: 1000, stock: 1000000, minStock: 1, category: 'Pruebas',
  }), auth);
  check(product, { 'producto creado': (r) => r.status === 201 });
  return { token: session.token, productId: product.json('id') };
}

export default function (data) {
  const auth = {
    headers: { Authorization: `Bearer ${data.token}`, 'Content-Type': 'application/json' },
  };

  const catalog = http.get(`${BASE_URL}/api/products`, { ...auth, tags: { endpoint: 'catalog' } });
  check(catalog, { 'catálogo 200': (r) => r.status === 200 });
  sleep(1);

  // Uno de cada tres recorridos termina en venta.
  if (Math.random() < 1 / 3) {
    const sale = http.post(`${BASE_URL}/api/sales`, JSON.stringify({
      items: [{ productId: data.productId, quantity: 1 }],
    }), { ...auth, tags: { endpoint: 'sale' } });
    check(sale, { 'venta 201': (r) => r.status === 201 });
  }
  sleep(1);
}

export function teardown(data) {
  http.del(`${BASE_URL}/api/products/${data.productId}`, null, {
    headers: { Authorization: `Bearer ${data.token}` },
  });
}
