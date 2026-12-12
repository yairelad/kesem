import AccessibilityMenu from './components/a11y/AccessibilityMenu'
import AccessibilityStatement from './components/a11y/AccessibilityStatement'
import PublicSite from './components/site/PublicSite'
import { usePath } from './lib/router'

export default function App() {
  const path = usePath()
  const statement = path.replace(/\/$/, '') === '/accessibility'
  // The key restarts the fade when moving between the site and the statement.
  return (
    <>
      <div key={statement ? 'statement' : 'site'} className="fade">
        {statement ? <AccessibilityStatement /> : <PublicSite />}
      </div>
      <AccessibilityMenu />
    </>
  )
}
