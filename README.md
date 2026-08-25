# dsh-app-launcher — DeepSeek Harness 插件

> 这是一个 DeepSeek Harness 插件，仓库根就是这个插件包（`package.json` + `dsh` 元数据 +
> 预构建 `lib/`）。它也随包带上启动器用的 PowerShell 脚本（`install.ps1`、`launcher\`、`assets\`）。

## 这是什么

为桌面启动器提供 **GUI 配置**：安装后，Web GUI 的 **设置** 里会出现一个与"通用"平级的
顶层 tab **"桌面启动器"**，你可以在里面直接配置启动器（快捷方式名称/图标、harness 仓库路径、
界面 URL、端口、浏览器、窗口模式），并**一键生成桌面快捷方式**（`.lnk`）。

它做了什么：

- 把你在 GUI 里的配置写到 `~/.dsh/dsh-app-launcher/config.json`，
  `launcher/dsh-app.ps1` 会优先读这份配置（缺失时回退到项目的 `config\config.json`）。
- **"生成桌面快捷方式"**按钮：把生效配置写进启动器项目的 `config\config.json` 并运行其
  `install.ps1`，在桌面创建/更新快捷方式；双击它即以"桌面 App"方式启动 `dsh web`
  （隐藏控制台启动服务 → 无边框 Edge/Chrome App 窗口打开界面 → 关窗时优雅停服：
  通过 `POST /dsh-app-launcher/stop` 让 dsh 走正常的插件销毁流程释放锁，而非暴力 `Kill`）。

**单包双半**：同时包含 Host 半（`dsh.bundle`，写配置 + 快捷方式路由）和浏览器半
（`dsh.client`，"桌面启动器"设置 tab）。下载/安装一次，两个半都装上。

## 怎么安装

安装后需要**完全重启 `dsh web`**（结束进程再启动）才能生效。

```powershell
# 本仓库根就是插件包（预构建，无需 harness 构建工具链）
dsh plugin --profile web add E:\DeepSeekHarness\dsh-app-launcher

# 发布到 npm 后（见 MARKET.md）
dsh plugin --profile web add dsh-app-launcher

# 或从 GitHub（现在根就是插件，直接可用）
dsh plugin --profile web add github:Atliyasi/dsh-app-launcher
```

> 开发期改了源码要重新构建：跑 `scripts\install-plugin.ps1`（在 harness workspace 内
> 构建并装进 web profile）。

## 怎么配置

1. 重启后打开 **设置**，点 **"桌面启动器"** tab（与"通用"平级）。
2. 填写各配置项：

   | 字段 | 说明 |
   |------|------|
   | 快捷方式名称 | 桌面快捷方式的显示名（默认 `Deepseek Harness`） |
   | 快捷方式图标 | 图标路径，相对启动器项目根目录（默认 `assets/deepseek.ico`） |
   | 仓库路径 | 要启动的 `deepseek-harness` 仓库**绝对路径** |
   | 界面地址 | App 窗口打开的 URL（默认 `http://127.0.0.1:3080`） |
   | 端口 | dsh web 监听端口（用于探测是否已在运行） |
   | 浏览器 | `auto` / `edge` / `chrome` |
   | 窗口模式 | `maximized` / `normal` |
   | 关闭前确认 | 勾选后，关闭 App 窗口前弹出确认对话框（默认开启） |
   | 启动器项目路径 | 本插件包**根目录**（含 `install.ps1`、`launcher\`），用于生成快捷方式 |

3. 点 **保存** —— 配置写入 `~/.dsh/dsh-app-launcher/config.json`，启动器立即使用。
4. （可选）点 **"生成桌面快捷方式"** —— 桌面出现 `.lnk`，以后双击即以桌面 App 方式启动。

## 桌面启动器本体（PowerShell 脚本）

不需要插件，也可以手动用脚本创建桌面快捷方式：

```powershell
# 配置 config\config.json（参考 config.example.json），然后：
powershell -ExecutionPolicy Bypass -File .\install.ps1        # 创建/更新桌面快捷方式
powershell -ExecutionPolicy Bypass -File .\uninstall.ps1 -StopServer   # 卸载
```

`launcher\dsh-app.ps1` 读取顺序：`~/.dsh/dsh-app-launcher/config.json`（插件写入）→
`config\config.json`（本机）。

行为说明：

- 服务已在运行 → 直接开窗复用，不重复启动、不误杀别人的服务。
- 服务未在运行 → 自己启动，关 App 窗口时停掉**它自己启动的**服务。
- 关窗停服是**优雅关闭**：插件在 Host 注册了 `POST /dsh-app-launcher/stop` 路由，
  关窗后启动器会请求 dsh 通过 `ctx.appExit` 走正常的 `fiber.dispose()` 流程，让每个插件
  （如 task-board 的 ledger 锁）都能释放自己的文件锁再退出；只有优雅关闭超时或接口不可用
  （装了旧版插件）时才退回 `Kill` 兜底，避免残留 `.lock` 导致下次启动报错。
- 独立 `--user-data-dir`（`%LOCALAPPDATA%\dsh-app-browser-profile`）保证"关窗即停"。

## 优雅关闭（Graceful Shutdown）

浏览器关闭后，启动器默认**不再直接暴力终止** `dsh web` 进程，而是先请求一次优雅关闭：

- 插件 Host 半注册了路由 **`POST /dsh-app-launcher/stop`**（与“生成桌面快捷方式”
  `/dsh-app-launcher/shortcut` 同源，读取的 `url`/`port` 来自配置）。
- 该路由通过 `ctx.get('appExit')` 调用 dsh 命令行提供的**有界关机控制器**
  （`@deepseek-ai/dsh-cmdline`）→ `shutdown.shutdown(0)` → `fiber.dispose()`。
  这会自上而下销毁整棵插件树，每个插件的销毁逻辑都会执行——包括释放文件锁、落盘状态等。
- 完成销毁后才设置进程退出码，进程正常退出，不会残留 `ledger-v2.lock` 之类的锁文件。

`launcher/dsh-app.ps1` 的 `Stop-OwnedServerGracefully` 会：

1. `Invoke-RestMethod` 请求 `POST {url}/dsh-app-launcher/stop`；
2. 轮询等待自己启动的进程在 **15 秒**内退出；
3. 只有超时或接口不可用（比如装着没有该路由的旧版插件）时才回退到 `$server.Kill()`。

`uninstall.ps1 -StopServer` 也采用同样的策略：先请求优雅关闭并等待端口释放（10 秒），
超时才 `Stop-Process -Force` 兜底。

> 如果你之前因为暴力关闭留下了残留锁（报错形如
> “task-board ledger is already owned by process …”），在确认没有其它 DSH 实例在运行后，
> 手动删除 `%USERPROFILE%\.dsh\task-board\ledger-v2.lock` 再重启即可；
> 升级到本版本后，正常关窗会走优雅关闭，不再产生这种残留。

## 项目结构

```
dsh-app-launcher/           # ← 同时是插件包（package.json + dsh 元数据）
├── package.json            # bundle + dsh.client 双声明（真实 semver，可 npm 发布）
├── src/                    # Host（settings + 写 JSON + 快捷方式路由）+ 浏览器半
├── lib/                    # 预构建产物（lib/index.js + lib/client.js + 类型，已提交）
├── cordis.patch.yml        # 挂载插件行
├── MARKET.md               # npm 发布 + dshmarket 上架指南
├── install.ps1             # 手动生成桌面快捷方式
├── uninstall.ps1           # 移除快捷方式 + 浏览器 profile（可选停服）
├── launcher/               # dsh-app.ps1 + dsh-app.vbs（启服务/开窗/关窗停服）
├── config/                 # config.example.json + config.schema.json（本机 config.json 不入库）
├── assets/                 # deepseek.ico 快捷方式图标
└── scripts/
    ├── install-plugin.ps1  # 开发期：在 harness 内构建并装进 web profile
    └── package.ps1         # 生成启动器 release zip
```

## 打包与分发

- **插件 npm 包**：`pnpm pack`（或 `npm pack`）产出 `dsh-app-launcher-<version>.tgz`，
  内容见 `package.json` 的 `files`（含插件 + 启动器脚本 + assets，自包含）。发布步骤见
  [MARKET.md](MARKET.md)。
- **启动器 release zip**：`powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1`，
  产物在 `dist\`。

## 许可

[MIT](LICENSE)
