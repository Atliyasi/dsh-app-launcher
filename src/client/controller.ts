/** Browser card controller: staged draft over the launcher settings scope. */
import {
  createSnapshotStore,
  type SettingsScope,
  type SnapshotStore,
} from '@deepseek-ai/dsh-client-runtime/client'
import type { Browser, LauncherSettings, WindowMode } from '../types.ts'

export type FieldKey = keyof LauncherSettings

/** The staged, editable draft a user sees in the card. */
export interface LauncherDraft {
  shortcutName: string
  shortcutIcon: string
  repo: string
  url: string
  port: string
  browser: Browser
  window: WindowMode
  launcherRoot: string
  confirmOnClose: boolean
}

/** What the launcher card renders (resolved values + override markers). */
export interface LauncherCardState extends LauncherDraft {
  writable: boolean
  status: 'loading' | 'ready' | 'unavailable'
  /** The composition `base` layer a reset re-inherits, when one exists. */
  base: LauncherDraft | undefined
  /** Raw user layer; a field's presence here marks it overridden. */
  user: Record<string, unknown> | undefined
}

/** The registration-side face the card's slot entry injects. */
export interface LauncherCardFace {
  hooks: {
    /** Card snapshot bound by the renderer as useLauncherCard. */
    launcherCard: SnapshotStore<LauncherCardState>
  }
  /** Persist every field of the draft through the settings scope. */
  save(draft: LauncherDraft): Promise<void>
  /** Clear every field back to the composition layer. */
  resetAll(): void
}

/** Bridges the launcher settings scope onto the card. */
export class LauncherCardController {
  readonly store: SnapshotStore<LauncherCardState>

  constructor(private readonly scope: SettingsScope<LauncherSettings>) {
    this.store = createSnapshotStore<LauncherCardState>(this.project())
    scope.subscribe(() => { this.store.set(this.project()) })
  }

  private project(): LauncherCardState {
    const snap = this.scope.getSnapshot()
    const v = snap.value
    const base = snap.base as LauncherSettings | undefined
    return {
      shortcutName: v?.shortcutName ?? '',
      shortcutIcon: v?.shortcutIcon ?? '',
      repo: v?.repo ?? '',
      url: v?.url ?? '',
      port: String(v?.port ?? ''),
      browser: v?.browser ?? 'auto',
      window: v?.window ?? 'maximized',
      launcherRoot: v?.launcherRoot ?? '',
      confirmOnClose: v?.confirmOnClose ?? true,
      writable: snap.writable,
      status: snap.status,
      base: base === undefined ? undefined : {
        shortcutName: base.shortcutName,
        shortcutIcon: base.shortcutIcon,
        repo: base.repo,
        url: base.url,
        port: String(base.port),
        browser: base.browser,
        window: base.window,
        launcherRoot: base.launcherRoot,
        confirmOnClose: base.confirmOnClose,
      },
      user: snap.user as Record<string, unknown> | undefined,
    }
  }

  async save(draft: LauncherDraft): Promise<void> {
    const port = Number(draft.port)
    const writes: Array<[string, unknown]> = [
      ['shortcutName', draft.shortcutName],
      ['shortcutIcon', draft.shortcutIcon],
      ['repo', draft.repo],
      ['url', draft.url],
      ['port', Number.isFinite(port) ? port : 3080],
      ['browser', draft.browser],
      ['window', draft.window],
      ['launcherRoot', draft.launcherRoot],
      ['confirmOnClose', draft.confirmOnClose],
    ]
    await Promise.all(writes.map(([field, value]) => this.scope.set(field, value)))
  }

  resetAll(): void {
    for (const field of ['shortcutName', 'shortcutIcon', 'repo', 'url', 'port', 'browser', 'window', 'launcherRoot', 'confirmOnClose'] as const) {
      void this.scope.unset(field)
    }
  }

  inject(): LauncherCardFace {
    return {
      hooks: { launcherCard: this.store },
      save: (draft) => this.save(draft),
      resetAll: () => this.resetAll(),
    }
  }
}
