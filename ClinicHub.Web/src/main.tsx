import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import './i18n'
import {App} from './app/App.tsx'
import {reloadOnChunkError} from './app/chunkReload.ts'
import {getSession, subscribeSession} from './features/auth/session.ts'
import {endFirstPaint, followContext} from './features/foundation/look/firstPaint.ts'

reloadOnChunkError()

// What was drawn before the app stays only for a trial clinic, until its frame takes its place
subscribeSession(() => {
    const session = getSession()
    if (session.status === 'loading') return
    followContext(session.status === 'authenticated' ? session.auth.context : session.status === 'anonymous' ? null : undefined)
})
window.addEventListener('vite:preloadError', endFirstPaint)

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App/>
    </StrictMode>,
)
