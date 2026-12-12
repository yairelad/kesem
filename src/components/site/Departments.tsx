import { DiamondsFour, Gift, Scissors } from '@phosphor-icons/react'
import { asset, config, photoById } from '../../config'
import T from '../motion-primitives/animated-text'
import { LoadingImage } from '../loader/Loader'

const icons: Record<string, typeof Gift> = { 'חלקי גולדפילד': DiamondsFour, 'בדים': Scissors, 'מתנות': Gift }

export default function Departments() {
  const list = config.departments as { title: string; photo: string | null }[]
  const pictured = list.filter((d) => d.photo)
  const rest = list.filter((d) => !d.photo)
  return (
    <section id="departments" className="page section">
      <h2 className="heading"><T>מה מוצאים בחנות</T></h2>
      <p className="lead mt-3"><T delay={0.15}>התחומים כפי שהם מופיעים על שלט החנות. למלאי ולמחירים כדאי להתקשר.</T></p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2">
        {pictured.map((d) => {
          const p = photoById(d.photo!)!
          return (
            <li key={d.title} className="overflow-hidden rounded-lg border-2 border-line bg-surface shadow-md">
              <LoadingImage src={asset(p.file)} alt={p.alt} loading="lazy" className="aspect-[3/2] w-full" />
              <h3 className="px-6 py-5 text-2xl"><T>{d.title}</T></h3>
            </li>
          )
        })}
      </ul>
      <ul className="mt-6 grid gap-6 sm:grid-cols-3">
        {rest.map((d) => {
          const Icon = icons[d.title] ?? Gift
          return (
            <li key={d.title} className="flex items-center gap-4 rounded-lg bg-sky p-5">
              <span className="grid size-13 shrink-0 place-content-center rounded-md bg-bg text-brand"><Icon className="size-7" aria-hidden /></span>
              <h3 className="text-xl"><T>{d.title}</T></h3>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
