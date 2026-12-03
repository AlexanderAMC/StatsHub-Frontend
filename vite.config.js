import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Política de seguridad de contenido (CSP) para la versión publicada. Railway sirve el frontend como
// archivos estáticos, sin cabeceras configurables, así que va como <meta> en index.html.
// Solo se aplica al compilar (en desarrollo Vite inyecta scripts en línea para la recarga en caliente).
// Permite únicamente: este sitio, la API configurada (VITE_API_URL, también para los escudos en /uploads)
// y las fuentes de Google. Si alguien lograra inyectar HTML, el navegador no ejecutaría scripts externos
// ni enviaría datos a otros dominios.
function contentSecurityPolicy(apiUrl) {
  let apiOrigin = 'http://localhost:3000';
  try {
    apiOrigin = new URL(apiUrl).origin;
  } catch {
    // Sin VITE_API_URL válida se usa el valor por defecto de services/api.js.
  }
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // 'unsafe-inline' solo para estilos: React usa atributos style y Bootstrap estilos en línea.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${apiOrigin}`,
    `connect-src 'self' ${apiOrigin}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  return {
    name: 'statshub-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')
  return {
    plugins: [react(), contentSecurityPolicy(env.VITE_API_URL)],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}'],
      css: false,
      // jsdom es costoso de crear: se reutiliza dentro de cada worker (setup.js limpia el DOM,
      // localStorage y los mocks después de cada test) y se dan márgenes amplios a equipos lentos.
      isolate: false,
      // Hilos en vez de procesos: arrancan mucho más rápido en equipos con poca memoria.
      pool: 'threads',
      testTimeout: 30000,
      hookTimeout: 30000,
      teardownTimeout: 30000,
    },
  }
})
