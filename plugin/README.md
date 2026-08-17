# dsh-app-launcher — DeepSeek Harness 插件

## 这是什么

这是 **DeepSeek Harness 的插件**，为桌面启动器（`dsh-app-launcher`）提供 GUI 配置能力：
安装后，在 Web GUI 的 **设置** 里会出现一个与"通用"平级的顶层 tab **"桌面启动器"**，
你可以在里面直接配置启动器（快捷方式名称/图标、harness 仓库路径、界面 URL、端口、浏览器、
窗口模式），并**一键生成桌面快捷方式**（`.lnk`）。

它做了什么：

- 把你在 GUI 里的配置写到 `~/.dsh/dsh-app-launcher/config.json`，
  `launcher/dsh-app.ps1` 会优先读这份配置（缺失时回退到项目的 `config\config.json`）。
- **"生成桌面快捷方式"**按钮：把生效配置写进启动器项目的 `config\config.json` 并运行其
  `install.ps1`，在桌面创建/更新快捷方式；双击它即以"桌面 App"方式启动 `dsh web`。

**单包双半**：它同时包含 Host 半（`dsh.bundle`，写配置 + 快捷方式路由）和浏览器半
（`dsh.client`，"桌面启动器"设置 tab）。下载/安装一次，两个半都装上。

## 怎么安装

安装后需要**完全重启 `dsh web`**（结束进程再启动）才能生效。

### 方式一：一键脚本（源码在本机时）

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-plugin.ps1
```

脚本会：把 `plugin\` 复制进 harness workspace → `pnpm install` → 构建 → 装进 web profile。

### 方式二：直接用预构建包（无需 harness 构建工具链）

`lib/` 已提交预构建产物，包本身即可安装：

```powershell
# 从本机路径
dsh plugin --profile web add E:\DeepSeekHarness\dsh-app-launcher\plugin
# 发布到 npm 后（见 MARKET.md）
dsh plugin --profile web add dsh-app-launcher
# 或从 GitHub 安装（插件在 plugin/ 子目录，必须带 #path:/plugin）
dsh plugin --profile web add github:Atliyasi/dsh-app-launcher#path:/plugin
```

### 手动步骤（等价于方式一）

```powershell
Copy-Item .\plugin <你的harness>\packages\extensions\dsh-app-launcher -Recurse
cd <你的harness>
pnpm install
pnpm --filter '@deepseek-ai/dsh-app-launcher' exec tsc -b
pnpm --filter '@deepseek-ai/dsh-app-launcher' bundle
pnpm dsh plugin --profile web add ./packages/extensions/dsh-app-launcher
```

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
   | 启动器项目路径 | `dsh-app-launcher` 项目**根目录**（含 `install.ps1`、`launcher\`），用于生成快捷方式 |

3. 点 **保存** —— 配置写入 `~/.dsh/dsh-app-launcher/config.json`，启动器立即使用。
4. （可选）点 **"生成桌面快捷方式"** —— 桌面出现 `.lnk`，以后双击即以桌面 App 方式启动。

## 项目结构

```
plugin/
├── package.json        # bundle + dsh.client 双声明（真实 semver 依赖，可 npm 发布）
├── tsconfig.json       # 进 harness 后生效（extends tsconfig.base.client.json）
├── tsdown.config.ts    # 复用 harness 的 clientBundle preset
├── cordis.patch.yml    # 挂载插件行（config 作为 settings base 层）
├── MARKET.md           # npm 发布 + dshmarket 上架指南
├── lib/                # 预构建产物（lib/index.js + lib/client.js + 类型，已提交）
└── src/
    ├── types.ts        # 纯类型（客户端安全）
    ├── schema.ts       # Host: settings 命名空间 + 展开为 launcher JSON
    ├── index.ts        # Host: installSettingsSection + 写 config.json + 快捷方式路由
    └── client/         # 浏览器半：顶层"桌面启动器"设置 tab
```

## 发布 / 上架 dshmarket

npm 发布、GitHub 安装、以及 awesome-dsh-plugin.com（dshmarket 目录）上架的完整步骤与
registry 条目模板见 [MARKET.md](MARKET.md)。

## 备注

- `plugin/` 的 `node_modules/`（junction 指向 harness 包）被 `.gitignore` 忽略；
  **`lib/` 已提交**（预构建产物，重新构建请走 `scripts/install-plugin.ps1`）。
- `tsconfig.host-check.json` / `tsconfig.client-check.json` / `tsconfig.emit.json` /
  `tsdown.build.config.ts` 是开发期的本地验证/就地构建脚手架，被 `.gitignore` 忽略，不随分发。
