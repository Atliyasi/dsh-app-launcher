# dsh-app-launcher — harness plugin

把 `dsh-app-launcher` 的桌面启动器配置暴露到 **DeepSeek Harness 的 Web GUI**：

- **Host 半**注册 `dsh-app-launcher` settings 命名空间，并把生效配置写到
  `$DSH_HOME/dsh-app-launcher/config.json`（默认 `~/.dsh/dsh-app-launcher/config.json`）。
- **浏览器半**在 GUI **设置**里注册一个与"通用"平级的顶层 tab **"桌面启动器"**
  （Desktop Launcher），可改快捷方式名称/图标、仓库路径、URL、端口、浏览器与窗口模式，
  并有一个 **"生成桌面快捷方式"** 按钮：把生效配置写进启动器项目的 `config\config.json`
  并运行其 `install.ps1`，直接创建/更新桌面 `.lnk`（需要先填写"启动器项目路径"
  `launcherRoot`，即 `dsh-app-launcher` 项目根目录）。

`launcher/dsh-app.ps1` 现在优先读这份 harness 写出的 JSON，缺失时回退到本地的
`config/config.json`。

## 安装 / 构建

插件要在 harness checkout 内构建（复用其 workspace 工具链与未发布的
`clientBundle` preset）。在你的**普通终端**里运行：

```powershell
# 复制 plugin\ 进 harness、pnpm install、构建、装进 web profile
powershell -ExecutionPolicy Bypass -File .\scripts\install-plugin.ps1
```

装好后**完全重启** `dsh web`，在 **设置** 里会出现与"通用"平级的 **"桌面启动器"** tab。

## 手动步骤（等价于脚本）

```powershell
# 1. 复制插件进 harness workspace
Copy-Item .\plugin $env:YOUR_HARNESS\packages\extensions\dsh-app-launcher -Recurse
# 2. 在 harness 根目录注册 + 构建
cd $env:YOUR_HARNESS
pnpm install
pnpm --filter '@deepseek-ai/dsh-app-launcher' exec tsc -b
pnpm --filter '@deepseek-ai/dsh-app-launcher' bundle
# 3. 装进 web profile
pnpm dsh plugin --profile web add ./packages/extensions/dsh-app-launcher
```

## 结构

```
plugin/
├── package.json        # bundle + dsh.client 双声明（真实 semver 依赖，可 npm 发布）
├── tsconfig.json        # 进 harness 后生效（extends tsconfig.base.client.json）
├── tsdown.config.ts     # 复用 harness 的 clientBundle preset
├── cordis.patch.yml     # 挂载插件行（config 作为 settings base 层）
├── MARKET.md            # npm 发布 + dshmarket 上架指南
├── lib/                 # 预构建产物（lib/index.js + lib/client.js + 类型，已提交）
└── src/
    ├── types.ts         # 纯类型（客户端安全）
    ├── schema.ts        # Host: settings 命名空间 + 展开为 launcher JSON
    ├── index.ts         # Host: installSettingsSection + 写 config.json + 快捷方式路由
    └── client/          # 浏览器半：顶层"桌面启动器"设置 tab
```

## 发布 / 上架 dshmarket

本包是**单包含双半**（`dsh.bundle` + `dsh.client`），`lib/` 已提交预构建产物，可无需 harness
构建工具链直接安装。npm 发布、GitHub 安装、以及 awesome-dsh-plugin.com（dshmarket 目录）上架的
完整步骤与 registry 条目模板见 [MARKET.md](MARKET.md)。

## 备注

- `plugin/` 的 `node_modules/`（junction 指向 harness 包）被 `.gitignore` 忽略；
  **`lib/` 已提交**（预构建产物，重新构建请走 `scripts/install-plugin.ps1`）。
- `tsconfig.host-check.json` / `tsconfig.client-check.json` / `tsconfig.emit.json` /
  `tsdown.build.config.ts` 是**开发期的本地验证/就地构建脚手架**（对 harness 已安装的
  `@deepseek-ai` 包做 type-check 与就地打包，含硬编码 harness 路径），同样被
  `.gitignore` 忽略，不随分发。
- 正式构建请走 `scripts/install-plugin.ps1`（把插件复制进 harness workspace，用
  harness 自带的 `tsconfig.base.client.json` + `clientBundle` preset 构建）。
