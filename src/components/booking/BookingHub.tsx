import { CheckCircle, Phone } from '@phosphor-icons/react'
import { useState } from 'react'
import { config, links, maps } from '../../config'
import { useAvailability, useAvailabilityPolling } from '../../lib/availability'
import { Button, buttonClass, Card, Segmented } from '../ui'
import SlotPicker from './SlotPicker'
import StayPicker from './StayPicker'
import T from '../motion-primitives/animated-text'
import Loader from '../loader/Loader'

export default function BookingHub() {
  const { enableSlotPicker: slot, enableStayOrRecurringPicker: series } = config.features
  const [mode, setMode] = useState<'slot' | 'series'>(slot ? 'slot' : 'series')
  const [done, setDone] = useState<string | null>(null)
  const { phase } = useAvailability()
  useAvailabilityPolling()
  if (!slot && !series) return null
  return (
    <section id="booking" className="page section lg:[--pad:2rem]">
      <h2 className="heading"><T>תיאום ביקור בחנות</T></h2>
      <p className="lead mt-3 lg:mt-1 lg:max-w-none"><T delay={0.15}>{'בוחרים תחום, יום ושעה ושולחים. הביקור נקבע רק אחרי אישור של החנות. לשאלות: '}</T><a className="link font-semibold" href={links.tel}><bdi dir="ltr"><T delay={0.6}>{maps.nationalPhoneNumber}</T></bdi></a>.</p>
      <Card className="mt-8 lg:mt-4 lg:p-6">
        <div key={done ? 'done' : phase} className="enter">
        {done ? (
          <div role="status" className="grid justify-items-start gap-3 py-4">
            <CheckCircle className="pop size-10 text-ok" aria-hidden />
            <h3 className="text-2xl"><T>הבקשה נשלחה לחנות וממתינה לאישור</T></h3>
            <p className="font-semibold"><T delay={0.2}>{done}</T></p>
            <p><T delay={0.35}>המועד עדיין לא מאושר. לאישור מהיר אפשר להתקשר.</T></p>
            <div className="flex flex-wrap gap-2">
              <a className={buttonClass()} href={links.tel}><Phone className="size-5" aria-hidden />התקשרות לחנות</a>
              <Button variant="secondary" onClick={() => setDone(null)}>בקשה נוספת</Button>
            </div>
          </div>
        ) : phase === 'loading' ? (
          <Loader label="טוען מועדים פנויים" className="py-6" />
        ) : phase !== 'ready' ? (
          <p role="status" className="py-4">תיאום באתר אינו זמין כרגע. אפשר לתאם בטלפון <a className="link font-semibold" href={links.tel}><bdi dir="ltr">{maps.nationalPhoneNumber}</bdi></a>.</p>
        ) : (
          <div className="grid gap-6 lg:gap-4">
            {slot && series && <div><Segmented label="סוג ביקור" value={mode} onChange={setMode} options={[{ value: 'slot', label: 'ביקור בודד' }, { value: 'series', label: 'ביקור קבוע' }]} /></div>}
            <div key={mode} className="enter">{mode === 'slot' ? <SlotPicker onDone={setDone} /> : <StayPicker onDone={setDone} />}</div>
          </div>
        )}
        </div>
      </Card>
    </section>
  )
}
