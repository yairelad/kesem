import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import config from './src/data/businessConfig.json' with { type: 'json' }

const SCHEMA_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const hhmm = (t: { hour: number; minute: number }) =>
  `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`

/** Builds the LocalBusiness JSON-LD from businessConfig.json so there is one source of truth. */
function localBusinessJsonLd(): Plugin {
  const m = config.mapsData
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': config.schemaType,
    name: config.businessName,
    telephone: m.internationalPhoneNumber,
    address: {
      '@type': 'PostalAddress',
      streetAddress: m.addressComponents.streetAddress,
      addressLocality: m.addressComponents.locality,
      addressRegion: m.addressComponents.region,
      addressCountry: m.addressComponents.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: m.location.latitude, longitude: m.location.longitude },
    hasMap: config.shareLink,
    openingHoursSpecification: m.regularOpeningHours.periods.map((p) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[p.open.day]}`,
      opens: hhmm(p.open),
      closes: hhmm(p.close),
    })),
    aggregateRating: { '@type': 'AggregateRating', ratingValue: m.rating, ratingCount: m.userRatingCount },
  }
  return {
    name: 'local-business-json-ld',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: { type: 'application/ld+json' },
        children: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        injectTo: 'head',
      },
    ],
  }
}

/** Writes the first-load screen into index.html and lets it paint before the app's stylesheet has arrived. */
function initialLoader(): Plugin[] {
  const read = (file: string) => readFileSync(new URL(`./src/components/loader/${file}`, import.meta.url), 'utf8')
  return [
    {
      name: 'initial-loader',
      // A sibling of #root: React never re-renders it, so the animation runs on without restarting.
      transformIndexHtml: (html) => ({
        html: html.replace('<div id="root"></div>', () => `${read('splash.html').replace('<!--pencil-->', () => read('pencil.svg'))}<div id="root"></div>`),
        tags: [{ tag: 'style', children: `body{margin:0}${read('pencil.css')}${read('splash.css')}`, injectTo: 'head' }],
      }),
    },
    {
      // A stylesheet in <head> holds back the first paint. At the end of <body> it does not hold back what is above it,
      // and the app's script still waits for it.
      name: 'stylesheet-after-loader',
      transformIndexHtml: {
        order: 'post',
        handler: (html) => {
          const links = html.match(/<link rel="stylesheet"[^>]*>/g) ?? []
          return links.reduce((out, link) => out.replace(link, '').replace('</body>', () => `${link}\n</body>`), html)
        },
      },
    },
  ]
}

// In development and preview the API runs separately (npm run api); in Docker, nginx does this proxying.
const proxy = { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: false } }

export default defineConfig({
  plugins: [react(), tailwindcss(), localBusinessJsonLd(), initialLoader()],
  server: { proxy },
  preview: { proxy },
})
