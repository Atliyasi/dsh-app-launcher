# DeepSeek Harness App Launcher

> **这不是一个运行在 dsh 进程内的 Cordis 插件。** 它是一个 Windows 桌面**配套工具**：
> 把 DeepSeek Harness 的 Web 界面包装成"桌面 App"体验，通过桌面快捷方式一键启动。
> 它运行在 dsh 进程之外，只负责启动 / 开窗 / 关窗停服，不扩展 harness 本身。

把 DeepSeek Harness 的 Web 界面打包成一个"桌面 App"体验：

- 启动 `dsh web` 服务（隐藏控制台窗口）
- 用无边框的 Edge/Chrome **App 窗口**打开界面（`--app` 模式，无地址栏/标签页）
- 关闭该窗口时，自动停止它自己启动的服务

所有设置（仓库路径、URL、端口、浏览器、窗口模式、快捷方式图标路径）都通过
`config\config.json` 配置（仓库只提交 `config\config.example.json` 模板，本机配置不入库）。

## 前置条件

- **Windows 10/11**（依赖 `wscript.exe` 与 `%LOCALAPPDATA%`）
- **Node.js**（用于以 `tsx` 启动 dsh 的 `apps\cli\src\bin.ts`）
- **Microsoft Edge 或 Google Chrome**（至少一个已安装）
- 一份已就绪的 **DeepSeek Harness 仓库**（`deepseek-harness`，已 `pnpm install`）

> 首次启动前若仓库尚未构建，`dsh web` 会提示运行 `pnpm run build`。本工具只负责拉起进程，
> 不会帮你构建仓库。

## 快速开始

1. 复制模板并填写本机路径：
   ```powershell
   copy config\config.example.json config\config.json
   ```
   编辑 `config\config.json`，把 `launcher.repo` 改成你的 `deepseek-harness` 仓库绝对路径。
2. 生成桌面快捷方式：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1
   ```
3. 双击桌面 **DeepSeek Harness** 即可启动。
4. 卸载（可选，加 `-StopServer` 会同时停掉监听在配置端口上的服务）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\uninstall.ps1 -StopServer
   ```

## 目录结构

```
dsh-app-launcher/
├── README.md
├── install.ps1              # 生成/更新桌面快捷方式
├── uninstall.ps1            # 移除快捷方式 + 浏览器 profile（可选停服）
├── LICENSE
├── config/
│   ├── config.example.json  # 分发模板（含占位路径）
│   ├── config.schema.json   # JSON 校验 schema
│   └── config.json          # 你的本机配置（已被 .gitignore，不入库）
├── launcher/
│   ├── dsh-app.ps1          # 主逻辑：启服务 -> 开窗 -> 关窗停服
│   └── dsh-app.vbs          # 隐藏启动器（无 cmd 窗口）
├── scripts/
│   ├── package.ps1          # 生成 release zip
│   └── install-plugin.ps1   # 构建并安装 harness 插件（GUI 配置）
├── plugin/
│   ├── README.md            # harness 插件说明
│   ├── package.json         # bundle + dsh.client 双声明
│   ├── cordis.patch.yml     # 挂载插件行
│   └── src/                 # Host（settings + 写 JSON）+ 浏览器半（设置卡片）
└── assets/
    ├── README.md            # 图标说明
    └── deepseek.ico         # 快捷方式图标（可选）
```

## 配置参考

| 键 | 说明 | 取值 |
|----|------|------|
| `shortcut.name` | 桌面快捷方式显示名 | 字符串 |
| `shortcut.targetVbs` | 相对项目根的 VBS 隐藏启动器路径 | `launcher\dsh-app.vbs` |
| `shortcut.icon` | 相对项目根的 `.ico` 路径（缺失则退回默认图标并告警） | 如 `assets\deepseek.ico` |
| `launcher.repo` | 要启动的 `deepseek-harness` 仓库**绝对路径** | `C:\...\deepseek-harness` |
| `launcher.url` | App 窗口打开的地址 | `http://127.0.0.1:3080` |
| `launcher.port` | dsh web 监听端口（用于探测是否已在运行） | 整数 |
| `launcher.browser` | 浏览器选择 | `auto` / `edge` / `chrome` |
| `launcher.window` | 窗口初始状态 | `maximized` / `normal` |

## 行为说明

- 如果服务**已在运行**，脚本会直接打开窗口**复用**现有服务，**不会**重复启动，也**不会**在关窗时误杀别人启动的服务。
- 如果服务**未在运行**，脚本自己启动服务，关闭 App 窗口时停止**它自己启动的**服务。
- 独立 `--user-data-dir`（`%LOCALAPPDATA%\dsh-app-browser-profile`）保证 App 窗口是独立浏览器进程，`WaitForExit` 能正确反映"关窗即停"。

## 故障排查

| 现象 | 原因 / 处理 |
|------|------|
| 启动即弹窗 "dsh repository or node not found" | `launcher.repo` 路径不对，或 Node 不在 PATH。 |
| 弹窗 "No supported browser found" | 未安装 Edge/Chrome；或配置的 `browser` 只指向缺失的那一款。 |
| 提示 dsh web 60 秒内未起来 | 仓库未构建（先跑 `pnpm run build`）、端口被占用，或 `repo` 指向错误。 |
| 窗口一开就退、还杀了服务 | 浏览器用了共享进程而非隔离 profile——请勿改动 `--user-data-dir` 逻辑。 |

## harness 插件（在 GUI 中配置启动器）

`plugin/` 目录是一个 DeepSeek Harness 插件，把启动器配置（图标、浏览器、仓库路径、
端口、URL、窗口模式）暴露到 Web GUI 的 **设置** 里一个与"通用"平级的顶层 tab
**"桌面启动器"**，保存后由插件写到
`~/.dsh/dsh-app-launcher/config.json`，`launcher\dsh-app.ps1` 优先读它、缺失时回退到
本地的 `config\config.json`。tab 里还有 **"生成桌面快捷方式"** 按钮：填写
"启动器项目路径"后一键创建/更新桌面 `.lnk`（写配置到 `config\config.json` 并运行
`install.ps1`）。

安装（需在能写 harness checkout 的普通终端里运行）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-plugin.ps1
```

详见 [plugin\README.md](plugin/README.md)。

## 打包与分发

一键产出干净的 release zip（剔除 git 元数据、本机 `config.json` 等）：
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1
# 指定版本号（默认取最近 git tag，无 tag 则 0.0.0）
powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1 -Version 1.2.0
```
产物在 `dist\dsh-app-launcher-<version>.zip`。发布到 GitHub Release 后，在仓库
**Settings → Topics** 添加话题 **`dsh-plugin`**，让它在 DeepSeek Harness 生态里可被搜索到。

## 许可

[MIT](LICENSE)
