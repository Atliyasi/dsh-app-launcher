import z from '@deepseek-ai/schemastery';
import type { LauncherSettings } from './types.ts';
export type { LauncherSettings } from './types.ts';
export declare const LAUNCHER_NS_NAME = "dsh-app-launcher";
export declare const LAUNCHER_NS: import("@deepseek-ai/dsh-settings").SettingsNamespace;
export declare const LauncherSettingsSchema: z<LauncherSettings>;
/**
 * Map the flat settings namespace onto the nested shape the PowerShell
 * launcher (`launcher/dsh-app.ps1`) reads.
 */
export declare function toLauncherConfig(s: LauncherSettings): unknown;
//# sourceMappingURL=schema.d.ts.map