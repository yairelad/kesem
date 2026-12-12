import { lazy, Suspense, useEffect } from 'react'
import AccessibilityMenu from './components/a11y/AccessibilityMenu'
import AccessibilityStatement from './components/a11y/AccessibilityStatement'
import { showSplash } from './components/loader/splash'
import PublicSite from './components/site/PublicSite'
import { config } from './config'
import { usePath } from './lib/router'

/** Loaded on demand, so visitors do not download the dashboard. */
const AdminApp = lazy(() => import('./components/admin/AdminApp'))

/** Holds the loading screen up while the dashboard's code arrives; the dashboard takes it down. */
function Waiting() {
  useEffect(showSplash, [])
  return null
}

export default function App() {
  const path = usePath()
  const admin = config.features.enableAdminDashboard && path.startsWith('/admin')
  const statement = path.replace(/\/$/, '') === '/accessibility'
  // The key restarts the fade when moving between the site, the statement and the dashboard.
  return (
    <>
      <div key={admin ? 'admin' : statement ? 'statement' : 'site'} className="fade">
        {admin ? <Suspense fallback={<Waiting />}><AdminApp /></Suspense> : statement ? <AccessibilityStatement /> : <PublicSite />}
      </div>
      <AccessibilityMenu />
    </>
  )
}
