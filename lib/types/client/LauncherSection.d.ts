import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { LauncherCardFace } from './controller.ts';
export type LauncherSectionProps = PropsRuntime<'settings.section'> & PropsLocale<'settings.dshAppLauncher'> & InjectFace<LauncherCardFace>;
/** Render the launcher settings section. */
export declare function LauncherSection(props: LauncherSectionProps): import("react").JSX.Element;
//# sourceMappingURL=LauncherSection.d.ts.map