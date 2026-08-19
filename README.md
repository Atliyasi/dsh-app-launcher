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
  （隐藏控制台启动服务 → 无边框 Edge/Chrome App 窗口打开界面 → 关窗停服）。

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
- 独立 `--user-data-dir`（`%LOCALAPPDATA%\dsh-app-browser-profile`）保证"关窗即停"。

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
