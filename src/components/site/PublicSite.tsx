import { useEffect } from 'react'
import { config, maps } from '../../config'
import { navigate } from '../../lib/router'
import { dismissSplash, showSplash } from '../loader/splash'
import { usePageResources } from '../loader/usePageResources'
import { BloomDivider, Brand } from '../ui'
import Backdrop from './Backdrop'
import Departments from './Departments'
import Gallery from './Gallery'
import Header from './Header'
import Hero, { heroImages } from './Hero'
import Reviews from './Reviews'
import Visit from './Visit'
import T from '../motion-primitives/animated-text'

const fonts: [string, string][] = [
  ['700 1em "Guttman Keren"', config.shortName],
  ['1em "Frank Ruhl Libre Variable"', config.shortName],
  ['1em "Assistant Variable"', config.shortName],
  ['1em "Urbanist Variable"', '0123456789'],
  ['1em "Marcellus"', '0123456789'],
]

export default function PublicSite() {
  const ready = usePageResources(heroImages, fonts)
  useEffect(() => { if (ready) dismissSplash(); else showSplash() }, [ready])
  // The sections did not exist when the browser first looked for the address's #anchor.
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [ready])
  return (
    <>
    {ready && <div id="top">
      <Backdrop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">דילוג לתוכן</a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Departments />
        <BloomDivider />
        <Gallery />
        <BloomDivider />
        <Reviews />
        <BloomDivider />
        <Visit />
      </main>
      <footer className="site-footer py-2">
        {/* On narrow screens the left padding keeps the text clear of the accessibility button. */}
        <div className="page flex flex-wrap items-center gap-x-6 max-lg:pl-20!">
        <Brand name={config.shortName} />
        <p><T>{`${config.businessName} · ${maps.formattedAddress} · `}</T><bdi dir="ltr"><T delay={0.4}>{maps.nationalPhoneNumber}</T></bdi></p>
        <p><a href="/accessibility" onClick={(e) => { e.preventDefault(); navigate('/accessibility') }} className="inline-flex min-h-11 items-center font-semibold underline">הצהרת נגישות</a></p>
        </div>
      </footer>
    </div>}
    </>
  )
}
