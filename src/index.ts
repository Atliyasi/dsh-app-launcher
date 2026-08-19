/**
 * dsh-app-launcher Host half: register the launcher settings namespace, write
 * the effective resolved config to a JSON file the PowerShell launcher reads,
 * and serve a "create desktop shortcut" route that writes the config into the
 * launcher project and runs its install.ps1. The plugin's own cordis.yml entry
 * config is the settings `base` layer; user overrides made through the GUI
 * settings section ride above it.
 */
import type { Context } from '@deepseek-ai/cordis'
import { installSettingsSection } from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-host-webserver'
import z from '@deepseek-ai/schemastery'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import type { ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { LAUNCHER_NS, LauncherSettingsSchema, toLauncherConfig, type LauncherSettings } from './schema.ts'
import type { Browser, WindowMode } from './types.ts'

const execFileAsync = promisify(execFile)

/** Plugin configuration: the launcher fields (the settings base layer) plus the output path. */
export interface Config extends LauncherSettings {
  /** Absolute path of the JSON the plugin writes for the PowerShell launcher. */
  outputFile?: string
}
export const Config: z<Config> = z.object({
  outputFile: z.string(),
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

/** Default output path when `outputFile` is not configured. */
export function defaultOutputFile(): string {
  return join(homedir(), '.dsh', 'dsh-app-launcher', 'config.json')
}

/** Strip the output-path field to build the settings `base` entry. */
function toSettingsEntry(config: Config): LauncherSettings {
  return {
    shortcutName: config.shortcutName,
    shortcutIcon: config.shortcutIcon,
    repo: config.repo,
    url: config.url,
    port: config.port,
    browser: config.browser as Browser,
    window: config.window as WindowMode,
    launcherRoot: config.launcherRoot,
    confirmOnClose: config.confirmOnClose,
  }
}

/** One JSON response body written to the requesting client. */
interface RouteResult {
  ok: boolean
  message: string
}

/** Answer the shortcut route with a JSON body and a sane status. */
function respond(res: ServerResponse, result: RouteResult, status = result.ok ? 200 : 400): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(result))
}

/** Write the effective config into the launcher project and run install.ps1. */
async function createShortcut(root: string, settings: LauncherSettings, logger: ReturnType<Context['logger']>): Promise<RouteResult> {
  if (!root || !existsSync(root)) {
    return { ok: false, message: `launcherRoot 不存在: ${root || '(未填写)'}。请先在"桌面启动器"设置里填写启动器项目路径。` }
  }
  const installScript = join(root, 'install.ps1')
  if (!existsSync(installScript)) {
    return { ok: false, message: `未找到 install.ps1: ${installScript}` }
  }
  const configPath = join(root, 'config', 'config.json')
  try {
    await mkdir(dirname(configPath), { recursive: true })
    await writeFile(configPath, JSON.stringify(toLauncherConfig(settings), null, 2), 'utf8')
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', installScript],
      { cwd: root, timeout: 60000, windowsHide: true },
    )
    logger.info(`desktop shortcut created: ${stdout}`)
    return { ok: true, message: `已生成桌面快捷方式：${settings.shortcutName}（${stdout.trim() || 'install.ps1 执行完成'}）` }
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err)
    const stderr = (err as { stderr?: string }).stderr
    logger.warn(`desktop shortcut creation failed: ${detail} ${stderr ?? ''}`)
    return { ok: false, message: `生成失败：${detail}${stderr ? ` ${stderr}` : ''}` }
  }
}

export function apply(ctx: Context, config: Config): void {
  const outputFile = config.outputFile ?? defaultOutputFile()
  const entry = toSettingsEntry(config)
  let source: () => LauncherSettings = () => entry

  const write = (): void => {
    const resolved = toLauncherConfig(source())
    void (async () => {
      await mkdir(dirname(outputFile), { recursive: true })
      await writeFile(outputFile, JSON.stringify(resolved, null, 2), 'utf8')
    })().catch((err: unknown) => {
      ctx.logger('dsh-app-launcher').warn(
        `failed to write launcher config to ${outputFile}: ${err instanceof Error ? err.message : String(err)}`,
      )
    })
  }

  installSettingsSection(ctx, LAUNCHER_NS, LauncherSettingsSchema, entry, {
    setSource: (current) => { source = current },
    onChange: () => { write() },
  })

  // "Create desktop shortcut" route: POST /dsh-app-launcher/shortcut.
  ctx.inject(['webServer'], (httpCtx) => {
    httpCtx.effect(() => httpCtx.webServer.register({
      kind: 'exact',
      path: '/dsh-app-launcher/shortcut',
      handler: (req, res) => {
        if (req.method !== 'POST') {
          respond(res, { ok: false, message: 'method not allowed' }, 405)
          return
        }
        void createShortcut(source().launcherRoot, source(), ctx.logger('dsh-app-launcher'))
          .then(result => respond(res, result))
          .catch((err: unknown) => respond(res, { ok: false, message: err instanceof Error ? err.message : String(err) }))
      },
    }), 'dsh-app-launcher: shortcut route')
  })
}
