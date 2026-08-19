/** The dsh-app-launcher settings section (top-level tab beside General). */
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type {
  InjectFace, PropsLocale, PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
import type { LauncherCardFace, LauncherDraft } from './controller.ts'
import type { Browser, WindowMode } from '../types.ts'

export type LauncherSectionProps =
  PropsRuntime<'settings.section'>
  & PropsLocale<'settings.dshAppLauncher'>
  & InjectFace<LauncherCardFace>

const BROWSERS: ReadonlyArray<[Browser, string]> = [
  ['auto', 'auto'],
  ['edge', 'edge'],
  ['chrome', 'chrome'],
]
const WINDOWS: ReadonlyArray<[WindowMode, string]> = [
  ['maximized', 'maximized'],
  ['normal', 'normal'],
]

const FIELD_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  marginBottom: 10,
}
const LABEL_STYLE: CSSProperties = {
  fontSize: 12,
  color: 'var(--dsw-alias-label-secondary, #888)',
}
const INPUT_STYLE: CSSProperties = {
  padding: '6px 8px',
  border: '1px solid var(--dsw-alias-border-l2, #ccc)',
  borderRadius: 6,
  background: 'var(--dsw-alias-bg-layer-1, #fff)',
  color: 'inherit',
  fontSize: 13,
  width: '100%',
  boxSizing: 'border-box',
}

/** Render the launcher settings section. */
export function LauncherSection(props: LauncherSectionProps) {
  const { t } = props
  const state = props.useLauncherCard((s) => s)
  const disabled = !state.writable

  // Local staged draft, seeded from the resolved scope value.
  const [draft, setDraft] = useState<LauncherDraft>(() => ({
    shortcutName: state.shortcutName,
    shortcutIcon: state.shortcutIcon,
    repo: state.repo,
    url: state.url,
    port: state.port,
    browser: state.browser,
    window: state.window,
    launcherRoot: state.launcherRoot,
    confirmOnClose: state.confirmOnClose,
  }))
  // Re-seed the draft whenever the authoritative snapshot changes and the user
  // has not yet edited (a save or external change lands as a fresh snapshot).
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (touched) return
    setDraft({
      shortcutName: state.shortcutName,
      shortcutIcon: state.shortcutIcon,
      repo: state.repo,
      url: state.url,
      port: state.port,
      browser: state.browser,
      window: state.window,
      launcherRoot: state.launcherRoot,
      confirmOnClose: state.confirmOnClose,
    })
  }, [state, touched])

  const edit = <K extends keyof LauncherDraft>(key: K, value: LauncherDraft[K]): void => {
    setTouched(true)
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  // "Create desktop shortcut": persist the draft, then ask the Host to write
  // the config into the launcher project and run install.ps1.
  const [shortcutResult, setShortcutResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const createShortcut = async (): Promise<void> => {
    setCreating(true)
    setShortcutResult(null)
    try {
      await props.save(draft)
      const resp = await fetch('/dsh-app-launcher/shortcut', { method: 'POST' })
      let data: { ok: boolean; message: string }
      try {
        data = await resp.json()
      } catch {
        data = { ok: false, message: `HTTP ${resp.status}` }
      }
      setShortcutResult({ ok: data.ok, text: data.message })
    } catch (err) {
      setShortcutResult({ ok: false, text: err instanceof Error ? err.message : String(err) })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 8 }}>
      <div style={{ fontSize: 15, fontWeight: 600 }}>{t('title')}</div>
      <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 8 }}>{t('description')}</div>

      {state.status === 'unavailable'
        ? <div style={{ fontSize: 12, opacity: 0.6 }}>{t('writableHint')}</div>
        : null}

      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-shortcut-name">{t('shortcutName')}</label>
        <input id="launcher-shortcut-name" style={INPUT_STYLE} disabled={disabled} value={draft.shortcutName}
          onChange={(e) => edit('shortcutName', e.target.value)} />
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-shortcut-icon">{t('shortcutIcon')}</label>
        <input id="launcher-shortcut-icon" style={INPUT_STYLE} disabled={disabled} value={draft.shortcutIcon}
          onChange={(e) => edit('shortcutIcon', e.target.value)} />
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-repo">{t('repo')}</label>
        <input id="launcher-repo" style={INPUT_STYLE} disabled={disabled} value={draft.repo}
          onChange={(e) => edit('repo', e.target.value)} />
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-url">{t('url')}</label>
        <input id="launcher-url" style={INPUT_STYLE} disabled={disabled} value={draft.url}
          onChange={(e) => edit('url', e.target.value)} />
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-port">{t('port')}</label>
        <input id="launcher-port" style={INPUT_STYLE} disabled={disabled} value={draft.port}
          onChange={(e) => edit('port', e.target.value)} />
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-browser">{t('browser')}</label>
        <select id="launcher-browser" style={INPUT_STYLE} disabled={disabled} value={draft.browser}
          onChange={(e) => edit('browser', e.target.value as Browser)}>
          {BROWSERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-window">{t('window')}</label>
        <select id="launcher-window" style={INPUT_STYLE} disabled={disabled} value={draft.window}
          onChange={(e) => edit('window', e.target.value as WindowMode)}>
          {WINDOWS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
        <div style={FIELD_STYLE}>
          <label style={LABEL_STYLE} htmlFor="launcher-confirm-on-close">{t('confirmOnClose')}</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input id="launcher-confirm-on-close" type="checkbox" disabled={disabled} checked={draft.confirmOnClose}
              onChange={(e) => edit('confirmOnClose', e.target.checked)} />
            {t('confirmOnCloseHint')}
          </label>
        </div>
      <div style={FIELD_STYLE}>
        <label style={LABEL_STYLE} htmlFor="launcher-root">{t('launcherRoot')}</label>
        <input id="launcher-root" style={INPUT_STYLE} disabled={disabled} value={draft.launcherRoot}
          onChange={(e) => edit('launcherRoot', e.target.value)} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
        <button disabled={disabled} onClick={() => { void props.save(draft); setTouched(false) }}>{t('save')}</button>
        <button disabled={disabled} onClick={() => { setTouched(false); props.resetAll() }}>{t('reset')}</button>
        <button disabled={disabled || creating} onClick={() => void createShortcut()}>
          {creating ? '…' : t('createShortcut')}
        </button>
      </div>
      {shortcutResult !== null
        ? <div style={{ fontSize: 13, marginTop: 6, color: shortcutResult.ok ? 'var(--dsw-alias-state-success-primary, #2e7d32)' : 'var(--dsw-alias-state-error-primary, #c62828)' }}>
          {shortcutResult.text}
        </div>
        : null}
    </div>
  )
}
