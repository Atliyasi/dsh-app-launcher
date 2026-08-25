import { installSettingsSection, settingsNamespace } from "@deepseek-ai/dsh-settings";
import z from "@deepseek-ai/schemastery";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
const LAUNCHER_NS = settingsNamespace("dsh-app-launcher");
const LauncherSettingsSchema = z.object({
	shortcutName: z.string().default("Deepseek Harness"),
	shortcutIcon: z.string().default("assets/deepseek.ico"),
	repo: z.string().default(""),
	url: z.string().default("http://127.0.0.1:3080"),
	port: z.number().step(1).default(3080),
	browser: z.union([
		"auto",
		"edge",
		"chrome"
	]).default("auto"),
	window: z.union(["maximized", "normal"]).default("maximized"),
	launcherRoot: z.string().default(""),
	confirmOnClose: z.boolean().default(true)
});
/**
* Map the flat settings namespace onto the nested shape the PowerShell
* launcher (`launcher/dsh-app.ps1`) reads.
*/
function toLauncherConfig(s) {
	return {
		shortcut: {
			name: s.shortcutName,
			icon: s.shortcutIcon,
			targetVbs: "launcher\\dsh-app.vbs"
		},
		launcher: {
			repo: s.repo,
			url: s.url,
			port: s.port,
			browser: s.browser,
			window: s.window,
			confirmOnClose: s.confirmOnClose
		}
	};
}
//#endregion
//#region lib/types/index.js
const execFileAsync = promisify(execFile);
const Config = z.object({
	outputFile: z.string(),
	shortcutName: z.string().default("Deepseek Harness"),
	shortcutIcon: z.string().default("assets/deepseek.ico"),
	repo: z.string().default(""),
	url: z.string().default("http://127.0.0.1:3080"),
	port: z.number().step(1).default(3080),
	browser: z.union([
		"auto",
		"edge",
		"chrome"
	]).default("auto"),
	window: z.union(["maximized", "normal"]).default("maximized"),
	launcherRoot: z.string().default(""),
	confirmOnClose: z.boolean().default(true)
});
/** Default output path when `outputFile` is not configured. */
function defaultOutputFile() {
	return join(homedir(), ".dsh", "dsh-app-launcher", "config.json");
}
/** Strip the output-path field to build the settings `base` entry. */
function toSettingsEntry(config) {
	return {
		shortcutName: config.shortcutName,
		shortcutIcon: config.shortcutIcon,
		repo: config.repo,
		url: config.url,
		port: config.port,
		browser: config.browser,
		window: config.window,
		launcherRoot: config.launcherRoot,
		confirmOnClose: config.confirmOnClose
	};
}
/** Answer the shortcut route with a JSON body and a sane status. */
function respond(res, result, status = result.ok ? 200 : 400) {
	res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
	res.end(JSON.stringify(result));
}
/**
* Request a graceful shutdown of the whole `dsh web` process. This is the
* in-process replacement for a hard `process.kill()` from the PowerShell
* launcher: it lets every plugin run its normal disposal (release file locks,
* flush state) instead of leaving stale `.lock` files behind after a forced
* termination.
*/
function requestGracefulStop(ctx) {
	const exit = ctx.get("appExit");
	if (typeof exit !== "function") return {
		ok: false,
		message: "dsh 未提供退出接口（appExit 不可用），无法优雅关闭服务。"
	};
	setImmediate(() => {
		exit(0);
	});
	return {
		ok: true,
		message: "已请求优雅关闭 dsh 服务，等待插件释放锁后退出。"
	};
}
/** Write the effective config into the launcher project and run install.ps1. */
async function createShortcut(root, settings, logger) {
	if (!root || !existsSync(root)) return {
		ok: false,
		message: `launcherRoot 不存在: ${root || "(未填写)"}。请先在"桌面启动器"设置里填写启动器项目路径。`
	};
	const installScript = join(root, "install.ps1");
	if (!existsSync(installScript)) return {
		ok: false,
		message: `未找到 install.ps1: ${installScript}`
	};
	const configPath = join(root, "config", "config.json");
	try {
		await mkdir(dirname(configPath), { recursive: true });
		await writeFile(configPath, JSON.stringify(toLauncherConfig(settings), null, 2), "utf8");
		const { stdout } = await execFileAsync("powershell.exe", [
			"-NoProfile",
			"-ExecutionPolicy",
			"Bypass",
			"-File",
			installScript
		], {
			cwd: root,
			timeout: 6e4,
			windowsHide: true
		});
		logger.info(`desktop shortcut created: ${stdout}`);
		return {
			ok: true,
			message: `已生成桌面快捷方式：${settings.shortcutName}（${stdout.trim() || "install.ps1 执行完成"}）`
		};
	} catch (err) {
		const detail = err instanceof Error ? err.message : String(err);
		const stderr = err.stderr;
		logger.warn(`desktop shortcut creation failed: ${detail} ${stderr ?? ""}`);
		return {
			ok: false,
			message: `生成失败：${detail}${stderr ? ` ${stderr}` : ""}`
		};
	}
}
function apply(ctx, config) {
	const outputFile = config.outputFile ?? defaultOutputFile();
	const entry = toSettingsEntry(config);
	let source = () => entry;
	const write = () => {
		const resolved = toLauncherConfig(source());
		(async () => {
			await mkdir(dirname(outputFile), { recursive: true });
			await writeFile(outputFile, JSON.stringify(resolved, null, 2), "utf8");
		})().catch((err) => {
			ctx.logger("dsh-app-launcher").warn(`failed to write launcher config to ${outputFile}: ${err instanceof Error ? err.message : String(err)}`);
		});
	};
	installSettingsSection(ctx, LAUNCHER_NS, LauncherSettingsSchema, entry, {
		setSource: (current) => {
			source = current;
		},
		onChange: () => {
			write();
		}
	});
	ctx.inject(["webServer"], (httpCtx) => {
		httpCtx.effect(() => httpCtx.webServer.register({
			kind: "exact",
			path: "/dsh-app-launcher/shortcut",
			handler: (req, res) => {
				if (req.method !== "POST") {
					respond(res, {
						ok: false,
						message: "method not allowed"
					}, 405);
					return;
				}
				createShortcut(source().launcherRoot, source(), ctx.logger("dsh-app-launcher")).then((result) => respond(res, result)).catch((err) => respond(res, {
					ok: false,
					message: err instanceof Error ? err.message : String(err)
				}));
			}
		}), "dsh-app-launcher: shortcut route");
	httpCtx.effect(() => httpCtx.webServer.register({
		kind: "exact",
		path: "/dsh-app-launcher/stop",
		handler: (req, res) => {
			if (req.method !== "POST") {
				respond(res, {
					ok: false,
					message: "method not allowed"
				}, 405);
				return;
			}
			respond(res, requestGracefulStop(ctx));
		}
	}), "dsh-app-launcher: graceful stop route");
	});
}
//#endregion
export { Config, apply, defaultOutputFile };
