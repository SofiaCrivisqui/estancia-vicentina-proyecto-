/* Interacciones compartidas. Los datos editables viven en configuracion.js. */
(() => {
  'use strict';

  const config = window.VICENTINA;
  const tracking = window.VicentinaTracking;

  function registrarEvento(nombre, datos) {
    tracking?.event?.(nombre, datos);
  }

  // Textos editables y navegación.
  document.querySelectorAll('[data-content]').forEach(elemento => {
    const texto = config.textos[elemento.dataset.content];
    if (typeof texto === 'string') {
      elemento.textContent = texto;
    }
  });

  document.querySelectorAll('a[data-page]').forEach(enlace => {
    if (enlace.dataset.page === document.body.dataset.page) {
      enlace.setAttribute('aria-current', 'page');
    }
  });

  // Datos de contacto.
  document.querySelectorAll('[data-phone]').forEach(enlace => {
    enlace.textContent = config.contacto.telefonoVisible;
    enlace.href = 'tel:+' + config.contacto.telefono.replace(/\D/g, '');
  });

  document.querySelectorAll('[data-email]').forEach(enlace => {
    enlace.textContent = config.contacto.email;
    enlace.href = 'mailto:' + config.contacto.email;
  });

  document.querySelectorAll('[data-whatsapp]').forEach(enlace => {
    const numero = config.contacto.whatsapp.replace(/\D/g, '');
    const mensaje = encodeURIComponent(config.contacto.mensajeWhatsapp);
    enlace.href = `https://wa.me/${numero}?text=${mensaje}`;
  });

  // Redes sociales y perfiles del equipo.
  function configurarEnlaceExterno(enlace, valor) {
    enlace.hidden = true;
    enlace.removeAttribute('href');

    try {
      const url = new URL(valor);
      if (url.protocol !== 'https:') return;

      enlace.href = url.href;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.hidden = false;
    } catch {
      // El enlace queda oculto hasta que se cargue una URL válida.
    }
  }

  document.querySelectorAll('[data-social]').forEach(enlace => {
    configurarEnlaceExterno(enlace, config.redes[enlace.dataset.social]);
  });

  document.querySelectorAll('[data-linkedin]').forEach(enlace => {
    configurarEnlaceExterno(enlace, config.linkedin[enlace.dataset.linkedin]);
  });

  // Plano del loteo. analytics.js registra el clic mediante data-track.
  const plano = document.querySelector('.plan-image');
  const enlacePlano = document.querySelector('[data-plan-link]');
  const notaPlano = document.querySelector('.plan-note');

  if (plano) {
    plano.src = config.plano.imagen;
    plano.alt = config.plano.provisorio
      ? 'Plano provisorio de Estancia Vicentina'
      : 'Plano de lotes de Estancia Vicentina';
  }

  if (enlacePlano) {
    enlacePlano.href = config.plano.imagen;
    enlacePlano.dataset.track = 'plan_open';
    enlacePlano.dataset.label = 'Plano de lotes';
  }

  if (notaPlano) {
    notaPlano.hidden = !config.plano.provisorio;
  }

  // Dirección pública del sitio y metadatos.
  if (config.sitio.url) {
    try {
      const base = new URL(config.sitio.url.replace(/\/?$/, '/'));
      const pagina = document.body.dataset.page;
      const ruta = pagina === 'home' ? './' : `${pagina}.html`;

      const canonical = document.querySelector('link[rel="canonical"]')
        || document.createElement('link');

      canonical.rel = 'canonical';
      canonical.href = new URL(ruta, base).href;
      if (!canonical.isConnected) document.head.append(canonical);

      const imagenSocial = document.querySelector('[property="og:image"]');
      if (imagenSocial) {
        imagenSocial.content = new URL(imagenSocial.content, base).href;
      }
    } catch {
      // El dominio puede dejarse vacío mientras se prepara la publicación.
    }
  }

  // Menú móvil.
  const botonMenu = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#mobile-menu');

  if (botonMenu && menu) {
    function mostrarMenu(abierto) {
      menu.hidden = !abierto;
      botonMenu.setAttribute('aria-expanded', String(abierto));
      botonMenu.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    }

    botonMenu.addEventListener('click', () => mostrarMenu(menu.hidden));

    document.addEventListener('keydown', evento => {
      if (evento.key === 'Escape' && !menu.hidden) {
        mostrarMenu(false);
        botonMenu.focus();
      }
    });
  }

  // Preselecciona el lote si aparece entre las opciones del formulario.
  const lote = new URLSearchParams(window.location.search).get('lote');
  const selectorLote = document.querySelector('select[name="lote"]');

  if (lote && selectorLote) {
    const existe = Array.from(selectorLote.options).some(opcion => opcion.value === lote);
    if (existe) selectorLote.value = lote;
  }

  // Contacto y newsletter.
  document.querySelectorAll('form[data-form]').forEach(formulario => {
    const id = formulario.dataset.form;
    const estado = formulario.querySelector('.form-status');
    const boton = formulario.querySelector('[type="submit"]');

    let enviando = false;
    let iniciado = false;
    let ultimoContenido = null;
    let eventId = null;

    formulario.addEventListener('input', () => {
      if (!iniciado) {
        iniciado = true;
        registrarEvento('form_start', { form_id: id });
      }
    });

    formulario.addEventListener('submit', async evento => {
      evento.preventDefault();

      if (enviando || !formulario.reportValidity()) return;

      const datos = Object.fromEntries(new FormData(formulario));
      if (datos.website) return;

      const endpoint = config.formularios[id + 'Endpoint'];

      if (!endpoint) {
        estado.textContent = id === 'contacto'
          ? 'El envío desde la web todavía no está disponible. Podés consultarnos por correo.'
          : 'La suscripción todavía no está disponible. Podés escribirnos por correo.';

        const enlace = document.createElement('a');
        enlace.textContent = ' Escribinos';
        enlace.href = 'mailto:' + config.contacto.email;
        estado.append(enlace);

        registrarEvento('form_unavailable', { form_id: id });
        return;
      }

      // Ante un error, reintentar con los mismos datos conserva el identificador.
      const contenido = JSON.stringify(datos);
      if (contenido !== ultimoContenido) {
        ultimoContenido = contenido;
        eventId = globalThis.crypto?.randomUUID?.()
          || Date.now().toString(36) + Math.random().toString(36).slice(2);
      }

      const payload = {
        ...datos,
        form_id: id,
        event_id: eventId,
        attribution: tracking?.attribution?.() || {}
      };

      enviando = true;
      boton.disabled = true;
      boton.setAttribute('aria-busy', 'true');
      estado.textContent = 'Enviando…';
      registrarEvento('form_submit', { form_id: id });

      const controlador = new AbortController();
      const espera = setTimeout(() => controlador.abort(), 15000);

      try {
        const respuesta = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controlador.signal
        });

        if (!respuesta.ok) throw new Error('server');

        const resultado = await respuesta.json();
        if (resultado?.ok !== true) throw new Error('server');

        estado.textContent = id === 'contacto'
          ? 'Gracias. Recibimos tu consulta y nos pondremos en contacto.'
          : 'Gracias por suscribirte.';

        registrarEvento(id === 'contacto' ? 'generate_lead' : 'newsletter_signup', {
          form_id: id,
          lot_type: datos.lote || '',
          event_id: eventId
        });

        formulario.reset();
        iniciado = false;
        ultimoContenido = null;
        eventId = null;
      } catch (error) {
        estado.textContent = 'No pudimos confirmar el envío. Intentá nuevamente o escribinos por correo.';
        registrarEvento('form_error', {
          form_id: id,
          error_type: error.name === 'AbortError' ? 'timeout' : 'server'
        });
      } finally {
        clearTimeout(espera);
        enviando = false;
        boton.disabled = false;
        boton.removeAttribute('aria-busy');
      }
    });
  });
})();