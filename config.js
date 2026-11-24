// ==============================================================================
// adArtem · Archivo de Configuración de Supabase
// ==============================================================================
// REGLA DE SEGURIDAD:
// Utiliza exclusivamente la clave pública (anon key) de tu proyecto de Supabase.
// NUNCA introduzcas aquí la clave service_role ni contraseñas de base de datos.
// ==============================================================================

const CONFIG = {
  // Pega aquí la URL de tu proyecto de Supabase (ejemplo: 'https://xyzcompany.supabase.co')
  SUPABASE_URL: '',

  // Pega aquí la clave pública anon de tu proyecto (cadena que empieza por eyJhbGci...)
  SUPABASE_ANON_KEY: ''
};

// Exposición en el objeto global window para lectura desde js/app.js
window.CONFIG = CONFIG;

// [CONTROL] Versión MVP adArtem verificada - Arquitectura y navegación validadas (2026-11-24)
