import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  FileCheck2,
  FilePlus2,
  Fingerprint,
  Gauge,
  Hash,
  Info,
  LayoutDashboard,
  Link2,
  Menu,
  MoreHorizontal,
  Plus,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  XCircle,
  Zap,
} from 'lucide-react'

const STORAGE_KEY = 'claimchain-state-v2'
const MEMBERS = [
  'Sourav Nayak · FT272034',
  'Abhinav Birajdar · FT271057',
  'Sahaskrut Iyer · FT271011',
  'Sai Rahul Rajagopalan · FT271034',
]

const STATUS_META = {
  APPROVED: { label: 'Approved', className: 'status-approved', icon: CheckCircle2 },
  PENDING: { label: 'Pending review', className: 'status-pending', icon: Clock3 },
  INVESTIGATION: { label: 'Under investigation', className: 'status-investigation', icon: Search },
  REJECTED: { label: 'Rejected', className: 'status-rejected', icon: XCircle },
}

const TYPE_META = {
  Health: { color: 'blue', short: 'HL' },
  Motor: { color: 'orange', short: 'MO' },
  Travel: { color: 'violet', short: 'TR' },
  Life: { color: 'green', short: 'LI' },
  Property: { color: 'pink', short: 'PR' },
}

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

const formatCompactCurrency = (value) => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)} Cr`
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`
  if (value >= 1000) return `₹${Math.round(value / 1000)}K`
  return formatCurrency(value)
}

const formatDate = (timestamp, includeTime = false) => {
  const date = new Date(timestamp)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

const addDays = (timestamp, days) => {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

const shortHash = (hash = '') => `${hash.slice(0, 10)}…${hash.slice(-8)}`

const makeId = () => `CLM-${Math.random().toString(36).slice(2, 7).toUpperCase()}${Date.now().toString().slice(-3)}`

const hashText = async (text) => {
  const data = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const blockPayload = (block) =>
  JSON.stringify({ index: block.index, timestamp: block.timestamp, data: block.data, previousHash: block.previousHash })

const createBlock = async (index, data, previousHash, timestamp = new Date().toISOString()) => {
  const block = { index, timestamp, data, previousHash, hash: '' }
  return { ...block, hash: await hashText(blockPayload(block)) }
}

const createInitialChain = async () => {
  const genesis = await createBlock(0, {
    type: 'GENESIS',
    network: 'ClaimChain Educational Ledger',
    message: 'First block — establishes the chain of trust.',
  }, '0')

  const claimOne = {
    type: 'CLAIM_SUBMITTED',
    claimId: 'CLM-1001',
    customerName: 'Aarav Mehta',
    policyNumber: 'HLC-238094',
    insuranceType: 'Health',
    claimAmount: 85000,
    description: 'Hospitalisation claim for a planned cardiac procedure.',
  }
  const blockOne = await createBlock(1, claimOne, genesis.hash, '2026-12-12T09:42:00.000Z')
  const blockTwo = await createBlock(2, {
    type: 'STATUS_UPDATED',
    claimId: 'CLM-1001',
    previousStatus: 'PENDING',
    status: 'APPROVED',
    reviewer: 'Claims Desk',
    note: 'Documents verified and policy coverage confirmed.',
  }, blockOne.hash, '2026-12-13T14:18:00.000Z')

  const claimTwo = {
    type: 'CLAIM_SUBMITTED',
    claimId: 'CLM-1002',
    customerName: 'Ishita Rao',
    policyNumber: 'MTR-721842',
    insuranceType: 'Motor',
    claimAmount: 42000,
    description: 'Own-damage claim following a collision at a city junction.',
  }
  const blockThree = await createBlock(3, claimTwo, blockTwo.hash, '2026-12-14T10:05:00.000Z')
  const blockFour = await createBlock(4, {
    type: 'STATUS_UPDATED',
    claimId: 'CLM-1002',
    previousStatus: 'PENDING',
    status: 'INVESTIGATION',
    reviewer: 'Claims Desk',
    tatDays: 90,
    note: 'Case moved to investigation for additional review. The investigation TAT is 90 days.',
  }, blockThree.hash, '2026-12-15T10:05:00.000Z')

  const claimThree = {
    type: 'CLAIM_SUBMITTED',
    claimId: 'CLM-1003',
    customerName: 'Rohan Sen',
    policyNumber: 'TRV-546210',
    insuranceType: 'Travel',
    claimAmount: 18000,
    description: 'Delayed baggage reimbursement for an international trip.',
  }
  const blockFive = await createBlock(5, claimThree, blockFour.hash, '2026-12-16T16:27:00.000Z')

  return {
    blocks: [genesis, blockOne, blockTwo, blockThree, blockFour, blockFive],
    lastVerifiedAt: null,
    demoBaseline: [genesis, blockOne, blockTwo, blockThree, blockFour, blockFive],
  }
}

const readStoredState = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

function App() {
  const [state, setState] = useState(null)
  const [activeView, setActiveView] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showClaimForm, setShowClaimForm] = useState(false)
  const [selectedClaimId, setSelectedClaimId] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All types')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verification, setVerification] = useState({ valid: null, invalidIndexes: [] })

  useEffect(() => {
    let cancelled = false
    const stored = readStoredState()
    if (stored) {
      setState(stored)
      return undefined
    }
    createInitialChain().then((initial) => {
      if (!cancelled) setState(initial)
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!state) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3600)
    return () => clearTimeout(timer)
  }, [toast])

  const claims = useMemo(() => {
    if (!state) return []
    const byId = new Map()
    state.blocks.forEach((block) => {
      if (block.data.type === 'CLAIM_SUBMITTED') {
        byId.set(block.data.claimId, {
          ...block.data,
          status: 'PENDING',
          submittedAt: block.timestamp,
          submittedBlock: block.index,
          hash: block.hash,
          tatDays: 30,
          tatStartedAt: block.timestamp,
          tatDueAt: addDays(block.timestamp, 30),
        })
      }
      if (block.data.type === 'STATUS_UPDATED' && byId.has(block.data.claimId)) {
        const claim = byId.get(block.data.claimId)
        const movedToInvestigation = block.data.status === 'INVESTIGATION'
        const tatStartedAt = movedToInvestigation ? block.timestamp : claim.tatStartedAt
        const tatDays = movedToInvestigation ? 90 : claim.tatDays
        byId.set(block.data.claimId, {
          ...claim,
          status: block.data.status,
          lastUpdated: block.timestamp,
          lastUpdatedBlock: block.index,
          tatDays,
          tatStartedAt,
          tatDueAt: movedToInvestigation ? addDays(tatStartedAt, tatDays) : claim.tatDueAt,
        })
      }
    })
    return Array.from(byId.values()).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
  }, [state])

  const summary = useMemo(() => {
    const approved = claims.filter((claim) => claim.status === 'APPROVED')
    const pending = claims.filter((claim) => claim.status === 'PENDING')
    const investigation = claims.filter((claim) => claim.status === 'INVESTIGATION')
    const rejected = claims.filter((claim) => claim.status === 'REJECTED')
    return {
      total: claims.length,
      approved: approved.length,
      pending: pending.length,
      investigation: investigation.length,
      rejected: rejected.length,
      approvedValue: approved.reduce((total, claim) => total + claim.claimAmount, 0),
      totalValue: claims.reduce((total, claim) => total + claim.claimAmount, 0),
    }
  }, [claims])

  const filteredClaims = useMemo(() => claims.filter((claim) => {
    const query = search.toLowerCase()
    const matchesSearch = !query || [claim.claimId, claim.customerName, claim.policyNumber, claim.insuranceType].some((value) => value.toLowerCase().includes(query))
    const matchesType = typeFilter === 'All types' || claim.insuranceType === typeFilter
    const matchesStatus = statusFilter === 'All status' || claim.status === statusFilter
    return matchesSearch && matchesType && matchesStatus
  }), [claims, search, typeFilter, statusFilter])

  const activeClaim = claims.find((claim) => claim.claimId === selectedClaimId) || null

  const updateChain = useCallback(async (updater) => {
    setState((current) => updater(current))
    setVerification({ valid: null, invalidIndexes: [] })
  }, [])

  const verifyChain = useCallback(async () => {
    if (!state || isVerifying) return
    setIsVerifying(true)
    const invalidIndexes = []
    for (let index = 0; index < state.blocks.length; index += 1) {
      const block = state.blocks[index]
      const recalculatedHash = await hashText(blockPayload(block))
      if (recalculatedHash !== block.hash) invalidIndexes.push(block.index)
      if (index > 0 && block.previousHash !== state.blocks[index - 1].hash) invalidIndexes.push(block.index)
    }
    const valid = invalidIndexes.length === 0
    setVerification({ valid, invalidIndexes: [...new Set(invalidIndexes)] })
    setState((current) => ({ ...current, lastVerifiedAt: new Date().toISOString() }))
    setIsVerifying(false)
    setToast({ type: valid ? 'success' : 'error', title: valid ? 'Blockchain verified' : 'Tampering detected', message: valid ? 'Every block is linked and cryptographically intact.' : `${[...new Set(invalidIndexes)].length} block(s) failed integrity checks.` })
  }, [state, isVerifying])

  const handleStatusChange = async (claim, nextStatus) => {
    if (!state || claim.status === nextStatus) return
    const previousHash = state.blocks[state.blocks.length - 1].hash
    const eventTimestamp = new Date().toISOString()
    const movedToInvestigation = nextStatus === 'INVESTIGATION'
    const nextBlock = await createBlock(state.blocks.length, {
      type: 'STATUS_UPDATED',
      claimId: claim.claimId,
      previousStatus: claim.status,
      status: nextStatus,
      tatDays: movedToInvestigation ? 90 : claim.tatDays,
      tatStartedAt: movedToInvestigation ? eventTimestamp : claim.tatStartedAt,
      reviewer: 'Claims Desk',
      note: movedToInvestigation
        ? 'Case moved to investigation for additional review. The investigation TAT is 90 days.'
        : nextStatus === 'APPROVED' ? 'Claim approved after review.' : 'Claim rejected after review.',
    }, previousHash, eventTimestamp)
    await updateChain((current) => ({ ...current, blocks: [...current.blocks, nextBlock] }))
    setToast({ type: 'success', title: movedToInvestigation ? 'Case sent to investigation' : `Claim ${nextStatus.toLowerCase()}`, message: `${claim.claimId} added a new status event to the ledger.` })
  }

  const handleCreateClaim = async (formData) => {
    if (!state) return
    const claimId = makeId()
    const previousHash = state.blocks[state.blocks.length - 1].hash
    const submittedAt = new Date().toISOString()
    const nextBlock = await createBlock(state.blocks.length, {
      type: 'CLAIM_SUBMITTED',
      claimId,
      customerName: formData.customerName,
      policyNumber: formData.policyNumber,
      insuranceType: formData.insuranceType,
      claimAmount: Number(formData.claimAmount),
      description: formData.description,
      tatDays: 30,
    }, previousHash, submittedAt)
    await updateChain((current) => ({ ...current, blocks: [...current.blocks, nextBlock] }))
    setShowClaimForm(false)
    setActiveView('claims')
    setToast({ type: 'success', title: 'Claim submitted', message: `${claimId} was sealed into block #${nextBlock.index}.` })
  }

  const tamperClaim = () => {
    if (!state) return
    const target = state.blocks.find((block) => block.data.type === 'CLAIM_SUBMITTED')
    if (!target) return
    const tamperedAmount = target.data.claimAmount === 90000 ? 140000 : 90000
    setState((current) => ({
      ...current,
      blocks: current.blocks.map((block) => block.index === target.index ? { ...block, data: { ...block.data, claimAmount: tamperedAmount } } : block),
    }))
    setVerification({ valid: null, invalidIndexes: [] })
    setToast({ type: 'warning', title: 'Demo tampering applied', message: `Block #${target.index} was changed without recalculating its hash. Verify the chain to see the alert.` })
  }

  const resetDemo = async () => {
    const baseline = state?.demoBaseline
    if (!baseline) return
    setState((current) => ({ ...current, blocks: baseline, lastVerifiedAt: null }))
    setVerification({ valid: null, invalidIndexes: [] })
    setToast({ type: 'success', title: 'Demo reset', message: 'The original educational ledger has been restored.' })
  }

  const openView = (view) => {
    setActiveView(view)
    setMobileNavOpen(false)
  }

  if (!state) return <LoadingScreen />

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} openView={openView} mobileNavOpen={mobileNavOpen} setMobileNavOpen={setMobileNavOpen} />
      <main className="main-content">
        <Topbar setMobileNavOpen={setMobileNavOpen} />
        <div className="page-wrap">
          {activeView === 'overview' && (
            <OverviewView
              claims={claims}
              summary={summary}
              state={state}
              verification={verification}
              isVerifying={isVerifying}
              onVerify={verifyChain}
              onOpenClaims={() => openView('claims')}
              onOpenLedger={() => openView('ledger')}
              onNewClaim={() => setShowClaimForm(true)}
              onTamper={tamperClaim}
              onReset={resetDemo}
              onSelectClaim={setSelectedClaimId}
              onStatusChange={handleStatusChange}
            />
          )}
          {activeView === 'claims' && (
            <ClaimsView
              claims={filteredClaims}
              allClaims={claims}
              search={search}
              setSearch={setSearch}
              typeFilter={typeFilter}
              setTypeFilter={setTypeFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              onNewClaim={() => setShowClaimForm(true)}
              onSelectClaim={setSelectedClaimId}
              onStatusChange={handleStatusChange}
            />
          )}
          {activeView === 'ledger' && (
            <LedgerView
              blocks={state.blocks}
              verification={verification}
              isVerifying={isVerifying}
              onVerify={verifyChain}
              onTamper={tamperClaim}
              onReset={resetDemo}
            />
          )}
          {activeView === 'guide' && <GuideView onNewClaim={() => setShowClaimForm(true)} />}
        </div>
      </main>
      {showClaimForm && <ClaimForm onClose={() => setShowClaimForm(false)} onSubmit={handleCreateClaim} />}
      {activeClaim && <ClaimDrawer claim={activeClaim} onClose={() => setSelectedClaimId(null)} onStatusChange={handleStatusChange} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  )
}

function LoadingScreen() {
  return <div className="loading-screen"><div className="loading-mark"><Blocks size={24} /></div><p>Sealing the demo ledger…</p></div>
}

function Sidebar({ activeView, openView, mobileNavOpen, setMobileNavOpen }) {
  const items = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'claims', label: 'Claims', icon: FileCheck2 },
    { id: 'ledger', label: 'Blockchain ledger', icon: Blocks },
  ]
  return (
    <>
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Link2 size={20} strokeWidth={2.5} /></div>
          <div><div className="brand-name">ClaimChain</div><div className="brand-subtitle">Insurance ledger</div></div>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}><X size={20} /></button>
        </div>
        <div className="sidebar-label">Workspace</div>
        <nav className="main-nav">
          {items.map(({ id, label, icon: Icon }) => <button className={`nav-item ${activeView === id ? 'active' : ''}`} key={id} onClick={() => openView(id)}><Icon size={18} /><span>{label}</span>{id === 'ledger' && <span className="nav-status-dot" />}</button>)}
        </nav>
        <div className="sidebar-label sidebar-label-bottom">Learn</div>
        <nav className="main-nav"><button className={`nav-item ${activeView === 'guide' ? 'active' : ''}`} onClick={() => openView('guide')}><Info size={18} /><span>How it works</span></button></nav>
        <div className="sidebar-spacer" />
        <div className="demo-card">
          <div className="demo-card-icon"><Sparkles size={16} /></div>
          <div><div className="demo-card-title">Educational demo</div><p>Real SHA-256 hashes, simulated network.</p></div>
        </div>
        <div className="profile-row"><div className="avatar">CC</div><div className="profile-copy"><strong>Project workspace</strong><span>Great Lakes · Fintech</span></div><MoreHorizontal size={18} className="muted-icon" /></div>
      </aside>
      {mobileNavOpen && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setMobileNavOpen(false)} />}
    </>
  )
}

function Topbar({ setMobileNavOpen }) {
  return <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-chevron">/</span><strong>Claim operations</strong></div><div className="topbar-actions"><div className="live-pill"><span className="live-dot" />Live demo</div><button className="icon-button" aria-label="Notifications"><Activity size={18} /></button><div className="topbar-avatar">PM</div></div></header>
}

function PageHeader({ eyebrow, title, description, action }) {
  return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function OverviewView({ claims, summary, state, verification, isVerifying, onVerify, onOpenClaims, onOpenLedger, onNewClaim, onTamper, onReset, onSelectClaim, onStatusChange }) {
  const latestClaims = claims.slice(0, 4)
  return <>
    <PageHeader eyebrow="Good morning, project team" title="Claims at a glance" description="A clear view of what has changed across your insurance ledger." action={<button className="primary-button" onClick={onNewClaim}><Plus size={17} />New claim</button>} />
    <div className="status-banner"><div className={`status-banner-icon ${verification.valid === false ? 'warning' : ''}`}>{verification.valid === false ? <AlertTriangle size={21} /> : <ShieldCheck size={21} />}</div><div className="status-banner-copy"><strong>{verification.valid === false ? 'Ledger needs attention' : 'Ledger is protected'}</strong><span>{verification.valid === false ? `${verification.invalidIndexes.length} block(s) changed since they were sealed.` : 'Every record is linked with a cryptographic fingerprint.'}</span></div><button className="secondary-button compact" onClick={onVerify} disabled={isVerifying}>{isVerifying ? <RefreshCcw size={15} className="spin" /> : <Fingerprint size={15} />}{isVerifying ? 'Checking…' : 'Verify now'}</button></div>
    <section className="metrics-grid">
      <MetricCard icon={FileCheck2} label="Total claims" value={summary.total} context={`${state.blocks.length - 1} ledger events`} accent="blue" trend="+12.5%" />
      <MetricCard icon={BadgeCheck} label="Approved" value={summary.approved} context={formatCompactCurrency(summary.approvedValue)} accent="green" trend="+8.2%" />
      <MetricCard icon={Clock3} label="Pending review" value={summary.pending} context="30-day TAT" accent="amber" trend="Needs action" />
      <MetricCard icon={Search} label="Investigating" value={summary.investigation} context="90-day TAT" accent="violet" trend="Case review" />
      <MetricCard icon={XCircle} label="Rejected" value={summary.rejected} context="Closed cases" accent="red" trend="-3.1%" />
    </section>
    <div className="overview-grid">
      <section className="panel claims-panel"><div className="panel-heading"><div><h2>Recent claims</h2><p>Latest submissions and review activity</p></div><button className="text-button" onClick={onOpenClaims}>View all <ArrowUpRight size={15} /></button></div><div className="claims-table"><div className="table-head"><span>Claim</span><span>Type</span><span>Amount</span><span>Status</span><span /></div>{latestClaims.map((claim) => <ClaimRow key={claim.claimId} claim={claim} onSelect={onSelectClaim} onStatusChange={onStatusChange} />)}</div>{latestClaims.length === 0 && <EmptyState title="No claims yet" description="Submit your first claim to start the ledger." />}</section>
      <section className="panel integrity-panel"><div className="panel-heading"><div><h2>Chain integrity</h2><p>Cryptographic record health</p></div><button className="icon-button" aria-label="Open ledger" onClick={onOpenLedger}><ArrowUpRight size={17} /></button></div><div className="integrity-visual"><div className={`integrity-ring ${verification.valid === false ? 'ring-warning' : ''}`}><div className="ring-inner"><ShieldCheck size={28} /><strong>{verification.valid === false ? 'Review' : '100%'}</strong><span>{verification.valid === false ? 'tampered' : 'intact'}</span></div></div><div className="integrity-copy"><strong>{state.blocks.length} blocks sealed</strong><span>Last block #{state.blocks[state.blocks.length - 1].index} · {formatDate(state.blocks[state.blocks.length - 1].timestamp)}</span><div className="micro-progress"><span /></div><small>{verification.valid === false ? `${verification.invalidIndexes.length} invalid block(s)` : 'All references are linked'}</small></div></div><div className="integrity-footer"><div><span className="mini-label">Total value</span><strong>{formatCompactCurrency(summary.totalValue)}</strong></div><div><span className="mini-label">Hash algorithm</span><strong>SHA-256</strong></div></div></section>
    </div>
    <section className="panel quick-actions-panel"><div className="panel-heading"><div><h2>Demo controls</h2><p>Use these controls to present the trust model in under a minute.</p></div><div className="educational-chip"><Zap size={14} />Safe simulation</div></div><div className="quick-actions"><button className="action-card" onClick={onNewClaim}><span className="action-icon blue"><FilePlus2 size={19} /></span><span><strong>Submit a claim</strong><small>Append a new claim event</small></span><ArrowUpRight size={16} /></button><button className="action-card" onClick={onOpenLedger}><span className="action-icon violet"><Blocks size={19} /></span><span><strong>Explore the ledger</strong><small>Inspect linked blocks and hashes</small></span><ArrowUpRight size={16} /></button><button className="action-card warning-action" onClick={onTamper}><span className="action-icon orange"><AlertTriangle size={19} /></span><span><strong>Simulate tampering</strong><small>Change a value without its hash</small></span><ArrowUpRight size={16} /></button><button className="action-card" onClick={onReset}><span className="action-icon green"><RotateCcw size={19} /></span><span><strong>Reset demonstration</strong><small>Restore the original dataset</small></span><ArrowUpRight size={16} /></button></div></section>
    <div className="disclaimer"><Info size={15} /><span><strong>Educational blockchain simulation.</strong> This prototype uses local browser storage and real SHA-256 hashing to illustrate append-only records. It is not a production decentralized network.</span></div>
  </>
}

function MetricCard({ icon: Icon, label, value, context, accent, trend }) {
  return <div className={`metric-card metric-${accent}`}><div className="metric-top"><span className="metric-icon"><Icon size={18} /></span><span className="metric-trend">{trend}</span></div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-context">{context}</div></div>
}

function ClaimRow({ claim, onSelect, onStatusChange }) {
  const meta = STATUS_META[claim.status]
  const TypeIcon = TYPE_META[claim.insuranceType] || TYPE_META.Health
  const StatusIcon = meta.icon
  const canDecide = claim.status === 'PENDING' || claim.status === 'INVESTIGATION'
  return <div className="table-row"><button className="claim-cell" onClick={() => onSelect(claim.claimId)}><span className={`claim-avatar ${TypeIcon.color}`}>{TypeIcon.short}</span><span><strong>{claim.claimId}</strong><small>{claim.customerName}</small></span></button><span className="type-cell">{claim.insuranceType}</span><span className="amount-cell">{formatCurrency(claim.claimAmount)}</span><span className="status-stack"><span className={`status-pill ${meta.className}`}><StatusIcon size={13} />{meta.label}</span><small className="tat-inline">{claim.tatDays}-day TAT</small></span><div className="row-actions">{claim.status === 'PENDING' && <button className="more-button investigate" aria-label={`Send ${claim.claimId} to investigation`} title="Send to investigation" onClick={() => onStatusChange(claim, 'INVESTIGATION')}><Search size={15} /></button>}{canDecide && <button className="more-button approve" aria-label={`Approve ${claim.claimId}`} title="Approve claim" onClick={() => onStatusChange(claim, 'APPROVED')}><Check size={15} /></button>}<button className="more-button" aria-label={`Open ${claim.claimId}`} onClick={() => onSelect(claim.claimId)}><MoreHorizontal size={17} /></button></div></div>
}

function ClaimsView({ claims, allClaims, search, setSearch, typeFilter, setTypeFilter, statusFilter, setStatusFilter, onNewClaim, onSelectClaim, onStatusChange }) {
  return <><PageHeader eyebrow="Claims workspace" title="All claims" description={`${allClaims.length} claims tracked across ${allClaims.reduce((types, claim) => types.add(claim.insuranceType), new Set()).size} insurance lines.`} action={<button className="primary-button" onClick={onNewClaim}><Plus size={17} />New claim</button>} /><section className="panel all-claims-panel"><div className="claims-toolbar"><div className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search claims, customers or policies" /></div><div className="filter-group"><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by insurance type"><option>All types</option>{Object.keys(TYPE_META).map((type) => <option key={type}>{type}</option>)}</select><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option>All status</option><option value="APPROVED">Approved</option><option value="PENDING">Pending</option><option value="INVESTIGATION">Investigation</option><option value="REJECTED">Rejected</option></select></div></div><div className="claims-table desktop-table"><div className="table-head"><span>Claim</span><span>Type</span><span>Amount</span><span>Status</span><span /></div>{claims.map((claim) => <ClaimRow key={claim.claimId} claim={claim} onSelect={onSelectClaim} onStatusChange={onStatusChange} />)}</div>{claims.length === 0 && <EmptyState title="No matching claims" description="Try a different search term or filter." />}</section></>
}

function LedgerView({ blocks, verification, isVerifying, onVerify, onTamper, onReset }) {
  return <><PageHeader eyebrow="Cryptographic audit trail" title="Blockchain ledger" description="Every claim and status change becomes a new, linked event." action={<button className="secondary-button" onClick={onVerify} disabled={isVerifying}>{isVerifying ? <RefreshCcw size={16} className="spin" /> : <Fingerprint size={16} />}{isVerifying ? 'Verifying…' : 'Verify integrity'}</button>} /><div className="ledger-callout"><div className={`callout-icon ${verification.valid === false ? 'is-warning' : 'is-good'}`}>{verification.valid === false ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}</div><div><strong>{verification.valid === false ? 'Integrity warning' : 'Your ledger is ready to verify'}</strong><p>{verification.valid === false ? `Block ${verification.invalidIndexes.map((index) => `#${index}`).join(', ')} no longer matches its stored fingerprint.` : 'Verification recalculates each SHA-256 fingerprint and checks every previous-hash reference.'}</p></div><div className="callout-actions"><button className="text-button" onClick={onTamper}><AlertTriangle size={15} />Simulate edit</button><button className="text-button" onClick={onReset}><RotateCcw size={15} />Reset</button></div></div><section className="ledger-list">{blocks.map((block, index) => <LedgerBlock key={`${block.index}-${block.hash}`} block={block} index={index} invalid={verification.invalidIndexes.includes(block.index)} />)}</section><div className="ledger-footer-note"><Hash size={15} />Block hashes are calculated locally with the browser's Web Crypto API. No API key or wallet is needed.</div></>
}

function LedgerBlock({ block, index, invalid }) {
  const isGenesis = block.data.type === 'GENESIS'
  const isStatus = block.data.type === 'STATUS_UPDATED'
  return <div className={`ledger-item ${invalid ? 'ledger-invalid' : ''}`}><div className="ledger-rail"><div className={`block-node ${isGenesis ? 'genesis-node' : invalid ? 'invalid-node' : ''}`}>{invalid ? <AlertTriangle size={16} /> : isGenesis ? <Sparkles size={16} /> : <span>{block.index}</span>}</div>{index < 999 && <div className="rail-line" />}</div><div className="ledger-block"><div className="ledger-block-top"><div><div className="block-kicker"><span className={`event-dot ${isStatus ? 'status-event' : isGenesis ? 'genesis-event' : ''}`} />{isGenesis ? 'Genesis block' : isStatus ? 'Status update' : 'Claim submitted'}<span className="block-number">Block #{block.index}</span></div><h3>{isGenesis ? 'Chain established' : isStatus ? `${block.data.claimId} moved to ${block.data.status.toLowerCase()}` : `${block.data.claimId} · ${block.data.customerName}`}</h3></div><span className={`block-state ${invalid ? 'block-state-invalid' : 'block-state-valid'}`}>{invalid ? <><AlertTriangle size={13} />Invalid</> : <><CheckCircle2 size={13} />Sealed</>}</span></div><div className="ledger-data-grid"><div><span>Timestamp</span><strong>{formatDate(block.timestamp, true)}</strong></div><div><span>Transaction</span><strong>{isGenesis ? 'Network setup' : isStatus ? `${block.data.previousStatus} → ${block.data.status}` : formatCurrency(block.data.claimAmount)}</strong></div><div><span>Current hash</span><button className="hash-value" onClick={() => navigator.clipboard?.writeText(block.hash)} title="Copy hash"><code>{shortHash(block.hash)}</code><Copy size={13} /></button></div><div><span>Previous hash</span><code className="previous-hash">{block.previousHash === '0' ? '0000000000…genesis' : shortHash(block.previousHash)}</code></div></div>{invalid && <div className="invalid-note"><AlertTriangle size={14} /><span>This block's data no longer produces the stored hash. The next block's link may also be affected.</span></div>}</div></div>
}

function GuideView({ onNewClaim }) {
  return <><PageHeader eyebrow="A simple trust model" title="How ClaimChain works" description="A presentation-friendly walkthrough of the problem, the chain, the TAT rules and the tamper test." action={<button className="primary-button" onClick={onNewClaim}><Plus size={17} />Try it live</button>} /><div className="guide-grid"><section className="panel guide-hero"><div className="guide-hero-icon"><ShieldCheck size={26} /></div><div><div className="eyebrow">The idea</div><h2>Make every claim change visible.</h2><p>Insurance records often move through many hands. ClaimChain models a shared, append-only trail where each event carries a fingerprint of itself and the block before it.</p></div></section><section className="panel context-panel"><div className="panel-heading"><div><h2>Project context</h2><p>Great Lakes Institute of Management · Chennai</p></div><span className="educational-chip"><Sparkles size={13} />Fintech group project</span></div><div className="context-body"><div className="problem-copy"><span>Problem statement</span><p>Insurance claim records can be manipulated, which creates fraud risk, disputes and verification delays. ClaimChain makes every change visible.</p></div><div className="member-list"><span>Group members</span><div className="member-chips">{MEMBERS.map((member) => <span className="member-chip" key={member}><UserRound size={13} />{member}</span>)}</div></div></div></section><section className="panel process-panel"><div className="panel-heading"><div><h2>From submission to trust</h2><p>Three steps power the demonstration.</p></div></div><div className="process-steps"><ProcessStep number="01" icon={FilePlus2} title="Capture the event" text="A claim submission stores the customer, policy and amount as a structured transaction." /><ProcessStep number="02" icon={Clock3} title="Assign the decision TAT" text="Every new claim starts with a 30-day decision TAT. A case sent to investigation receives a fresh 90-day investigation TAT." /><ProcessStep number="03" icon={Fingerprint} title="Verify the history" text="Recalculating every hash reveals any edit made after a block was sealed." /></div></section><section className="panel presentation-panel"><div className="panel-heading"><div><h2>60-second demo flow</h2><p>Suggested sequence for your Fintech presentation.</p></div></div><div className="demo-flow"><span>Submit ₹50,000 claim</span><ArrowDown size={16} /><span>30-day TAT starts</span><ArrowDown size={16} /><span className="flow-warning">Send case to investigation → 90-day TAT</span><ArrowDown size={16} /><span>Approve or reject</span><ArrowDown size={16} /><span>Verify chain</span></div></section></div><div className="disclaimer"><Info size={15} /><span><strong>What this prototype does not claim.</strong> It demonstrates tamper-evident data structures in one browser. It does not provide decentralization, consensus, identity management or production insurance processing.</span></div></>
}

function ProcessStep({ number, icon: Icon, title, text }) {
  return <div className="process-step"><span className="step-number">{number}</span><span className="step-icon"><Icon size={19} /></span><div><strong>{title}</strong><p>{text}</p></div></div>
}

function ClaimForm({ onClose, onSubmit }) {
  const [form, setForm] = useState({ customerName: '', policyNumber: '', insuranceType: 'Health', claimAmount: '', description: '' })
  const [error, setError] = useState('')
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const submit = (event) => { event.preventDefault(); if (!form.customerName || !form.policyNumber || !form.claimAmount || !form.description) { setError('Complete all fields to create the claim event.'); return } if (Number(form.claimAmount) <= 0) { setError('Claim amount must be greater than zero.'); return } onSubmit(form) }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="claim-form-title"><div className="modal-header"><div><div className="eyebrow">New ledger event</div><h2 id="claim-form-title">Submit an insurance claim</h2><p>The claim will be sealed as a new block.</p></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div><form onSubmit={submit}><div className="form-grid"><label>Customer name<input value={form.customerName} onChange={(event) => update('customerName', event.target.value)} placeholder="e.g. Priya Nair" /></label><label>Policy number<input value={form.policyNumber} onChange={(event) => update('policyNumber', event.target.value.toUpperCase())} placeholder="e.g. HLT-482910" /></label><label>Insurance type<select value={form.insuranceType} onChange={(event) => update('insuranceType', event.target.value)}>{Object.keys(TYPE_META).map((type) => <option key={type}>{type}</option>)}</select></label><label>Claim amount (INR)<input type="number" min="1" value={form.claimAmount} onChange={(event) => update('claimAmount', event.target.value)} placeholder="50000" /></label><label className="full-width">Claim description<textarea rows="4" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Tell us what happened and what the claim covers." /></label></div>{error && <div className="form-error"><AlertTriangle size={15} />{error}</div>}<div className="modal-footer"><span><Fingerprint size={15} />SHA-256 sealed on submit</span><div><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><FilePlus2 size={16} />Seal claim</button></div></div></form></section></div>
}

function ClaimDrawer({ claim, onClose, onStatusChange }) {
  const meta = STATUS_META[claim.status]
  const StatusIcon = meta.icon
  const canDecide = claim.status === 'PENDING' || claim.status === 'INVESTIGATION'
  const isInvestigation = claim.status === 'INVESTIGATION'
  return <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><aside className="claim-drawer" role="dialog" aria-modal="true" aria-labelledby="claim-drawer-title"><div className="drawer-header"><div><span className="drawer-kicker">Claim detail</span><h2 id="claim-drawer-title">{claim.claimId}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div><div className="drawer-status"><span className={`status-pill ${meta.className}`}><StatusIcon size={13} />{meta.label}</span><span>Block #{claim.submittedBlock}</span></div><div className={`tat-card ${isInvestigation ? 'tat-card-investigation' : ''}`}><div className="tat-card-icon"><Clock3 size={19} /></div><div className="tat-card-copy"><strong>{isInvestigation ? '90-day investigation TAT' : '30-day decision TAT'}</strong><span>Started {formatDate(claim.tatStartedAt)} · Due {formatDate(claim.tatDueAt)}</span></div><div className="tat-card-value"><strong>{claim.tatDays}</strong><small>days</small></div></div><div className="drawer-customer"><div className="large-avatar">{claim.customerName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><div><strong>{claim.customerName}</strong><span>{claim.insuranceType} insurance</span></div></div><div className="drawer-fields"><DetailField label="Policy number" value={claim.policyNumber} /><DetailField label="Claim amount" value={formatCurrency(claim.claimAmount)} /><DetailField label="Submitted" value={formatDate(claim.submittedAt, true)} /><DetailField label="Original fingerprint" value={shortHash(claim.hash)} code /></div><div className="description-box"><span>Description</span><p>{claim.description}</p></div><div className="drawer-footer">{claim.status === 'PENDING' && <button className="secondary-button investigate-button" onClick={() => onStatusChange(claim, 'INVESTIGATION')}><Search size={16} />Send to investigation</button>}{canDecide && <><button className="secondary-button reject-button" onClick={() => onStatusChange(claim, 'REJECTED')}><XCircle size={16} />Reject</button><button className="primary-button" onClick={() => onStatusChange(claim, 'APPROVED')}><Check size={16} />Approve claim</button></>}</div></aside></div>
}

function DetailField({ label, value, code }) { return <div className="detail-field"><span>{label}</span><strong className={code ? 'detail-code' : ''}>{value}</strong></div> }

function EmptyState({ title, description }) { return <div className="empty-state"><div className="empty-icon"><Search size={18} /></div><strong>{title}</strong><span>{description}</span></div> }

function Toast({ toast, onClose }) { const icon = toast.type === 'success' ? <CheckCircle2 size={18} /> : toast.type === 'warning' ? <AlertTriangle size={18} /> : <XCircle size={18} />; return <div className={`toast toast-${toast.type}`}><span className="toast-icon">{icon}</span><span><strong>{toast.title}</strong><small>{toast.message}</small></span><button className="icon-button" aria-label="Dismiss" onClick={onClose}><X size={16} /></button></div> }

export default App
