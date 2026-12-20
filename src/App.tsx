import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  FlaskConical,
  ListChecks,
  BookOpen,
  CheckCircle2,
  XCircle,
  Bug,
  Camera,
} from 'lucide-react'
import { ProfileSettings } from './components/ProfileSettings'
import { ProductManagement } from './components/ProductManagement'
import { InteractiveCounter } from './components/InteractiveCounter'
import { FormValidation } from './components/FormValidation'
import { Card, Button, Field, inputCls } from './components/ui'
import {
  apiBaseUrl,
  collectMetadata,
  projectKey,
  sendReport,
  useQAlchemistWidget,
  widgetMounted,
  type ReportResult,
} from './lib/bugReport'

type Page = 'dashboard' | 'playground' | 'scenarios' | 'docs'

const nav: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'playground', label: 'Playground', icon: FlaskConical },
  { id: 'scenarios', label: 'Test Scenarios', icon: ListChecks },
  { id: 'docs', label: 'Documentation', icon: BookOpen },
]

const scenarioList = [
  ['Open bug reporter', 'Reporting interface opens'],
  ['Submit report with screenshot', 'Screenshot is attached'],
  ['Submit report without screenshot', 'Report is accepted'],
  ['Capture browser metadata', 'Browser information is collected'],
  ['Submit minimal report', 'Submission works'],
  ['Trigger UI bug', 'Report captures the affected interface via an attached screenshot'],
  ['Submit multiple reports', 'Each report is handled independently'],
] as const

function browserName(ua: string) {
  if (ua.includes('Edg/')) return 'Microsoft Edge'
  if (ua.includes('Firefox/')) return 'Firefox'
  if (ua.includes('Chrome/')) return 'Chrome'
  if (ua.includes('Safari/')) return 'Safari'
  return 'Unknown'
}

function EnvironmentPanel() {
  const [now, setNow] = useState(() => new Date().toISOString())
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const id = setInterval(() => setNow(new Date().toISOString()), 1000)
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => {
      clearInterval(id)
      window.removeEventListener('resize', onResize)
    }
  }, [])
  const rows: [string, string][] = [
    ['Current browser', browserName(navigator.userAgent)],
    ['Screen resolution', `${screen.width} × ${screen.height}`],
    ['Viewport dimensions', `${size.w} × ${size.h}`],
    ['Current URL', location.href],
    ['Current timestamp', now],
    ['User agent', navigator.userAgent],
  ]
  return (
    <Card title="Testing Environment">
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-medium text-slate-600">{k}</dt>
            <dd className="break-all text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function ReportPanel({
  integrationError,
  onResult,
}: {
  integrationError: string | null
  onResult: (r: ReportResult) => void
}) {
  const [description, setDescription] = useState('')
  const [title, setTitle] = useState('')
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ReportResult | null>(null)
  const [openMsg, setOpenMsg] = useState<string | null>(null)

  const send = async (custom?: { description: string; screenshot: File | null }) => {
    setBusy(true)
    setResult(null)
    const r = await sendReport(custom?.description ?? description, title, custom ? custom.screenshot : screenshot)
    setResult(r)
    onResult(r)
    setBusy(false)
  }

  return (
    <Card title="Bug Report Integration (@qalchemist/bug-report)" badge="real package">
      {!projectKey && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          VITE_QALCHEMIST_PROJECT_KEY is not set. Add it to <code>.env.local</code> and restart the dev server to send reports.
        </p>
      )}
      {integrationError && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Integration error: {integrationError}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title (optional)">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short summary" />
        </Field>
        <Field label="Screenshot (optional PNG/JPEG/WebP ≤ 10 MB)">
          <input
            className={inputCls}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setScreenshot(e.target.files?.[0] ?? null)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <textarea
              className={`${inputCls} min-h-20`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What happened? What did you expect to happen?"
            />
          </Field>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            setOpenMsg(
              widgetMounted()
                ? 'Widget is mounted — click the floating “Report Bug” button in the bottom-right corner (its shadow root is closed, so scripts cannot open it).'
                : 'Widget not mounted yet (set project key).',
            )
          }}
        >
          Open bug reporter
        </Button>
        <Button disabled={busy || !projectKey} onClick={() => send()}>
          {busy ? 'Sending…' : screenshot ? 'Send report with screenshot' : 'Send report without screenshot'}
        </Button>
        <Button
          variant="secondary"
          disabled={busy || !projectKey}
          onClick={() => send({ description: 'Minimal test report from BugLab.', screenshot: null })}
        >
          Send minimal report
        </Button>
      </div>
      {openMsg && <p className="mt-2 text-xs text-slate-500">{openMsg}</p>}
      {result && (
        <div
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${result.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}
        >
          {result.ok ? (
            <>
              <p className="font-medium">
                Report accepted {result.withScreenshot ? '(with screenshot)' : '(no screenshot)'}
              </p>
              <pre className="mt-1 overflow-x-auto text-xs">{JSON.stringify(result.metadata, null, 2)}</pre>
            </>
          ) : (
            <>
              <p className="font-medium">Integration failure at {result.stage} stage</p>
              <p>
                {result.message}
                {result.code ? ` (code: ${result.code})` : ''}
                {result.status ? ` · HTTP ${result.status}` : ''}
              </p>
            </>
          )}
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Endpoint: {apiBaseUrl ?? 'https://api.qalchemist.app'} · API from the npm package; failures above are real integration
        errors, not playground bugs.
      </p>
    </Card>
  )
}

function Dashboard({ results }: { results: ReportResult[] }) {
  const ok = results.filter((r) => r.ok).length
  const failed = results.length - ok
  const stats = [
    { label: 'Total test scenarios', value: scenarioList.length, icon: ListChecks, tone: 'text-blue-600 bg-blue-50' },
    { label: 'Successful tests', value: ok, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Failed tests', value: failed, icon: XCircle, tone: 'text-red-600 bg-red-50' },
    {
      label: 'Bug report integration',
      value: projectKey ? 'Ready' : 'Missing key',
      icon: Bug,
      tone: projectKey ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50',
    },
  ]
  return (
    <div className="grid gap-5">
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
        <h1 className="text-2xl font-semibold text-slate-900">Welcome to BugLab</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          BugLab is a testing playground for the <code>@qalchemist/bug-report</code> npm package. Use the Playground to
          reproduce intentional UI bugs, attach screenshots, and submit real reports through the package's widget and API so
          you can verify reporting behaviour end to end.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{s.label}</span>
              <span className={`rounded-lg p-2 ${s.tone}`}>
                <s.icon size={18} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>
      <EnvironmentPanel />
    </div>
  )
}

function Playground({ integrationError, onResult }: { integrationError: string | null; onResult: (r: ReportResult) => void }) {
  return (
    <div className="grid gap-5">
      <ReportPanel integrationError={integrationError} onResult={onResult} />
      <div className="grid gap-5 xl:grid-cols-2">
        <ProfileSettings />
        <InteractiveCounter />
        <FormValidation />
        <ProductManagement />
      </div>
    </div>
  )
}

function Scenarios({ onResult }: { onResult: (r: ReportResult) => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [log, setLog] = useState<{ name: string; result: ReportResult }[]>([])
  const [shot, setShot] = useState<File | null>(null)

  const makeShot = async () => {
    if (shot) return shot
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 360
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#eff6ff'
    ctx.fillRect(0, 0, 640, 360)
    ctx.fillStyle = '#1d4ed8'
    ctx.font = 'bold 28px system-ui'
    ctx.fillText('BugLab test screenshot', 40, 80)
    ctx.fillStyle = '#334155'
    ctx.font = '18px system-ui'
    ctx.fillText(`Page: ${location.pathname}`, 40, 130)
    ctx.fillText(`Captured: ${new Date().toLocaleString()}`, 40, 160)
    return await new Promise<File>((resolve) =>
      canvas.toBlob((b) => resolve(new File([b!], 'buglab-test.png', { type: 'image/png' })), 'image/png'),
    )
  }

  const run = async (name: string) => {
    setBusy(name)
    let result: ReportResult
    if (name === 'Open bug reporter') {
      result = widgetMounted()
        ? { ok: true, metadata: collectMetadata(), withScreenshot: false }
        : { ok: false, stage: 'submit', message: 'Floating widget not mounted (missing project key?).' }
    } else if (name === 'Capture browser metadata') {
      const metadata = collectMetadata()
      result =
        metadata.page_url && metadata.timestamp && metadata.browser && metadata.viewport
          ? { ok: true, metadata, withScreenshot: false }
          : { ok: false, stage: 'validation', message: 'Metadata incomplete' }
    } else if (name === 'Submit report with screenshot' || name === 'Trigger UI bug') {
      const file = await makeShot()
      result = await sendReport(name === 'Trigger UI bug' ? 'UI bug captured on Playground' : 'Test report with screenshot', name, file)
    } else if (name === 'Submit report without screenshot') {
      result = await sendReport('Test report without screenshot', name, null)
    } else if (name === 'Submit minimal report') {
      result = await sendReport('Minimal', '', null)
    } else {
      const first = await sendReport('Multiple reports test #1', name, null)
      const second = await sendReport('Multiple reports test #2', name, null)
      setLog((l) => [...l, { name: `${name} (#1)`, result: first }, { name: `${name} (#2)`, result: second }])
      onResult(first)
      onResult(second)
      setBusy(null)
      return
    }
    setLog((l) => [...l, { name, result }])
    onResult(result)
    setBusy(null)
  }

  return (
    <div className="grid gap-5">
      <Card title="Test Scenarios">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600">Screenshot source for screenshot scenarios:</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setShot(e.target.files?.[0] ?? null)}
          />
          {!shot && <span className="text-xs text-slate-500">(a generated test image is used if none chosen)</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-3">Scenario</th>
                <th className="py-2 pr-3">Expected result</th>
                <th className="py-2">Trigger</th>
              </tr>
            </thead>
            <tbody>
              {scenarioList.map(([name, expected]) => (
                <tr key={name} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-medium text-slate-800">{name}</td>
                  <td className="py-2 pr-3 text-slate-600">{expected}</td>
                  <td className="py-2">
                    <Button variant="secondary" disabled={busy !== null} onClick={() => run(name)}>
                      <Camera size={14} className="mr-1 inline" />
                      {busy === name ? 'Running…' : 'Run'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          To reproduce intentional UI bugs, open the Playground page. Results below come only from the real package.
        </p>
      </Card>
      {log.length > 0 && (
        <Card title="Results">
          <ul className="grid gap-2">
            {log.map((entry, i) => (
              <li
                key={i}
                className={`rounded-lg px-3 py-2 text-sm ${entry.result.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}
              >
                <span className="font-medium">{entry.name}: </span>
                {entry.result.ok
                  ? `passed${entry.result.withScreenshot ? ' (screenshot attached)' : ''}`
                  : `integration error — ${entry.result.message}${entry.result.code ? ` [${entry.result.code}]` : ''}`}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

function Docs() {
  return (
    <div className="grid gap-5">
      <Card title="Package: @qalchemist/bug-report v0.1.0">
        <pre className="overflow-x-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-800">{`import { createQAlchemistWidget } from '@qalchemist/bug-report'

const widget = createQAlchemistWidget({
  projectKey: import.meta.env.VITE_QALCHEMIST_PROJECT_KEY,
  apiBaseUrl: import.meta.env.VITE_QALCHEMIST_API_URL, // https://api.qalchemist.app
})
widget.destroy() // on unmount`}</pre>
      </Card>
      <Card title="Configuration">
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li><code>VITE_QALCHEMIST_PROJECT_KEY</code> — public project key from the QAlchemist dashboard (required to send).</li>
          <li><code>VITE_QALCHEMIST_API_URL</code> — backend base URL, defaults to <code>https://api.qalchemist.app</code>.</li>
          <li>The widget renders a floating <em>Report Bug</em> button in a closed Shadow DOM; clicking it opens the form with an optional screenshot picker and the metadata snapshot.</li>
          <li>Programmatic export <code>submitReport(config, input, metadata?)</code> posts to <code>POST {apiBaseUrl}/api/public/widget/reports</code> as multipart form data.</li>
        </ul>
      </Card>
      <Card title="Collected metadata (allowlist)">
        <p className="text-sm text-slate-700">
          <code>page_url</code> (query/hash stripped), <code>timestamp</code>, <code>browser</code> (userAgent), <code>viewport</code>.
          Screenshots are only attached when the reporter selects a file — the package does not capture screenshots automatically.
        </p>
      </Card>
      <Card title="BugLab notes">
        <p className="text-sm text-slate-700">
          Amber “Intentional bugs” badges mark simulated defects in the Playground. Red “Integration failure” / “Integration error”
          messages come from the real package or backend and are never faked.
        </p>
      </Card>
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [results, setResults] = useState<ReportResult[]>([])
  const integrationError = useQAlchemistWidget(true)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <aside className="border-b border-slate-200 bg-white md:min-h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
          <div className="flex items-center gap-2 px-5 py-4 text-lg font-semibold text-blue-700">
            <Bug size={22} /> BugLab
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
            {nav.map((n) => (
              <button
                key={n.id}
                onClick={() => setPage(n.id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                  page === n.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <n.icon size={16} /> {n.label}
              </button>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {page === 'dashboard' && <Dashboard results={results} />}
          {page === 'playground' && (
            <Playground integrationError={integrationError} onResult={(r) => setResults((rs) => [...rs, r])} />
          )}
          {page === 'scenarios' && <Scenarios onResult={(r) => setResults((rs) => [...rs, r])} />}
          {page === 'docs' && <Docs />}
        </main>
      </div>
    </div>
  )
}
