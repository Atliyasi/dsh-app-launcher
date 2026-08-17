/** Browser half: register a top-level settings section for the launcher. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import { type LauncherKey } from './locales.ts';
export type { LauncherCardFace, LauncherDraft, LauncherCardState } from './controller.ts';
export type { LauncherKey } from './locales.ts';
/** The settings namespace this section edits (spelled, not imported: a client
 * package must not depend on a Host package). */
export declare const LAUNCHER_NS_NAME = "dsh-app-launcher";
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** The dsh-app-launcher section copy. */
        'settings.dshAppLauncher': LauncherKey;
    }
}
/** Required services: slots + locale for the section, settingsScope for the scope. */
export declare const inject: string[];
/** Mount a top-level settings section "桌面启动器" (Desktop Launcher) beside General. */
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map