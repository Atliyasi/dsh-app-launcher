/** Browser half: register a top-level settings section for the launcher. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { LauncherCardController, type LauncherCardFace } from './controller.ts'
import { LauncherSection } from './LauncherSection.tsx'
import { en, NS, zh, type LauncherKey } from './locales.ts'

export type { LauncherCardFace, LauncherDraft, LauncherCardState } from './controller.ts'
export type { LauncherKey } from './locales.ts'

/** The settings namespace this section edits (spelled, not imported: a client
 * package must not depend on a Host package). */
export const LAUNCHER_NS_NAME = 'dsh-app-launcher'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The dsh-app-launcher section copy. */
    'settings.dshAppLauncher': LauncherKey
  }
}

/** Required services: slots + locale for the section, settingsScope for the scope. */
export const inject = ['slots', 'locale', 'settingsScope']

/** Mount a top-level settings section "桌面启动器" (Desktop Launcher) beside General. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-app-launcher: section dictionaries')

  const t = ctx.locale.bind(NS)
  const scope = ctx.settingsScope.bind({ namespace: LAUNCHER_NS_NAME })
  const controller = new LauncherCardController(scope)

  // When "confirmOnClose" is enabled, prompt the user before the app window
  // (or tab) is closed, so an accidental close doesn't kill the running server.
  const onBeforeUnload = (event: BeforeUnloadEvent): void => {
    const enabled = scope.getSnapshot().value?.confirmOnClose
    if (enabled) {
      event.preventDefault()
      // Legacy API for older browsers.
      event.returnValue = ''
    }
  }
  ctx.effect(() => {
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, 'dsh-app-launcher: confirm-before-close')

  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'dsh-app-launcher',
    order: 1,                       // immediately after General (order 0)
    label: () => t('nav'),
    locale: NS,
    inject: () => controller.inject() as LauncherCardFace,
  }, LauncherSection))
}
