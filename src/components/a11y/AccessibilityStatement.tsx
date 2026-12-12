/**
 * The accessibility statement (/accessibility). Owner details live in data/accessibility.json;
 * anything left empty there is left out, never filled in by guesswork.
 */
import { useEffect, type MouseEvent, type ReactNode } from 'react'
import { config, contact, links, maps } from '../../config'
import details from '../../data/accessibility.json'
import { navigate } from '../../lib/router'
import { dismissSplash } from '../loader/splash'
import { Brand, buttonClass, Card } from '../ui'

const { coordinator } = details
const venue: string[] = [
  ...(maps.accessibilityOptions.wheelchairAccessibleParking ? ['חניה נגישה לכיסא גלגלים (לפי פרופיל העסק בגוגל).'] : []),
  ...details.venue,
]

const done = [
  'מבנה עמוד סמנטי עם כותרות היררכיות ואזורי ניווט, תוכן וכותרת תחתונה, לשימוש עם קורא מסך.',
  'הפעלה מלאה מהמקלדת, קישור "דילוג לתוכן" בתחילת העמוד וסימון ברור של הפריט שבמוקד.',
  'תיאור חלופי לתמונות בעלות תוכן; תמונות קישוט מוסתרות מקוראי מסך.',
  'ניגודיות צבעים לטקסט ולגבולות של שדות הקלט.',
  'שדות טופס עם תוויות, והודעות שגיאה המקושרות לשדה שבו נפלה השגיאה.',
  'תפריט נגישות בכל עמוד: הגדלת טקסט עד 200%, ניגודיות גבוהה, הדגשת קישורים, גופן קריא ועצירת אנימציות.',
  'כיבוד הגדרת "הפחתת תנועה" של המכשיר.',
]

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid gap-2"><h2 className="text-2xl">{title}</h2>{children}</section>
}
const List = ({ items }: { items: string[] }) => <ul className="grid list-disc gap-1 ps-6">{items.map((i) => <li key={i}>{i}</li>)}</ul>

export default function AccessibilityStatement() {
  useEffect(() => {
    const title = document.title
    document.title = `הצהרת נגישות · ${config.shortName}`
    dismissSplash()
    return () => { document.title = title }
  }, [])
  const home = (e: MouseEvent) => { e.preventDefault(); navigate('/') }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">דילוג לתוכן</a>
      <header className="border-b-2 border-line">
        <div className="page flex flex-wrap items-center justify-between gap-3 py-3">
          <a href="/" onClick={home}><Brand name={config.shortName} /></a>
          <a href="/" onClick={home} className={buttonClass('secondary')}>חזרה לאתר</a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="page max-w-prose! py-10 pb-28 outline-none">
        <Card className="grid gap-8">
          <div className="grid gap-3">
            <h1 className="text-3xl">הצהרת נגישות</h1>
            <p>ב{config.shortName} חשוב לנו שכל אדם יוכל להשתמש באתר. האתר נבנה במטרה לעמוד בדרישות התקן הישראלי ת"י 5568 (נגישות תכנים באינטרנט) ברמה AA, המבוסס על הנחיות WCAG, ובהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013.</p>
            <p>האתר טרם נבדק על ידי מורשה נגישות.</p>
          </div>
          <Part title="מה הונגש באתר"><List items={done} /></Part>
          <Part title="איך משתמשים">
            <List items={[
              'Tab ו-Shift+Tab עוברים בין הפריטים; Enter או רווח מפעילים; Escape סוגר תפריטים וחלונות.',
              'בגלריה המוגדלת עוברים בין תמונות בחיצים ימינה ושמאלה. בבחירת שעה מזיזים את הביקור בחיצים למעלה ולמטה.',
              'כפתור תפריט הנגישות נמצא בפינה השמאלית התחתונה. אפשר גם להגדיל בדפדפן עם Ctrl ו-+.',
            ]} />
          </Part>
          <Part title="מגבלות ידועות וחלופות">
            <List items={[
              `המפה המוטמעת היא שירות של Google, וייתכן שאינה נגישה במלואה. הכתובת: ${maps.formattedAddress}. אפשר גם לנווט בקישורים ל-Google Maps ול-Waze.`,
              'מי שמתקשה לתאם ביקור באתר יכול לתאם בטלפון.',
              'אתרים חיצוניים שאליהם מקשר האתר אינם בשליטתנו.',
            ]} />
          </Part>
          <Part title="נגישות בחנות">
            {venue.length > 0 && <List items={venue} />}
            <p>למידע נוסף על ההגעה והנגישות בחנות אפשר להתקשר לפני הביקור.</p>
          </Part>
          <Part title="פנייה בנושא נגישות">
            <p>נתקלתם בקושי? ספרו לנו באיזה עמוד, מה ניסיתם לעשות, ובאיזה מכשיר ודפדפן. אפשר גם לבקש לקבל מידע מהאתר בדרך אחרת.</p>
            <ul className="grid gap-1">
              {coordinator.name && <li>רכז/ת נגישות: {coordinator.name}</li>}
              {coordinator.phone && <li>טלפון הרכז/ת: <a className="link" href={`tel:${coordinator.phone}`}><bdi dir="ltr">{coordinator.phone}</bdi></a></li>}
              {coordinator.email && <li>דוא"ל הרכז/ת: <a className="link" href={`mailto:${coordinator.email}`}>{coordinator.email}</a></li>}
              <li>טלפון החנות: <a className="link" href={links.tel}><bdi dir="ltr">{maps.nationalPhoneNumber}</bdi></a></li>
              {contact.email && <li>דוא"ל: <a className="link" href={`mailto:${contact.email}`}>{contact.email}</a></li>}
              <li>כתובת: {maps.formattedAddress}</li>
            </ul>
          </Part>
          <p className="text-sm text-muted">ההצהרה עודכנה בתאריך <bdi dir="ltr">{details.updated.split('-').reverse().join('.')}</bdi>.</p>
        </Card>
      </main>
    </>
  )
}
