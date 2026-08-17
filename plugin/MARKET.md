# 发布与插件市场上架（dshmarket）

`@deepseek-ai/dsh-app-launcher` 是**单个包同时含两个半**：`dsh.bundle`（Host 半，写配置 +
生成快捷方式路由）与 `dsh.client`（浏览器半，"桌面启动器"设置 tab）。所以**只需要下载/安装一次，
两个半都会装上**——市场或 `pnpm` 下载的都是同一个包。

`lib/` 已提交**预构建产物**（`lib/index.js` + `lib/client.js` + 类型），安装时**无需 harness
构建工具链**：`dsh plugin add` 直接装进 profile 即可。

## 1. 发布到 npm（可选，让 `pnpm add` / 市场可下载）

> 需要你有 npm 账号与发布权限（`npm login`）。本仓库沙箱没有网络/凭据，发布这步请你在本机终端执行。

`@deepseek-ai/*` 作用域不是你（`Atliyasi`）能发布的，发布前把 `package.json` 的 `name` 改成公开名：

```jsonc
// 建议：裸名或你自己的 scope
"name": "dsh-app-launcher",          // 或 "@atliyasi/dsh-app-launcher"
```

然后发布：

```powershell
cd <你的项目>\plugin
npm login
npm publish   # 或 pnpm publish（发布前会按 files 打包 lib + cordis.patch.yml）
```

发布后任何机器一行安装（装一次 = Host 半 + 浏览器半都装上）：

```powershell
dsh plugin --profile web add dsh-app-launcher
```

> 也可以不发布 npm：把仓库推到 GitHub。注意**本仓库是"集合仓库"**——`dsh-app-launcher` 是
> PowerShell 启动器项目，插件在 `plugin/` 子目录，仓库根没有 `package.json`。所以 GitHub 安装
> **必须带 `#path:/plugin`** 指向插件子目录（`lib/` 已提交，无需构建）：
>
> ```powershell
> dsh plugin --profile web add github:Atliyasi/dsh-app-launcher#path:/plugin
> ```
>
> 不带 `#path` 会装整个仓库根（无 dsh 元数据），出现"未声明 dsh 元数据，不会在启动时加载"。

## 2. 上架 dshmarket（awesome-dsh-plugin.com）

dshmarket 的目录来自第三方 registry **https://awesome-dsh-plugin.com/plugins.json**（本地快照在
`dshmarket/data/registry-snapshot.json`）。要进入市场，需要把插件条目加进该 registry（网站由
awesome-dsh-plugin 项目维护，按其贡献流程提交，通常是在其仓库/站点提交条目）。

条目格式（对齐现网条目）：

```json
{
  "name": "dsh-app-launcher",
  "owner": "Atliyasi",
  "url": "https://github.com/Atliyasi/dsh-app-launcher",
  "page": "https://awesome-dsh-plugin.com/p/Atliyasi/dsh-app-launcher/",
  "category": "dev",
  "description": {
    "en": "Desktop-app launcher for dsh web: a 'Desktop Launcher' settings tab (icon, browser, repo, port, url, window) plus one-click desktop-shortcut creation and a JSON config the PowerShell launcher reads.",
    "zh": "dsh web 的桌面 App 启动器：设置里新增『桌面启动器』tab（图标/浏览器/仓库/端口/URL/窗口），支持一键生成桌面快捷方式，并把配置写到 PowerShell 启动器读取的 JSON。"
  },
  "npm": "dsh-app-launcher",
  "stars": 0,
  "install": "dsh plugin --profile web add dsh-app-launcher",
  "added": "2026-08-17"
}
```

- `npm` 填发布后的包名；若走 GitHub 安装则填 `null`，并把 `install` 改成
  `dsh plugin --profile web add github:Atliyasi/dsh-app-launcher#path:/plugin`。
- 提交后，用户在 dshmarket 里搜索即可看到并**一键安装**（市场执行的就是 `install` 命令）。

> 注意：市场里已存在同类插件 **`dsh-desktop-shortcut`**（fuyue521，npm: `dsh-desktop-shortcut`）。
> 你的插件多了"GUI 配置 + 设置 tab + 由 harness 写配置"的能力，可在描述里强调差异。

## 3. 安装后的完整流程（用户视角）

1. `dsh plugin --profile web add dsh-app-launcher`（或市场一键安装）—— 两个半一次装上；
2. 重启 `dsh web`；
3. 设置 → **桌面启动器**：填 `启动器项目路径`（dsh-app-launcher 项目根目录）与各项配置；
4. 点 **"生成桌面快捷方式"** —— 桌面出现 `.lnk`，双击即启动 harness 桌面版；
5. 之后在 GUI 里改配置，启动器会自动读最新值（`~/.dsh/dsh-app-launcher/config.json`）。
