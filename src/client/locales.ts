/** Card copy dictionaries. */
export const NS = 'settings.dshAppLauncher'

export type LauncherKey =
  | 'nav'
  | 'title'
  | 'description'
  | 'shortcutName'
  | 'shortcutIcon'
  | 'repo'
  | 'url'
  | 'port'
  | 'browser'
  | 'window'
  | 'launcherRoot'
  | 'confirmOnClose'
  | 'confirmOnCloseHint'
  | 'createShortcut'
  | 'save'
  | 'reset'
  | 'writableHint'

export const zh: Record<LauncherKey, string> = {
  nav: '桌面启动器',
  title: '桌面启动器',
  description: '桌面 App 启动器的配置：快捷方式图标、浏览器、仓库路径与窗口行为。',
  shortcutName: '快捷方式名称',
  shortcutIcon: '快捷方式图标',
  repo: '仓库路径',
  url: '界面地址',
  port: '端口',
  browser: '浏览器',
  window: '窗口模式',
  launcherRoot: '启动器项目路径',
  confirmOnClose: '关闭前确认',
  confirmOnCloseHint: '关闭窗口前弹出确认对话框',
  createShortcut: '生成桌面快捷方式',
  save: '保存',
  reset: '重置',
  writableHint: '当前设置文档不可写（内存模式）。',
}

export const en: Record<LauncherKey, string> = {
  nav: 'Desktop Launcher',
  title: 'Desktop Launcher',
  description: 'Desktop app launcher config: shortcut icon, browser, repository path and window behavior.',
  shortcutName: 'Shortcut name',
  shortcutIcon: 'Shortcut icon',
  repo: 'Repository path',
  url: 'UI URL',
  port: 'Port',
  browser: 'Browser',
  window: 'Window mode',
  launcherRoot: 'Launcher project root',
  confirmOnClose: 'Confirm before closing',
  confirmOnCloseHint: 'Show a confirmation dialog before closing the window',
  createShortcut: 'Create desktop shortcut',
  save: 'Save',
  reset: 'Reset',
  writableHint: 'Settings document is not writable (memory mode).',
}
