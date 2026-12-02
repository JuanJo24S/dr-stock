# Checklist de lanzamiento — DR Stock

Revisión legal y de confianza antes de usar la aplicación con un negocio real. **No es asesoría
legal:** los textos finales (aviso de privacidad, política de tratamiento) los revisa un abogado.
Referencia principal: Ley 1581 de 2012 (protección de datos personales, Colombia) y su Decreto
1377 de 2013.

Contexto: DR Stock es una herramienta interna de un negocio. No tiene registro público, ni pagos,
ni suscripciones, ni publicidad, ni analítica, ni tienda de aplicaciones. El único dato personal de
terceros que guarda es el del **cliente que compra**, opcional en cada venta: nombre, teléfono,
correo y ciudad. De los empleados guarda nombre de usuario, rol y hash de la contraseña.

## Hallazgos (bloqueantes primero)

| # | Sección | Hallazgo | Severidad | Corrección propuesta | Estado |
|---|---|---|---|---|---|
| 1 | Consentimiento | Los datos del cliente se piden en la caja sin informarle para qué se usan ni pedirle autorización (Ley 1581, art. 9 y 12) | Bloqueante | Mostrar junto a los campos del cliente un aviso corto ("Usamos estos datos solo para emitir tu recibo…") y una casilla **sin marcar** "El cliente autorizó el tratamiento de sus datos"; sin ella, la venta se registra sin datos del cliente | Requiere decisión del negocio |
| 2 | Documentos | No existe aviso de privacidad ni política de tratamiento de datos, ni datos de contacto del responsable para consultas y reclamos | Bloqueante | Redactar la política (qué datos, finalidad, derechos, canal de contacto, responsable) y enlazarla desde el recibo y la página de presentación | Pendiente (dueño del negocio + abogado) |
| 3 | Derechos del titular | Un cliente puede pedir que se borren o corrijan sus datos y hoy no hay cómo hacerlo desde la aplicación | Mayor | Acción de administrador para anonimizar los datos del cliente de una venta (se conservan importes y productos, que son registros contables) | Pendiente |
| 4 | Retención | No hay un plazo definido para los datos de clientes; quedan para siempre | Mayor | Definir el plazo (por ejemplo, el que exige la normativa contable para soportes de venta) y un proceso que anonimice al vencer | Pendiente |
| 5 | Terceros | Render (hosting y base, en EE. UU.) recibe los datos: es una transmisión internacional que debe declararse en la política | Mayor | Mencionarlo en la política y revisar las condiciones de tratamiento de datos de Render | Pendiente |
| 6 | Terceros | La tipografía Poppins se carga desde Google Fonts: cada visita envía la IP del usuario a Google | Menor | Alojar la fuente en el propio frontend (licencia SIL OFL lo permite) y quitar los dominios de Google de la CSP | Pendiente |
| 7 | Minimización | La ciudad del cliente no se usa en el recibo más que como dato informativo | Menor | Confirmar con el negocio si hace falta; si no, quitar el campo | Requiere decisión |
| 8 | Credenciales | La contraseña inicial `admin123` aparece en un comentario de `V2__seed_data.sql` (no se puede editar una migración aplicada) | Menor | Mitigado: el servidor obliga a cambiarla en el primer ingreso (V3) | Corregido |

## Lo que ya cumple

- **Solo datos necesarios:** los datos del cliente son opcionales; una venta sin ellos sale como
  "Consumidor final". No se piden documento de identidad, fecha de nacimiento ni otros datos.
- **Sin rastreadores:** no hay analítica, publicidad, chat ni cookies; la sesión vive en el
  navegador del empleado y no se comparte.
- **Contraseñas:** se guardan con BCrypt; ningún administrador conoce la contraseña definitiva de
  otra persona (las temporales se cambian en el primer ingreso).
- **Mensajes honestos:** la página de presentación describe lo que la aplicación hace y las pruebas
  lo comprueban (venta única ante doble clic, bloqueo de sobreventa, estado real del servidor).
- **Licencias del código:** dependencias directas del frontend con licencias permisivas (Angular,
  zone.js, Tailwind, jsPDF, jspdf-autotable y Bootstrap Icons: MIT; RxJS: Apache-2.0; tslib: 0BSD).
  Backend: Spring Boot, Flyway y jjwt (Apache-2.0), driver de PostgreSQL (BSD-2) e Hibernate ORM 6.6
  (LGPL-2.1: copyleft débil que permite usarlo como biblioteca sin publicar el código propio, siempre
  que no se modifique Hibernate). Las capturas del README son de la propia aplicación.
- **Accesibilidad:** etiquetas visibles en todos los campos, errores asociados con
  `aria-describedby`, foco visible, navegación por teclado y estado del stock con ícono y palabra
  (no solo color). Resultado de axe en [`release-report.md`](release-report.md).

## Último paso

Antes de usarla con clientes reales: un abogado revisa el aviso de privacidad y la política de
tratamiento, y el negocio decide los puntos 1, 4 y 7. Guardar este documento con el release, con
quién revisó cada punto y cuándo.
