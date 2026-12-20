// Isolated module for the real @qalchemist/bug-report package. No local reimplementation.
import { useEffect, useState } from 'react'
import {
  collectMetadata,
  createQAlchemistWidget,
  submitReport,
  validateSubmission,
  type ClientMetadata,
  type WidgetConfig,
} from '@qalchemist/bug-report'

export const projectKey = (import.meta.env.VITE_QALCHEMIST_PROJECT_KEY ?? '').trim()
export const apiBaseUrl = (import.meta.env.VITE_QALCHEMIST_API_URL ?? '').trim() || undefined

export const widgetConfig: WidgetConfig = {
  projectKey: projectKey || 'missing-project-key',
  apiBaseUrl,
}

/** Mounts the floating widget from the package. Returns the mount error, if any. */
export function useQAlchemistWidget(enabled = true): string | null {
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!enabled || !projectKey) return
    let handle
    try {
      handle = createQAlchemistWidget(widgetConfig)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return
    }
    const onUnhandled = (e: PromiseRejectionEvent) => setError(String(e.reason?.message ?? e.reason))
    window.addEventListener('unhandledrejection', onUnhandled)
    return () => {
      window.removeEventListener('unhandledrejection', onUnhandled)
      handle?.destroy()
    }
  }, [enabled])
  return error
}

/**
 * The widget mounts into a closed shadow root, so its form can only be opened by a
 * real click on the floating button (bottom-right). Returns whether the widget is mounted.
 */
export function widgetMounted() {
  return !!document.querySelector('[data-qalchemist-widget]')
}

export type ReportResult =
  | { ok: true; metadata: ClientMetadata; withScreenshot: boolean }
  | { ok: false; stage: 'validation' | 'submit'; message: string; code?: string; status?: number }

/** Programmatic submission via the package's submitReport + collectMetadata. */
export async function sendReport(description: string, title: string, screenshot: File | null): Promise<ReportResult> {
  if (!projectKey) return { ok: false, stage: 'validation', message: 'VITE_QALCHEMIST_PROJECT_KEY is not set.' }
  const problem = validateSubmission(description, screenshot)
  if (problem) return { ok: false, stage: 'validation', message: problem }
  const metadata = collectMetadata()
  try {
    await submitReport(widgetConfig as Required<Pick<WidgetConfig, 'projectKey'>> & WidgetConfig, { title, description, screenshot }, metadata)
    return { ok: true, metadata, withScreenshot: !!screenshot }
  } catch (e) {
    const err = e as Error & { code?: string; status?: number }
    return { ok: false, stage: 'submit', message: err.message || String(e), code: err.code, status: err.status }
  }
}

export { collectMetadata }
