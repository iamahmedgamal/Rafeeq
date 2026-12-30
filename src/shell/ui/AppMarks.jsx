// The sign-in screen shows what is behind it: every app, by its own icon.
import { SHELL_APPS } from '../apps'
import AppIcon from './AppIcon'

export default function AppMarks() {
  return <span style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>{SHELL_APPS.map(app => <AppIcon key={app.id} id={app.id} size={44} />)}</span>
}
