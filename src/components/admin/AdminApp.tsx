import { ArrowRight, CalendarBlank, ChartBar, CheckSquare, DownloadSimple, Eraser, Flask, Package, SignOut, Users, type Icon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { ToastContainer } from 'react-toastify'
import { config } from '../../config'
import { navigate } from '../../lib/router'
import { hasDemo, loadDemo, logout, notify, refresh, removeDemo, useAdmin } from '../../lib/store'
import { nowInBusiness } from '../../lib/time'
import { Bloom, Button, Segmented } from '../ui'
import ClientDirectory from './ClientDirectory'
import DashboardAnalytics from './DashboardAnalytics'
import LoginForm from './LoginForm'
import ScheduleCalendar from './ScheduleCalendar'
import SupplyManager from './SupplyManager'
import TaskManager from './TaskManager'
import { useUnsavedGuard } from './unsaved'
import { dismissSplash, showSplash } from '../loader/splash'
import { Expand } from '../ui/motion'

const modules = {
  analytics: { label: 'סקירה', short: 'סקירה', icon: ChartBar, View: DashboardAnalytics },
  calendar: { label: 'יומן', short: 'יומן', icon: CalendarBlank, View: ScheduleCalendar },
  tasks: { label: 'משימות', short: 'משימות', icon: CheckSquare, View: TaskManager },
  clients: { label: 'לקוחות', short: 'לקוחות', icon: Users, View: ClientDirectory },
  supplies: { label: 'מלאי וספקים', short: 'מלאי', icon: Package, View: SupplyManager },
}
type Key = keyof typeof modules
/** A header button: icon over one word on phones, icon beside the full wording from tablet width. */
function Action({ icon: Glyph, short, label, variant, onClick }: { icon: Icon; short: string; label: string; variant: 'ghost' | 'secondary'; onClick: () => void }) {
  return (
    <Button variant={variant} aria-label={label} onClick={onClick} className="min-h-16 flex-col gap-1! rounded-md! px-1! sm:min-h-11 sm:flex-row sm:gap-2! sm:rounded-full! sm:px-5!">
      <Glyph className="size-6 sm:size-5" aria-hidden />
      <span className="text-xs sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span>
    </Button>
  )
}

const enabled = (Object.keys(modules) as Key[]).filter((k) => config.features.crmModules.includes(k))

export default function AdminApp() {
  return (
    <>
      <Dashboard />
      {/* Outside the screens, so a message survives signing in or out. */}
      <ToastContainer position="top-center" rtl newestOnTop theme="light" />
    </>
  )
}

function Dashboard() {
  const { phase, state, error } = useAdmin()
  const [tab, setTab] = useState<Key>(enabled[0])
  const { View } = modules[tab]
  useUnsavedGuard()
  const demo = hasDemo(state)
  const waiting = state.bookings.filter((b) => b.status === 'pending' && b.date >= nowInBusiness().date).length

  // New requests from the public site show up without reloading.
  useEffect(() => {
    void refresh()
    const timer = setInterval(refresh, 15_000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    const title = document.title
    document.title = `${waiting ? `(${waiting}) ` : ''}ניהול · ${config.shortName}`
    return () => { document.title = title }
  }, [waiting])

  // The same loading screen as the public site, until there is something to show.
  useEffect(() => { if (phase === 'loading') showSplash(); else dismissSplash() }, [phase])

  if (phase === 'login') return <LoginForm />
  if (phase === 'loading') return null
  if (phase === 'error') {
    return (
      <main className="fade grid min-h-dvh content-center justify-items-center gap-3 px-4 text-center">
        <p role="status">{error}</p>
        <Button onClick={() => refresh()}>ניסיון נוסף</Button>
      </main>
    )
  }

  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'kesem-backup.json'
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'קובץ הגיבוי הורד')
  }

  return (
    <div className="page pb-24">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">דילוג לתוכן</a>
      <header className="flex flex-wrap items-center gap-3 border-b-2 border-line py-6">
        <h1 className="flex items-center gap-3 text-2xl"><Bloom className="size-8 text-brand" />ניהול · {config.shortName}</h1>
        <div className="grid w-full grid-cols-4 gap-2 sm:ms-auto sm:flex sm:w-auto sm:flex-wrap">
          <Action variant="ghost" icon={ArrowRight} short="לאתר" label="לאתר" onClick={() => navigate('/')} />
          <Action variant="secondary" icon={DownloadSimple} short="גיבוי" label="ייצוא גיבוי" onClick={exportData} />
          <Action variant="secondary" icon={demo ? Eraser : Flask} short={demo ? 'ניקוי' : 'דוגמה'} label={demo ? 'הסרת נתוני הדוגמה' : 'טעינת נתוני דוגמה'} onClick={() => void (demo ? removeDemo() : loadDemo())} />
          <Action variant="ghost" icon={SignOut} short="יציאה" label="יציאה" onClick={() => void logout()} />
        </div>
      </header>
      <Expand>{error && <p role="alert" className="mt-4 rounded-md bg-bad-bg px-4 py-3 text-bad">{error} הנתונים המוצגים אולי אינם עדכניים.</p>}</Expand>
      <Expand>{demo && <p className="mt-4 rounded-md bg-warn-bg px-4 py-3 text-warn">מוצגים כעת גם נתוני דוגמה בדויים. הם תופסים מועדים גם באתר.</p>}</Expand>
      <p role="status" className="mt-4 font-semibold">{waiting ? `${waiting} ביקורים קרובים ממתינים לאישור` : 'אין ביקורים שממתינים לאישור'}</p>
      <nav aria-label="מודולים" className="mt-3"><Segmented label="מודולים" value={tab} onChange={setTab} options={enabled.map((k) => { const { label, short, icon: Glyph } = modules[k]; return { value: k, label, short, icon: <Glyph className="size-6 sm:size-5" aria-hidden /> } })} /></nav>
      <main id="main" tabIndex={-1} className="mt-8 outline-none"><h2 className="sr-only">{modules[tab].label}</h2><div key={tab} className="enter"><View /></div></main>
    </div>
  )
}
