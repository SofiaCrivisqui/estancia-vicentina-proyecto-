/* Medición de Estancia Vicentina.
 * GA4, Google Ads y Meta se configuran desde Google Tag Manager.
 */
(() => {
  'use strict';

  const config = window.VICENTINA.medicion;
  const gtmId = String(config.gtmId || '').trim();
  const gtmConfigurado = /^GTM-[A-Z0-9]+$/.test(gtmId);

  const claveConsentimiento = 'vicentina_consent';
  const claveAtribucion = 'vicentina_attribution';

  const camposCampania = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
    'gclid', 'gbraid', 'wbraid', 'fbclid'
  ];

  const camposEvento = ['label', 'form_id', 'lot_type', 'event_id', 'error_type'];

  const etiquetasFijas = {
    whatsapp_click: 'WhatsApp',
    phone_click: 'Teléfono',
    email_click: 'Correo',
    plan_open: 'Plano de lotes'
  };

  window.dataLayer = window.dataLayer || [];

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function leerSesion(clave) {
    try {
      return window.sessionStorage.getItem(clave);
    } catch {
      return null;
    }
  }

  function guardarSesion(clave, valor) {
    try {
      if (valor === null) {
        window.sessionStorage.removeItem(clave);
      } else {
        window.sessionStorage.setItem(clave, valor);
      }
    } catch {
      // Si el navegador bloquea el almacenamiento, la página sigue funcionando.
    }
  }

  function permisos(valor) {
    return {
      ad_storage: valor,
      analytics_storage: valor,
      ad_user_data: valor,
      ad_personalization: valor
    };
  }

  gtag('consent', 'default', permisos('denied'));

  const preferenciaGuardada = leerSesion(claveConsentimiento);
  let consentimiento = ['granted', 'denied'].includes(preferenciaGuardada)
    ? preferenciaGuardada
    : null;

  let gtmCargado = false;
  let atribucion = {};

  function leerCampaniaActual() {
    const parametros = new URLSearchParams(window.location.search);
    const campania = {};

    for (const campo of camposCampania) {
      const valor = parametros.get(campo);
      if (valor) campania[campo] = valor.slice(0, 500);
    }

    return campania;
  }

  function actualizarAtribucion() {
    const actual = leerCampaniaActual();

    // Una nueva llegada etiquetada reemplaza la campaña anterior.
    // En las páginas internas se conserva la campaña de la sesión.
    if (Object.keys(actual).length > 0) {
      atribucion = actual;
    } else {
      try {
        const guardada = JSON.parse(leerSesion(claveAtribucion) || '{}');
        atribucion = {};

        for (const campo of camposCampania) {
          if (typeof guardada?.[campo] === 'string') {
            atribucion[campo] = guardada[campo].slice(0, 500);
          }
        }
      } catch {
        atribucion = {};
      }
    }

    guardarSesion(claveAtribucion, JSON.stringify(atribucion));
  }

  function cargarGTM() {
    if (!gtmConfigurado || gtmCargado) return;

    gtmCargado = true;
    window.dataLayer.push({
      'gtm.start': Date.now(),
      event: 'gtm.js'
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + gtmId;
    document.head.append(script);
  }

  function aplicarConsentimiento(valor) {
    consentimiento = valor;
    guardarSesion(claveConsentimiento, valor);
    gtag('consent', 'update', permisos(valor));

    if (valor === 'granted') {
      actualizarAtribucion();
      cargarGTM();
    } else {
      atribucion = {};
      guardarSesion(claveAtribucion, null);
    }
  }

  // app.js usa estas dos funciones para la atribución y los formularios.
  window.VicentinaTracking = {
    attribution() {
      return consentimiento === 'granted' ? { ...atribucion } : {};
    },

    event(nombre, datos = {}) {
      const evento = {
        event: nombre,
        page_type: document.body.dataset.page,
        page_path: window.location.pathname
      };

      for (const campo of camposEvento) {
        if (datos[campo] !== undefined) {
          evento[campo] = String(datos[campo]).slice(0, 100);
        }
      }

      // Sin ID de GTM, los eventos quedan disponibles para pruebas locales.
      if (consentimiento === 'granted' || !gtmConfigurado) {
        window.dataLayer.push(evento);
      }

      if (config.debug) {
        console.info('[Vicentina]', evento);
      }
    }
  };

  if (consentimiento === 'granted') {
    aplicarConsentimiento('granted');
  } else {
    guardarSesion(claveAtribucion, null);
  }

  const aviso = document.querySelector('.consent');
  const preferencias = document.querySelector('.privacy-settings');

  if (gtmConfigurado && aviso) {
    aviso.hidden = consentimiento !== null;

    if (preferencias) {
      preferencias.hidden = false;
      preferencias.addEventListener('click', () => {
        aviso.hidden = false;
      });
    }

    aviso.querySelectorAll('[data-consent]').forEach(boton => {
      boton.addEventListener('click', () => {
        const valor = boton.dataset.consent;
        if (valor !== 'granted' && valor !== 'denied') return;

        const retirarEtiquetas = gtmCargado && valor === 'denied';
        aplicarConsentimiento(valor);
        aviso.hidden = true;

        if (retirarEtiquetas) window.location.reload();
      });
    });
  }

  document.addEventListener('click', evento => {
    const enlace = evento.target.closest?.('[data-track]');
    if (!enlace) return;

    const nombre = enlace.dataset.track;
    const etiqueta = etiquetasFijas[nombre] || enlace.dataset.label;

    window.VicentinaTracking.event(nombre, etiqueta ? { label: etiqueta } : {});
  });
})();