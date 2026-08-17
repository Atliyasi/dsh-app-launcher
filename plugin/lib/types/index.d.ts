/**
 * dsh-app-launcher Host half: register the launcher settings namespace, write
 * the effective resolved config to a JSON file the PowerShell launcher reads,
 * and serve a "create desktop shortcut" route that writes the config into the
 * launcher project and runs its install.ps1. The plugin's own cordis.yml entry
 * config is the settings `base` layer; user overrides made through the GUI
 * settings section ride above it.
 */
import type { Context } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import { type LauncherSettings } from './schema.ts';
/** Plugin configuration: the launcher fields (the settings base layer) plus the output path. */
export interface Config extends LauncherSettings {
    /** Absolute path of the JSON the plugin writes for the PowerShell launcher. */
    outputFile?: string;
}
export declare const Config: z<Config>;
/** Default output path when `outputFile` is not configured. */
export declare function defaultOutputFile(): string;
export declare function apply(ctx: Context, config: Config): void;
//# sourceMappingURL=index.d.ts.map