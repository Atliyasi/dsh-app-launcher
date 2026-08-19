import { LauncherCardController } from "./controller.js";
import { LauncherSection } from "./LauncherSection.js";
import { en, NS, zh } from "./locales.js";
/** The settings namespace this section edits (spelled, not imported: a client
 * package must not depend on a Host package). */
export const LAUNCHER_NS_NAME = 'dsh-app-launcher';
/** Required services: slots + locale for the section, settingsScope for the scope. */
export const inject = ['slots', 'locale', 'settingsScope'];
/** Mount a top-level settings section "桌面启动器" (Desktop Launcher) beside General. */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-app-launcher: section dictionaries');
    const t = ctx.locale.bind(NS);
    const scope = ctx.settingsScope.bind({ namespace: LAUNCHER_NS_NAME });
    const controller = new LauncherCardController(scope);
    const onBeforeUnload = (event) => {
        const enabled = scope.getSnapshot().value?.confirmOnClose;
        if (enabled) {
            event.preventDefault();
            event.returnValue = '';
        }
    };
    ctx.effect(() => {
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, 'dsh-app-launcher: confirm-before-close');
    ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'dsh-app-launcher',
        order: 1, // immediately after General (order 0)
        label: () => t('nav'),
        locale: NS,
        inject: () => controller.inject(),
    }, LauncherSection));
}
//# sourceMappingURL=index.js.map