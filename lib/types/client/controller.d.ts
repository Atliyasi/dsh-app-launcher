/** Browser card controller: staged draft over the launcher settings scope. */
import { type SettingsScope, type SnapshotStore } from '@deepseek-ai/dsh-client-runtime/client';
import type { Browser, LauncherSettings, WindowMode } from '../types.ts';
export type FieldKey = keyof LauncherSettings;
/** The staged, editable draft a user sees in the card. */
export interface LauncherDraft {
    shortcutName: string;
    shortcutIcon: string;
    repo: string;
    url: string;
    port: string;
    browser: Browser;
    window: WindowMode;
    launcherRoot: string;
    confirmOnClose: boolean;
}
/** What the launcher card renders (resolved values + override markers). */
export interface LauncherCardState extends LauncherDraft {
    writable: boolean;
    status: 'loading' | 'ready' | 'unavailable';
    /** The composition `base` layer a reset re-inherits, when one exists. */
    base: LauncherDraft | undefined;
    /** Raw user layer; a field's presence here marks it overridden. */
    user: Record<string, unknown> | undefined;
}
/** The registration-side face the card's slot entry injects. */
export interface LauncherCardFace {
    hooks: {
        /** Card snapshot bound by the renderer as useLauncherCard. */
        launcherCard: SnapshotStore<LauncherCardState>;
    };
    /** Persist every field of the draft through the settings scope. */
    save(draft: LauncherDraft): Promise<void>;
    /** Clear every field back to the composition layer. */
    resetAll(): void;
}
/** Bridges the launcher settings scope onto the card. */
export declare class LauncherCardController {
    private readonly scope;
    readonly store: SnapshotStore<LauncherCardState>;
    constructor(scope: SettingsScope<LauncherSettings>);
    private project;
    save(draft: LauncherDraft): Promise<void>;
    resetAll(): void;
    inject(): LauncherCardFace;
}
//# sourceMappingURL=controller.d.ts.map