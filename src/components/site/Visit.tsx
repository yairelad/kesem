import { CreditCard, Envelope, MapPin, Phone, WhatsappLogo, Wheelchair } from '@phosphor-icons/react'
import { asset, contact, links, maps, photoById } from '../../config'
import { DAY_NAMES, hoursForWeekday, nowInBusiness, toTime, weekday } from '../../lib/time'
import { buttonClass, cx } from '../ui'
import WazeIcon from '../ui/WazeIcon'
import T from '../motion-primitives/animated-text'
import { LoadingFrame, LoadingImage } from '../loader/Loader'

export default function Visit() {
  const today = weekday(nowInBusiness().date)
  const front = photoById('02')!
  return (
    <section id="visit" className="page section">
      <h2 className="heading"><T>שעות והגעה</T></h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="overflow-clip rounded-xl border-2 border-line">
            <table className="w-full">
              <caption className="sr-only">שעות פתיחה שבועיות</caption>
              <tbody>
                {DAY_NAMES.map((name, day) => {
                  const periods = hoursForWeekday(day)
                  return (
                    <tr key={name} aria-current={day === today ? 'date' : undefined} className={cx('border-b-2 border-line last:border-b-0', day === today && 'bg-peach font-bold')}>
                      <th scope="row" className="px-3 py-2 text-start font-[inherit]"><T>{`יום ${name}${day === today ? ' (היום)' : ''}`}</T></th>
                      <td className="px-3 py-2 text-end tabular-nums">{periods.length ? periods.map((p) => <bdi key={p.open} dir="ltr"><T>{`${toTime(p.open)}–${toTime(p.close)}`}</T></bdi>) : <T>סגור</T>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-muted"><T>בחגים ובערבי חג השעות עשויות להשתנות.</T></p>
          <ul className="mt-5 grid gap-2">
            <li className="flex gap-2"><MapPin className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span><T>{maps.formattedAddress}</T></span></li>
            {maps.paymentOptions.acceptsCreditCards && <li className="flex gap-2"><CreditCard className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span><T>מקבלים כרטיסי אשראי ותשלום ללא מגע</T></span></li>}
            {maps.accessibilityOptions.wheelchairAccessibleParking && <li className="flex gap-2"><Wheelchair className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span><T>חניה נגישה לכיסא גלגלים</T></span></li>}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={links.tel} className={buttonClass()}><Phone className="size-5" aria-hidden />התקשרות</a>
            <a href={links.maps} target="_blank" rel="noreferrer" className={buttonClass('secondary')}><MapPin className="size-5" aria-hidden />Google Maps</a>
            <a href={links.waze} target="_blank" rel="noreferrer" className={buttonClass('secondary')}><WazeIcon className="size-5" />ניווט ב-Waze</a>
            {contact.whatsapp && <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer" className={buttonClass('secondary')}><WhatsappLogo className="size-5" aria-hidden />WhatsApp</a>}
            {contact.email && <a href={`mailto:${contact.email}`} className={buttonClass('secondary')}><Envelope className="size-5" aria-hidden />אימייל</a>}
          </div>
        </div>
        <div className="grid content-start gap-6">
          <LoadingImage src={asset(front.file)} alt={front.alt} loading="lazy" className="aspect-[3/2] w-full rounded-xl shadow-lg" />
          <LoadingFrame title={`מפה: ${maps.formattedAddress}`} src={links.embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded-xl border-2 border-line" />
        </div>
      </div>
    </section>
  )
}
