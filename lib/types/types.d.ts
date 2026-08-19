/** Plain shared types (client-safe: no Host imports). */
export type Browser = 'auto' | 'edge' | 'chrome';
export type WindowMode = 'maximized' | 'normal';
/** Flat settings namespace for the dsh-app-launcher launcher (one scalar per field). */
export interface LauncherSettings {
    /** Desktop shortcut display name. */
    shortcutName: string;
    /** Desktop shortcut icon path (relative to the launcher project root). */
    shortcutIcon: string;
    /** Absolute path to the dsh repository whose CLI is launched. */
    repo: string;
    /** URL opened in the frameless app window. */
    url: string;
    /** Port the dsh web server listens on. */
    port: number;
    /** Which browser to use; auto picks Edge then Chrome. */
    browser: Browser;
    /** App window initial state. */
    window: WindowMode;
    /** Whether to show a browser confirmation dialog before the app window closes. */
    confirmOnClose: boolean;
    /**
     * Absolute path to the dsh-app-launcher project root (contains install.ps1,
     * launcher\, config\). The "create shortcut" action writes config there and
     * runs install.ps1; empty disables it.
     */
    launcherRoot: string;
}
//# sourceMappingURL=types.d.ts.map