import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import PwaUpdate from './components/PwaUpdate'
import ScrollProgress from './components/ScrollProgress'
import { AppProvider } from './context/AppContext'
import './styles.css'

let updateSW = () => {}
const onNeedRefresh = () => {
  window.__sakunodePendingUpdate = updateSW
  window.dispatchEvent(new CustomEvent('sakunode:pwa-update', { detail: { updateSW } }))
}
updateSW = registerSW({ immediate: true, onNeedRefresh })

const pathname = window.location.pathname.replace(/\/+$/, '')
const isPromo = pathname === '/promo'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      {!isPromo && <ScrollProgress />}
      <App />
      <PwaUpdate />
    </AppProvider>
  </React.StrictMode>,
)
