import splash from '../loader/splash.html?raw'

// The loader's flowers and butterflies, taken from its markup so the two stay one drawing. Renamed, because both are on screen at once.
const art = [/<svg class="splash__defs"[\s\S]*?<\/svg>/, /<div class="splash__scatter"[\s\S]*?<\/div>/]
  .map((part) => splash.match(part)?.[0] ?? '')
  .join('')
  .replace(/splash(__|-)/g, 'backdrop$1')

/** The loading screen's background, fainter, fixed behind the whole public site. */
export default function Backdrop() {
  return <div className="backdrop" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
}
