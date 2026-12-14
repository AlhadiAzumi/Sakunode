import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import AddTransactionModal from './components/AddTransactionModal'
import AuthScreen from './components/AuthScreen'
import BudgetPanel from './components/BudgetPanel'
import CategoryBreakdown from './components/CategoryBreakdown'
import DashboardSidebar from './components/DashboardSidebar'
import InsightCard from './components/InsightCard'
import LandingPage from './components/LandingPage'
import LogoMark from './components/LogoMark'
import MoneyFlow from './components/MoneyFlow'
import MonthSwitcher from './components/MonthSwitcher'
import NotificationsBell from './components/NotificationsBell'
import OnboardingChecklist from './components/OnboardingChecklist'
import PixelIcon from './components/PixelIcon'
import Reveal from './components/Reveal'
import SavingsCard from './components/SavingsCard'
import Settings from './components/Settings'
import SyncToast from './components/SyncToast'
import SummaryCards from './components/SummaryCards'
import TransactionDetail from './components/TransactionDetail'
import TransactionList from './components/TransactionList'
import TrendChart from './components/TrendChart'
import { useApp } from './context/useApp'
import {
  expenseByCategory,
  getBudgetStatus,
  getInsight,
  getMonthTransactions,
  getSavingsProgress,
  getTrend,
  summarize,
} from './lib/analytics'
import { isSavingsTx } from './lib/categories'
import { currentMonthKey, formatMonthLabel, formatPeriodLabel, todayKey } from './lib/format'
import { DASHBOARD_TABS } from './lib/navigation'
import { buildPath, isProtectedPath, navigate, normalizePath, routeFromPath } from './lib/router'

const PromoPage = lazy(() => import('../animasi/PromoPage.tsx'))

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-screen__glow" aria-hidden="true" />
      <div className="loading-screen__mark"><LogoMark className="h-full w-full rounded-[16px]" /></div>
      <strong className="loading-screen__brand">Sakunode</strong>
      <p>Menyiapkan catatanmu...</p>
      <div className="loading-screen__progress" aria-hidden="true"><span /></div>
      <div className="loading-screen__skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div className={`toast toast--${toast.tone}`} role="status" key={toast.id}>
      {toast.tone === 'error' ? <PixelIcon name="alert" size={16} /> : <PixelIcon name="check" size={16} />}
      <span className="toast__message">{toast.message}</span>
      {toast.action && (
        <button type="button" className="toast__action" onClick={() => toast.action.onClick?.()}>
          {toast.action.label}
        </button>
      )}
    </div>
  )
}

export default function App() {
  const {
    mode, user, authLoading, dataLoading, transactions, lastSyncedTx, settings, profile, toast,
    addTransaction, updateTransaction, deleteTransaction, restoreTransaction, showToast,
  } = useApp()

  const initialRoute = useMemo(
    () => routeFromPath(typeof window === 'undefined' ? '/' : window.location.pathname),
    [],
  )
  const [tab, setTab] = useState(initialRoute.tab)
  const [settingsPage, setSettingsPage] = useState(initialRoute.settingsPage)
  const [view, setView] = useState(initialRoute.view)
  const [showAuth, setShowAuth] = useState(initialRoute.showAuth)
  const [month, setMonth] = useState(currentMonthKey())
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [detailTx, setDetailTx] = useState(null)
  const [syncTick, setSyncTick] = useState(Date.now())
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const isLoggedIn = mode === 'local' || Boolean(user)
  const monthLabel = formatMonthLabel(month)
  const periodLabel = formatPeriodLabel(month)
  const isCurrentPeriod = month === currentMonthKey()
  const periodPhrase = isCurrentPeriod ? 'bulan ini' : `pada ${monthLabel}`

  const monthItems = useMemo(() => getMonthTransactions(transactions, month), [transactions, month])
  const summary = useMemo(() => summarize(monthItems), [monthItems])
  const categories = useMemo(() => expenseByCategory(monthItems), [monthItems])
  const trend = useMemo(() => getTrend(transactions, month), [transactions, month])
  const insight = useMemo(() => getInsight(transactions, monthItems, month), [transactions, monthItems, month])
  const budgetStatus = useMemo(() => getBudgetStatus(monthItems, settings.budgets), [monthItems, settings.budgets])
  const savingsProgress = useMemo(() => getSavingsProgress(summary.savings, settings.savingsTarget), [summary.savings, settings.savingsTarget])
  const overBudget = budgetStatus.filter((item) => item.status === 'over')
  const nearBudget = budgetStatus.filter((item) => item.status === 'warning')

  useEffect(() => {
    if (isLoggedIn && showAuth) {
      setShowAuth(false)
      setView('dashboard')
    }
  }, [isLoggedIn, showAuth])

  // Supaya label "baru saja" berubah sendiri tanpa refresh halaman.
  useEffect(() => {
    if (!lastSyncedTx) return undefined
    const timer = setInterval(() => setSyncTick(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [lastSyncedTx])

  useEffect(() => {
    if (!sidebarOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [sidebarOpen])

  const pathname = typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  const isPromoPath = pathname === '/promo'

  // Tombol back/forward browser ikut mengubah halaman yang aktif.
  useEffect(() => {
    const syncFromLocation = () => {
      const next = routeFromPath(window.location.pathname)
      setTab(next.tab)
      setSettingsPage(next.settingsPage)
      setView(next.view)
      setShowAuth(next.showAuth)
    }
    window.addEventListener('popstate', syncFromLocation)
    return () => window.removeEventListener('popstate', syncFromLocation)
  }, [])

  // Setiap perpindahan halaman internal tercermin sebagai pathname bersih.
  useEffect(() => {
    if (isPromoPath) return
    const next = buildPath({ view, showAuth, tab, settingsPage })
    if (normalizePath(window.location.pathname) !== next) navigate(next)
  }, [view, showAuth, tab, settingsPage, isPromoPath])

  // Halaman dashboard hanya boleh dibuka oleh pengguna yang sudah masuk.
  useEffect(() => {
    if (authLoading || isPromoPath) return
    const current = normalizePath(window.location.pathname)
    if (!isLoggedIn && isProtectedPath(current)) {
      navigate('/', { replace: true })
      setTab('home')
      setSettingsPage('hub')
      setView('landing')
      setShowAuth(false)
    } else if (isLoggedIn && (current === '/' || current === '/masuk')) {
      // Login dari landing, /masuk, OAuth, atau tautan email harus langsung
      // mendarat di dashboard. Path '/dashboard' juga menghapus sisa '#' di URL.
      navigate('/dashboard', { replace: true })
      setTab('home')
      setSettingsPage('hub')
      setView('dashboard')
      setShowAuth(false)
    }
  }, [authLoading, isLoggedIn, isPromoPath])

  if (isPromoPath) {
    return (
      <Suspense fallback={<div style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#090D16', color: '#94A3B8', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 14 }}>Menyiapkan animasi…</div>}>
        <PromoPage />
      </Suspense>
    )
  }

  if (authLoading) return <LoadingScreen />

  if (!isLoggedIn) {
    return (
      <>
        {showAuth ? (
          <AuthScreen onBack={() => setShowAuth(false)} />
        ) : (
          <LandingPage onEnter={() => setShowAuth(true)} />
        )}
        <Toast toast={toast} />
      </>
    )
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage isLoggedIn onEnter={() => setView('dashboard')} />
        <Toast toast={toast} />
      </>
    )
  }

  const switchTab = (next, nextSettingsPage = 'hub') => {
    setTab(next)
    setSettingsPage(nextSettingsPage)
    setSidebarOpen(false)
  }

  const openAdd = () => {
    setEditing(null)
    setSidebarOpen(false)
    setModalOpen(true)
  }

  const openEdit = (tx) => {
    setEditing(tx)
    setDetailTx(null)
    setSidebarOpen(false)
    setModalOpen(true)
  }

  const openDetail = (tx) => {
    setDetailTx(tx)
  }

  const duplicateTx = (tx) => {
    if (!tx) return
    setEditing({
      type: isSavingsTx(tx) ? 'savings' : tx.type,
      amount: String(tx.amount || ''),
      category: tx.category,
      date: todayKey(),
      note: tx.note || '',
    })
    setDetailTx(null)
    setSidebarOpen(false)
    setModalOpen(true)
  }

  const handleSave = async (payload, options = {}) => {
    try {
      if (editing?.id) {
        await updateTransaction(editing.id, payload)
        showToast('Catatan diperbarui.')
      } else {
        await addTransaction(payload)
        showToast('Catatan tersimpan. Terus pantau uangmu!')
      }
      if (!options.keepOpen) {
        setModalOpen(false)
        setEditing(null)
      }
    } catch (error) {
      throw error
    }
  }

  const handleDelete = async (id) => {
    const deleted = transactions.find((item) => item.id === id)
    try {
      await deleteTransaction(id)
      if (detailTx?.id === id) setDetailTx(null)
      showToast('Catatan dihapus.', 'success', deleted ? {
        duration: 6000,
        action: {
          label: 'Batalkan',
          onClick: async () => {
            try {
              await restoreTransaction(deleted)
              showToast('Catatan dikembalikan.')
            } catch (error) {
              showToast(error?.message || 'Gagal mengembalikan catatan.', 'error')
            }
          },
        },
      } : undefined)
    } catch (error) {
      showToast(error?.message || 'Gagal menghapus catatan.', 'error')
    }
  }

  const firstName = (user?.email || '').split('@')[0] || 'teman'
  const displayName = profile.username
    || (mode === 'local' ? 'teman' : firstName.charAt(0).toUpperCase() + firstName.slice(1))

  return (
    <div className={`app-shell pixel-app dash-shell dash-shell--enter${sidebarOpen ? ' is-sidebar-open' : ''}`}>
      <DashboardSidebar
        open={sidebarOpen}
        tab={tab}
        onTab={switchTab}
        month={month}
        onMonth={setMonth}
        mode={mode}
        displayName={displayName}
        email={user?.email || ''}
        avatar={profile.avatar}
        onOpenAdd={openAdd}
        onOpenProfile={() => switchTab('settings', 'profil')}
        onHome={() => { setView('landing'); setSidebarOpen(false) }}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="dash-workspace">
        <header className="app-header dash-topbar">
          <div className="app-header__inner">
            <button
              type="button"
              className="dash-menu-button"
              onClick={() => setSidebarOpen((value) => !value)}
              aria-controls="dashboard-sidebar"
              aria-expanded={sidebarOpen}
            >
              <PixelIcon name={sidebarOpen ? 'close' : 'menu'} size={16} />
              <span>{sidebarOpen ? 'Tutup' : 'Menu'}</span>
            </button>

            <button type="button" className="brand" onClick={() => setView('landing')} title="Lihat halaman utama Sakunode">
              <span className="brand-mark"><LogoMark className="h-full w-full rounded-[10px]" /></span>
              <span className="brand__text">
                <strong>Sakunode</strong>
                <small>Catatan uang harian</small>
              </span>
            </button>

            <div className="header-actions">
              <NotificationsBell />
              <button
                type="button"
                className="user-chip"
                onClick={() => switchTab('settings', 'profil')}
                title="Buka profil & setelan"
                aria-label="Buka profil & setelan"
              >
                {profile.avatar
                  ? <img src={profile.avatar} alt="" />
                  : mode === 'cloud' ? displayName.charAt(0).toUpperCase() : <PixelIcon name="house" size={14} />}
              </button>
            </div>
          </div>
        </header>

        <main className="app-main dash-main">
          {tab !== 'settings' && <MonthSwitcher month={month} onChange={setMonth} />}
          {dataLoading && mode === 'cloud' ? (
            <LoadingScreen />
          ) : tab === 'home' ? (
            <div className="page page--home">
              <div className="page-heading dash-intro">
                <div>
                  <h1>Halo, {displayName}</h1>
                  <p>Yuk lihat ke mana uangmu pergi <span className="text-gradient font-extrabold">{periodPhrase}</span>.</p>
                </div>
                <button type="button" className="button button--primary button--add-desktop" onClick={openAdd}>
                  <span className="button__icon"><PixelIcon name="plus" size={13} /></span>
                  Catat uang
                </button>
              </div>

              <OnboardingChecklist
                onOpenAdd={openAdd}
                onOpenWhatsApp={() => switchTab('settings', 'whatsapp')}
                onOpenData={() => switchTab('settings', 'data')}
              />

              <SummaryCards
                income={summary.income}
                expense={summary.expense}
                savings={summary.savings}
                balance={summary.balance}
                periodLabel={periodLabel}
              />

              {overBudget.length > 0 && (
                <div className="alert-banner alert-banner--danger" role="status">
                  <span className="alert-banner__icon"><PixelIcon name="alert" size={20} /></span>
                  <p>
                    <strong>{overBudget.length} kategori melewati budget:</strong>{' '}
                    {overBudget.map((item) => item.label).join(', ')}.
                  </p>
                </div>
              )}
              {overBudget.length === 0 && nearBudget.length > 0 && (
                <div className="alert-banner alert-banner--warning" role="status">
                  <span className="alert-banner__icon"><PixelIcon name="alert" size={20} /></span>
                  <p>
                    <strong>Hati-hati, budget hampir habis:</strong>{' '}
                    {nearBudget.map((item) => `${item.label} (${Math.round(item.pct)}%)`).join(', ')}.
                  </p>
                </div>
              )}

              <div className="dash-card-grid">
                <Reveal className="dash-span-2" delay={60}>
                  <section className="panel panel--flow">
                    <MoneyFlow income={summary.income} expenses={categories} savings={summary.savings} savingsTarget={settings.savingsTarget} periodPhrase={periodPhrase} />
                  </section>
                </Reveal>

                <Reveal delay={100}>
                  <SavingsCard
                    progress={savingsProgress}
                    periodLabel={periodLabel}
                    isCurrentPeriod={isCurrentPeriod}
                    onOpenSettings={() => switchTab('settings', 'budget')}
                  />
                </Reveal>

                <Reveal delay={140}><BudgetPanel budgets={budgetStatus} onOpenSettings={() => switchTab('settings', 'budget')} /></Reveal>

                <Reveal delay={180}><InsightCard insight={insight} /></Reveal>

                <Reveal delay={60}>
                  <section className="panel h-full">
                    <h2 className="panel__title">Naik turun uangmu</h2>
                    <TrendChart trend={trend} selectedMonth={month} onSelectMonth={setMonth} />
                  </section>
                </Reveal>

                <Reveal delay={120}>
                  <section className="panel h-full">
                    <h2 className="panel__title">Pengeluaran terbesar</h2>
                    <CategoryBreakdown categories={categories} periodPhrase={periodPhrase} />
                  </section>
                </Reveal>

                <Reveal className="dash-span-2" delay={100}>
                  <section className="panel">
                    <div className="panel__header-row">
                      <div>
                        <h2 className="panel__title">Catatan terakhir</h2>
                      </div>
                      <button type="button" className="link-button" onClick={() => switchTab('notes')}>Lihat semua <PixelIcon name="arrow-right" size={14} /></button>
                    </div>
                    <TransactionList items={[...monthItems].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5)} onEdit={openEdit} onSelect={openDetail} onDelete={handleDelete} compact periodPhrase={periodPhrase} />
                  </section>
                </Reveal>
              </div>
            </div>
          ) : tab === 'notes' ? (
            <div className="page page--notes">
              <div className="page-heading dash-intro">
                <div>
                  <h1>Catatan <span className="text-gradient">uang</span></h1>
                  <p>{monthItems.length} transaksi {periodPhrase}. Ketuk catatan untuk mengubahnya.</p>
                </div>
                <button type="button" className="button button--primary button--add-desktop" onClick={openAdd}>
                  <span className="button__icon"><PixelIcon name="plus" size={13} /></span>
                  Catat uang
                </button>
              </div>
              <section className="panel">
                <TransactionList items={[...monthItems].sort((a, b) => (b.date || '').localeCompare(a.date || ''))} onEdit={openEdit} onSelect={openDetail} onDelete={handleDelete} periodPhrase={periodPhrase} />
              </section>
            </div>
          ) : (
            <Settings page={settingsPage} onPage={setSettingsPage} />
          )}
        </main>
      </div>

      {tab !== 'settings' && (
        <button type="button" className="fab" onClick={openAdd} aria-label="Tambah catatan"><PixelIcon name="plus" size={24} /></button>
      )}

      <nav className="bottom-nav" aria-label="Navigasi bawah">
        {DASHBOARD_TABS.map((item) => (
          <button
            type="button"
            key={item.id}
            className={tab === item.id ? 'is-active' : ''}
            onClick={() => switchTab(item.id)}
            aria-current={tab === item.id ? 'page' : undefined}
          >
            <span className="bottom-nav__icon"><PixelIcon name={item.icon} size={19} /></span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <AddTransactionModal
        open={modalOpen}
        initial={editing}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
      />
      <TransactionDetail
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={openEdit}
        onDuplicate={duplicateTx}
        onDelete={handleDelete}
      />
      <Toast toast={toast} />
      <SyncToast tx={lastSyncedTx} tick={syncTick} />
    </div>
  )
}
