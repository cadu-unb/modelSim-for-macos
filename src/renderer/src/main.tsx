/** Entry of the interface: applies the saved theme to the page, then mounts the app. */
import { createRoot } from 'react-dom/client'
import './features/editor/monaco/setup'
import App from './app/App'
import './app/styles.css'
import { api } from './services/api'
import { initTheme } from './ui/useTheme'

// Before the first render, so that the window never shows the wrong theme (the page's security
// policy allows no inline script to do it earlier). Main keeps the background color, to open the
// next window already in it.
initTheme((color) => void api.setThemeBackground(color))

createRoot(document.getElementById('root')!).render(<App />)
