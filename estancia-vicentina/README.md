# Estancia Vicentina

Sitio de tres páginas en HTML, CSS y JavaScript. La web incluye el proyecto, el plano del loteo, las condiciones de pago y los formularios de consulta y newsletter. Se publica como sitio estático y no requiere compilación.

## Estado de la entrega

| Parte | Estado |
| --- | --- |
| Portada | El título incluye “Financiación propia”. Los botones llevan al loteo y al formulario de reservas. |
| Loteo | El plano abre en otra pestaña. La leyenda muestra Raíz, Origen, Encuentro y Reserva. La disponibilidad se confirma al consultar. |
| Contacto comercial | Teléfono y WhatsApp configurados con el número 5493584191235. Correo: ventas@estanciavicentina.com.ar. |
| Consulta y newsletter | Interfaz y envío JSON preparados. Faltan las dos rutas del servidor y su conexión a la base, CRM o proveedor de newsletter. |
| Medición | Eventos y controles de consentimiento preparados. Falta configurar y probar el contenedor de GTM y las etiquetas de las cuentas. |
| Dominio y redes | Falta cargar la URL pública definitiva y los enlaces reales a redes y perfiles individuales. |

## Archivos principales

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Portada, presentación, ubicación y equipo. |
| `loteo.html` | Categorías, plano y servicios del barrio. |
| `contacto.html` | Condiciones de pago y formulario de consulta. |
| `configuracion.js` | Textos, contacto, redes, plano, URLs de formularios, dominio y GTM. |
| `EDITOR.html` | Editor visual que genera una copia de `configuracion.js`. |
| `assets/css/styles.css` | Diseño, tipografías, animaciones y adaptación a celular. |
| `assets/js/app.js` | Aplica la configuración, maneja el menú y envía los formularios. |
| `assets/js/analytics.js` | Gestiona consentimiento, atribución y eventos para GTM. |
| `assets/images/` | Fotografías, logo, mapa y plano. |

## Para Modificaciones futuras · Cómo editar y publicar

1. Abrí `EDITOR.html` desde la carpeta descomprimida, modificá los campos y guardá. El editor descarga un archivo `configuracion.js`. Reemplazá con él el que está junto a `index.html`. También podés editar directamente ese archivo.
2. Para cambiar “Financiación propia”, editá `textos.hero_financiacion`. Para cambiar el subtítulo del loteo, editá `textos.loteo_italica`. El navegador toma estos valores al cargar. Si cambiás un título, actualizá también su texto inicial en el HTML correspondiente.
3. Para cambiar el plano, guardá la imagen nueva en `assets/images/` y actualizá `plano.imagen`. La página usa esa ruta tanto para mostrarlo como para abrirlo ampliado. El mapa de ubicación de la portada se configura por separado en `index.html`; su archivo actual es `assets/images/ubicacion.webp.png`.
4. Para mostrar un botón de LinkedIn, pegá la URL HTTPS del perfil individual en `linkedin`. Si el campo está vacío, el botón queda oculto.
5. Subí los cambios al repositorio conectado a Vercel. La carpeta raíz del proyecto debe ser la que contiene `index.html`, `configuracion.js` y `assets/`. Si el repositorio los contiene dentro de `estancia-vicentina`, usá esa subcarpeta como raíz. No hay comando de compilación.
6. Cuando termine la publicación, abrí la URL pública en computadora y celular. Comprobá la portada, los dos botones, el menú móvil y la apertura del plano.

Para revisar en local con Python instalado, abrí una terminal en la carpeta de `index.html`, ejecutá `python -m http.server 8000` y entrá a `http://localhost:8000/`. En Windows también podés usar `py -m http.server 8000`.

## Para Raúl · Conectar los formularios

Hay dos formularios independientes. El de **contacto** vive en `contacto.html`. El de **newsletter** aparece en el pie de las tres páginas y las tres instancias usan la misma ruta.

Implementá dos rutas de servidor y cargá sus direcciones en `configuracion.js`. Este ejemplo sirve si ambas están en el mismo dominio y en estas rutas exactas:

```js
"formularios": {
  "contactoEndpoint": "/api/contacto",
  "newsletterEndpoint": "/api/newsletter"
}
```

Podés usar otras rutas o URLs HTTPS completas. Si usás PHP y SMTP en un servidor separado, poné aquí las URLs de ese servidor. Para solicitudes entre dominios, habilitá el origen de la web, el método `POST`, la solicitud previa `OPTIONS` y el encabezado `Content-Type`.

Mientras una ruta esté vacía, su formulario muestra un aviso y ofrece el correo de contacto. Completar el correo comercial en la configuración no activa los envíos por sí solo.

### Qué recibe el servidor

Ambos formularios hacen `POST` con `Content-Type: application/json`.

Ejemplo de consulta:

```json
{
  "nombre": "Persona de prueba",
  "email": "prueba@example.com",
  "telefono": "3580000000",
  "lote": "raiz",
  "mensaje": "Quisiera consultar disponibilidad.",
  "website": "",
  "form_id": "contacto",
  "event_id": "identificador-generado-por-el-navegador",
  "attribution": {}
}
```

Ejemplo de newsletter:

```json
{
  "email": "prueba@example.com",
  "form_id": "newsletter",
  "event_id": "otro-identificador-generado-por-el-navegador",
  "attribution": {}
}
```

Validá los campos también en el servidor:

- **Contacto:** `nombre`, `email` y `telefono` son obligatorios. El frontend admite hasta 100 caracteres de nombre, 254 de email y entre 6 y 30 de teléfono. Guardá el teléfono como texto para conservar prefijos y signos.
- **Motivo:** `lote` admite `raiz`, `origen`, `encuentro`, `reserva`, `general` o una cadena vacía. Los valores internos van en minúsculas y sin tilde.
- **Mensaje:** es opcional y admite hasta 3.000 caracteres.
- **Campo antispam:** `website` pertenece al formulario de contacto y debe llegar vacío. Aplicá además límites de frecuencia en el servidor.
- **Newsletter:** validá el email y evitá altas duplicadas de la misma dirección. Configurá el mecanismo de baja con el proveedor elegido.
- **Atribución:** `attribution` puede llegar vacío. Si hay consentimiento y parámetros de campaña, puede incluir `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `gclid`, `gbraid`, `wbraid` y `fbclid`.

### Guardado, reintentos y respuesta

1. Validá el contenido y guardá la consulta en la base o CRM, o aceptala en una cola persistente. Para el newsletter, registrá la suscripción en su lista correspondiente.
2. Usá `event_id` como identificador único de envío en el servidor. Si la respuesta se pierde y la persona reintenta con los mismos datos en la misma página, el frontend reutiliza el identificador. Si ese envío ya fue guardado, devolvé la confirmación previa sin duplicar el registro ni la notificación. Una recarga de página inicia un intento nuevo.
3. **Éxito:** respondé con HTTP `200` o `201`, `Content-Type: application/json` y `{"ok":true}`. El navegador necesita ese JSON para mostrar el agradecimiento. Una respuesta vacía, una redirección o una página HTML no confirman el envío.
4. **Error:** respondé con un código `4xx` o `5xx` y `{"ok":false}`. El navegador espera hasta 15 segundos y conserva los campos si no recibe confirmación.
5. Guardá las credenciales de base de datos, SMTP y servicios externos en el servidor. `configuracion.js` es público.

## Para Raúl · Conectar Meta Ads y Google Ads

Cargá el dominio público definitivo en `sitio.url` y el identificador del contenedor en `medicion.gtmId`. Dejá `medicion.debug` en `false` en producción. Los identificadores de GA4, Google Ads y Meta, junto con sus etiquetas, se configuran dentro del contenedor de Google Tag Manager.

Con un ID válido, el sitio muestra el aviso de medición y carga GTM después de aceptar. La elección dura la sesión. “Preferencias de medición” permite cambiarla. Si se rechaza, el formulario puede enviarse igualmente y `attribution` viaja vacío. Con el ID de GTM vacío se pueden inspeccionar eventos locales, pero no se carga el contenedor.

| Evento | Cuándo ocurre | Qué medir |
| --- | --- | --- |
| `cta_click` | Clic en un botón etiquetado, por ejemplo Reservar | Interés en el llamado a la acción |
| `plan_open` | Clic para abrir el plano | Interés en el loteo |
| `whatsapp_click`, `phone_click`, `email_click` | Clic en un medio de contacto | Intención de contacto |
| `form_start` | Primera edición de un formulario | Inicio del formulario |
| `form_submit` | Inicio de un envío válido a una ruta configurada | Intento de envío |
| `generate_lead` | El servidor confirmó una consulta de contacto | Conversión principal de consulta |
| `newsletter_signup` | El servidor confirmó una suscripción | Conversión separada de newsletter |
| `form_error`, `form_unavailable` | Falló la confirmación o falta la ruta | Diagnóstico |

En GTM, creá un disparador de evento personalizado con el nombre exacto `generate_lead`. Usalo para GA4, la acción de conversión de consulta de Google Ads y el evento `Lead` de Meta. Para la misma consulta, elegí una sola vía de contabilización principal en Google Ads si también importás conversiones de GA4. El newsletter tiene su propio disparador, `newsletter_signup`.

Los eventos pueden incluir `page_type`, `page_path`, `label`, `form_id`, `lot_type`, `event_id` y `error_type`, según corresponda. Mantené nombre, teléfono, correo y mensaje fuera de las etiquetas publicitarias. El proyecto no incluye integración de servidor con Meta CAPI.

## Prueba final antes de activar campañas

- **Portada y navegación:** verificar en celular y computadora que se lean las tres líneas del título, incluida “Financiación propia”. Probar VER LOTE, RESERVAR y el menú móvil.
- **Plano:** abrirlo en otra pestaña y comprobar `plan_open` en la vista previa del contenedor después de aceptar la medición.
- **Motivo de consulta:** entrar desde CONSULTAR LOTES en la sección de Origen. Debe quedar seleccionado “Lotes Origen”. Probar también `contacto.html?lote=raiz#consulta`.
- **Consulta real de prueba:** enviarla, comprobar el registro en la base o CRM y verificar una sola conversión `generate_lead`. Si se configuró aviso por correo, comprobar también su recepción.
- **Newsletter:** enviar una dirección de prueba, verificar el alta en la lista y comprobar `newsletter_signup`.
- **Fallo y reintento:** en un entorno de prueba, simular una respuesta fallida. Debe conservarse el contenido y no debe registrarse una conversión. Si el primer envío se guardó pero la respuesta se perdió, comprobar que el reintento no duplique el registro.
- **Consentimiento:** probar aceptar y rechazar en sesiones separadas. Verificar que tras rechazar no se cargue GTM y que la consulta siga llegando sin atribución.
- **Cuentas publicitarias:** verificar los eventos en la vista previa de GTM y en las herramientas de prueba de las cuentas antes de activar la pauta.