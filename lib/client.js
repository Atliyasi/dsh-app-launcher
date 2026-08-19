window.__ModuleLoader__.load({
	id: "dsh-app-launcher",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let _deepseek_ai_dsh_client_runtime_client = require("@deepseek-ai/dsh-client-runtime/client");
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/controller.ts
		/** Browser card controller: staged draft over the launcher settings scope. */
		/** Bridges the launcher settings scope onto the card. */
		var LauncherCardController = class {
			scope;
			store;
			constructor(scope) {
				this.scope = scope;
				this.store = (0, _deepseek_ai_dsh_client_runtime_client.createSnapshotStore)(this.project());
				scope.subscribe(() => {
					this.store.set(this.project());
				});
			}
			project() {
				const snap = this.scope.getSnapshot();
				const v = snap.value;
				const base = snap.base;
				return {
					shortcutName: v?.shortcutName ?? "",
					shortcutIcon: v?.shortcutIcon ?? "",
					repo: v?.repo ?? "",
					url: v?.url ?? "",
					port: String(v?.port ?? ""),
					browser: v?.browser ?? "auto",
					window: v?.window ?? "maximized",
					launcherRoot: v?.launcherRoot ?? "",
					confirmOnClose: v?.confirmOnClose ?? true,
					writable: snap.writable,
					status: snap.status,
					base: base === void 0 ? void 0 : {
						shortcutName: base.shortcutName,
						shortcutIcon: base.shortcutIcon,
						repo: base.repo,
						url: base.url,
						port: String(base.port),
						browser: base.browser,
						window: base.window,
						launcherRoot: base.launcherRoot,
						confirmOnClose: base.confirmOnClose
					},
					user: snap.user
				};
			}
			async save(draft) {
				const port = Number(draft.port);
				const writes = [
					["shortcutName", draft.shortcutName],
					["shortcutIcon", draft.shortcutIcon],
					["repo", draft.repo],
					["url", draft.url],
					["port", Number.isFinite(port) ? port : 3080],
					["browser", draft.browser],
					["window", draft.window],
					["launcherRoot", draft.launcherRoot],
					["confirmOnClose", draft.confirmOnClose]
				];
				await Promise.all(writes.map(([field, value]) => this.scope.set(field, value)));
			}
			resetAll() {
				for (const field of [
					"shortcutName",
					"shortcutIcon",
					"repo",
					"url",
					"port",
					"browser",
					"window",
					"launcherRoot",
					"confirmOnClose"
				]) this.scope.unset(field);
			}
			inject() {
				return {
					hooks: { launcherCard: this.store },
					save: (draft) => this.save(draft),
					resetAll: () => this.resetAll()
				};
			}
		};
		//#endregion
		//#region src/client/LauncherSection.tsx
		/** The dsh-app-launcher settings section (top-level tab beside General). */
		const BROWSERS = [
			["auto", "auto"],
			["edge", "edge"],
			["chrome", "chrome"]
		];
		const WINDOWS = [["maximized", "maximized"], ["normal", "normal"]];
		const FIELD_STYLE = {
			display: "flex",
			flexDirection: "column",
			gap: 4,
			marginBottom: 10
		};
		const LABEL_STYLE = {
			fontSize: 12,
			color: "var(--dsw-alias-label-secondary, #888)"
		};
		const INPUT_STYLE = {
			padding: "6px 8px",
			border: "1px solid var(--dsw-alias-border-l2, #ccc)",
			borderRadius: 6,
			background: "var(--dsw-alias-bg-layer-1, #fff)",
			color: "inherit",
			fontSize: 13,
			width: "100%",
			boxSizing: "border-box"
		};
		/** Render the launcher settings section. */
		function LauncherSection(props) {
			const { t } = props;
			const state = props.useLauncherCard((s) => s);
			const disabled = !state.writable;
			const [draft, setDraft] = (0, react.useState)(() => ({
				shortcutName: state.shortcutName,
				shortcutIcon: state.shortcutIcon,
				repo: state.repo,
				url: state.url,
				port: state.port,
				browser: state.browser,
				window: state.window,
				launcherRoot: state.launcherRoot,
				confirmOnClose: state.confirmOnClose
			}));
			const [touched, setTouched] = (0, react.useState)(false);
			(0, react.useEffect)(() => {
				if (touched) return;
				setDraft({
					shortcutName: state.shortcutName,
					shortcutIcon: state.shortcutIcon,
					repo: state.repo,
					url: state.url,
					port: state.port,
					browser: state.browser,
					window: state.window,
					launcherRoot: state.launcherRoot,
					confirmOnClose: state.confirmOnClose
				});
			}, [state, touched]);
			const edit = (key, value) => {
				setTouched(true);
				setDraft((prev) => ({
					...prev,
					[key]: value
				}));
			};
			const [shortcutResult, setShortcutResult] = (0, react.useState)(null);
			const [creating, setCreating] = (0, react.useState)(false);
			const createShortcut = async () => {
				setCreating(true);
				setShortcutResult(null);
				try {
					await props.save(draft);
					const resp = await fetch("/dsh-app-launcher/shortcut", { method: "POST" });
					let data;
					try {
						data = await resp.json();
					} catch {
						data = {
							ok: false,
							message: `HTTP ${resp.status}`
						};
					}
					setShortcutResult({
						ok: data.ok,
						text: data.message
					});
				} catch (err) {
					setShortcutResult({
						ok: false,
						text: err instanceof Error ? err.message : String(err)
					});
				} finally {
					setCreating(false);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					flexDirection: "column",
					gap: 8,
					padding: 8
				},
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: {
							fontSize: 15,
							fontWeight: 600
						},
						children: t("title")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: {
							fontSize: 13,
							opacity: .7,
							marginBottom: 8
						},
						children: t("description")
					}),
					state.status === "unavailable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: {
							fontSize: 12,
							opacity: .6
						},
						children: t("writableHint")
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-shortcut-name",
							children: t("shortcutName")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-shortcut-name",
							style: INPUT_STYLE,
							disabled,
							value: draft.shortcutName,
							onChange: (e) => edit("shortcutName", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-shortcut-icon",
							children: t("shortcutIcon")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-shortcut-icon",
							style: INPUT_STYLE,
							disabled,
							value: draft.shortcutIcon,
							onChange: (e) => edit("shortcutIcon", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-repo",
							children: t("repo")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-repo",
							style: INPUT_STYLE,
							disabled,
							value: draft.repo,
							onChange: (e) => edit("repo", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-url",
							children: t("url")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-url",
							style: INPUT_STYLE,
							disabled,
							value: draft.url,
							onChange: (e) => edit("url", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-port",
							children: t("port")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-port",
							style: INPUT_STYLE,
							disabled,
							value: draft.port,
							onChange: (e) => edit("port", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-browser",
							children: t("browser")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
							id: "launcher-browser",
							style: INPUT_STYLE,
							disabled,
							value: draft.browser,
							onChange: (e) => edit("browser", e.target.value),
							children: BROWSERS.map(([value, label]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value,
								children: label
							}, value))
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-window",
							children: t("window")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
							id: "launcher-window",
							style: INPUT_STYLE,
							disabled,
							value: draft.window,
							onChange: (e) => edit("window", e.target.value),
							children: WINDOWS.map(([value, label]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value,
								children: label
							}, value))
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-confirm-on-close",
							children: t("confirmOnClose")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: { display: "flex", alignItems: "center", gap: 6, fontSize: 13 },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								id: "launcher-confirm-on-close",
								type: "checkbox",
								disabled,
								checked: draft.confirmOnClose,
								onChange: (e) => edit("confirmOnClose", e.target.checked)
							}), t("confirmOnCloseHint")]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: FIELD_STYLE,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							style: LABEL_STYLE,
							htmlFor: "launcher-root",
							children: t("launcherRoot")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "launcher-root",
							style: INPUT_STYLE,
							disabled,
							value: draft.launcherRoot,
							onChange: (e) => edit("launcherRoot", e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							gap: 8,
							marginTop: 4,
							flexWrap: "wrap"
						},
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								disabled,
								onClick: () => {
									props.save(draft);
									setTouched(false);
								},
								children: t("save")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								disabled,
								onClick: () => {
									setTouched(false);
									props.resetAll();
								},
								children: t("reset")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								disabled: disabled || creating,
								onClick: () => void createShortcut(),
								children: creating ? "…" : t("createShortcut")
							})
						]
					}),
					shortcutResult !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: {
							fontSize: 13,
							marginTop: 6,
							color: shortcutResult.ok ? "var(--dsw-alias-state-success-primary, #2e7d32)" : "var(--dsw-alias-state-error-primary, #c62828)"
						},
						children: shortcutResult.text
					}) : null
				]
			});
		}
		//#endregion
		//#region src/client/locales.ts
		/** Card copy dictionaries. */
		const NS = "settings.dshAppLauncher";
		const zh = {
			nav: "桌面启动器",
			title: "桌面启动器",
			description: "桌面 App 启动器的配置：快捷方式图标、浏览器、仓库路径与窗口行为。",
			shortcutName: "快捷方式名称",
			shortcutIcon: "快捷方式图标",
			repo: "仓库路径",
			url: "界面地址",
			port: "端口",
			browser: "浏览器",
			window: "窗口模式",
			launcherRoot: "启动器项目路径",
			confirmOnClose: "关闭前确认",
			confirmOnCloseHint: "关闭窗口前弹出确认对话框",
			createShortcut: "生成桌面快捷方式",
			save: "保存",
			reset: "重置",
			writableHint: "当前设置文档不可写（内存模式）。"
		};
		const en = {
			nav: "Desktop Launcher",
			title: "Desktop Launcher",
			description: "Desktop app launcher config: shortcut icon, browser, repository path and window behavior.",
			shortcutName: "Shortcut name",
			shortcutIcon: "Shortcut icon",
			repo: "Repository path",
			url: "UI URL",
			port: "Port",
			browser: "Browser",
			window: "Window mode",
			launcherRoot: "Launcher project root",
			confirmOnClose: "Confirm before closing",
			confirmOnCloseHint: "Show a confirmation dialog before closing the window",
			createShortcut: "Create desktop shortcut",
			save: "Save",
			reset: "Reset",
			writableHint: "Settings document is not writable (memory mode)."
		};
		//#endregion
		//#region src/client/index.ts
		/** The settings namespace this section edits (spelled, not imported: a client
		* package must not depend on a Host package). */
		const LAUNCHER_NS_NAME = "dsh-app-launcher";
		/** Required services: slots + locale for the section, settingsScope for the scope. */
		const inject = [
			"slots",
			"locale",
			"settingsScope"
		];
		/** Mount a top-level settings section "桌面启动器" (Desktop Launcher) beside General. */
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-app-launcher: section dictionaries");
			const t = ctx.locale.bind(NS);
			const scope = ctx.settingsScope.bind({ namespace: LAUNCHER_NS_NAME });
			const controller = new LauncherCardController(scope);
			const onBeforeUnload = (event) => {
				const enabled = scope.getSnapshot().value?.confirmOnClose;
				if (enabled) {
					event.preventDefault();
					event.returnValue = "";
				}
			};
			ctx.effect(() => {
				window.addEventListener("beforeunload", onBeforeUnload);
				return () => window.removeEventListener("beforeunload", onBeforeUnload);
			}, "dsh-app-launcher: confirm-before-close");
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "dsh-app-launcher",
				order: 1,
				label: () => t("nav"),
				locale: NS,
				inject: () => controller.inject()
			}, LauncherSection));
		}
		//#endregion
		exports.LAUNCHER_NS_NAME = LAUNCHER_NS_NAME;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map