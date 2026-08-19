/** Host-side settings schema for the dsh-app-launcher launcher. */
import { settingsNamespace } from '@deepseek-ai/dsh-settings'
import z from '@deepseek-ai/schemastery'
import type { LauncherSettings } from './types.ts'

export type { LauncherSettings } from './types.ts'

export const LAUNCHER_NS_NAME = 'dsh-app-launcher'
export const LAUNCHER_NS = settingsNamespace(LAUNCHER_NS_NAME)

export const LauncherSettingsSchema: z<LauncherSettings> = z.object({
  shortcutName: z.string().default('Deepseek Harness'),
  shortcutIcon: z.string().default('assets/deepseek.ico'),
  repo: z.string().default(''),
  url: z.string().default('http://127.0.0.1:3080'),
  port: z.number().step(1).default(3080),
  browser: z.union(['auto', 'edge', 'chrome'] as const).default('auto'),
  window: z.union(['maximized', 'normal'] as const).default('maximized'),
  launcherRoot: z.string().default(''),
  confirmOnClose: z.boolean().default(true),
})

/**
 * Map the flat settings namespace onto the nested shape the PowerShell
 * launcher (`launcher/dsh-app.ps1`) reads.
 */
export function toLauncherConfig(s: LauncherSettings): unknown {
  return {
    // targetVbs stays a fixed launcher fact (not user-configurable) so the
    // install.ps1 shortcut target always points at the hidden VBS launcher.
    shortcut: { name: s.shortcutName, icon: s.shortcutIcon, targetVbs: 'launcher\\dsh-app.vbs' },
    launcher: {
      repo: s.repo,
      url: s.url,
      port: s.port,
      browser: s.browser,
      window: s.window,
      confirmOnClose: s.confirmOnClose,
    },
  }
}
