# Deepseek Harness App Launcher

把 DeepSeek Harness 的 Web 界面打包成一个"桌面 App"体验:

- 启动 `dsh web` 服务(隐藏控制台窗口)
- 用无边框的 Edge/Chrome **App 窗口**打开界面(`--app` 模式,无地址栏/标签页)
- 关闭该窗口时,自动停止它自己启动的服务

所有设置(仓库路径、URL、端口、浏览器、窗口模式、**快捷方式图标路径**)都通过 `config\config.json` 配置。

## 目录结构

```
dsh-app-launcher/
├── README.md
├── install.ps1              # 生成/更新桌面快捷方式
├── .gitignore
├── config/
│   ├── config.json          # 所有可配置项
│   └── config.schema.json   # JSON 校验 schema
├── launcher/
│   ├── dsh-app.ps1          # 主逻辑:启服务 -> 开窗 -> 关窗停服
│   └── dsh-app.vbs          # 隐藏启动器(无 cmd 窗口)
└── assets/
    ├── README.md            # 图标说明
    └── deepseek.ico         # 快捷方式图标(已就位)
```

## 安装 / 使用

1. 按需编辑 `config\config.json`(仓库路径、图标路径等)。
2. 运行 `install.ps1`,在桌面生成 **Deepseek Harness** 快捷方式:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1
   ```
3. 双击桌面 **Deepseek Harness** 即可启动。

## 图标

快捷方式图标由 `config\config.json` → `shortcut.icon` 控制,默认指向
`assets\deepseek.ico`。该文件已就位,`install.ps1` 会把它设为快捷方式图标。

更换图标只需替换 `assets\deepseek.ico`(或修改 `config\config.json` 的
`shortcut.icon` 指向新的 `.ico`),然后重跑 `install.ps1` 即可。

> Windows 快捷方式图标必须为 `.ico` 格式(SVG 不行)。若配置的图标缺失,
> `install.ps1` 会退回系统默认图标并打印警告。

## 行为说明

- 如果服务**已在运行**,脚本会直接打开窗口**复用**现有服务,**不会**重复启动,也**不会**在关窗时误杀别人启动的服务。
- 如果服务**未在运行**,脚本自己启动服务,关闭 App 窗口时停止**它自己启动的**服务。
- 独立 `--user-data-dir` 保证 App 窗口是独立浏览器进程,`WaitForExit` 能正确反映"关窗即停"。

## 提交到 GitHub

### 前提

- 你有一个 GitHub 账号,并已在 `git` 中配置好凭据(HTTPS 凭据或 SSH key)。
- 你想在哪个账号/组织下托管这个仓库。

### 步骤

1. **在 GitHub 上新建一个空仓库**(不要勾选"Add a README"等初始化选项),
   记下仓库地址,例如:
   - HTTPS:`https://github.com/<你的用户名>/dsh-app-launcher.git`
   - 或 SSH:`git@github.com:<你的用户名>/dsh-app-launcher.git`

2. **在本地初始化仓库并提交**(在 `dsh-app-launcher` 目录内执行):
   ```bash
   cd E:\DeepSeekHarness\dsh-app-launcher
   git init
   git add .
   git commit -m "feat: DeepSeek Harness desktop app launcher"
   ```

3. **关联远程仓库并推送**(用你第 1 步记下的地址):
   ```bash
   git remote add origin https://github.com/<你的用户名>/dsh-app-launcher.git
   git branch -M main
   git push -u origin main
   ```

4. 完成后,其他机器/其他目录用以下方式拉取使用:
   ```bash
   git clone https://github.com/<你的用户名>/dsh-app-launcher.git
   ```

> 如果提示凭据失败,Windows 下建议用
> [Git Credential Manager](https://github.com/git-ecosystem/git-credential-manager)
> 登录,或改用 SSH 方式(先配置 SSH key)。

## 许可

MIT
