import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** The dsh-app-launcher settings section (top-level tab beside General). */
import { useEffect, useState } from 'react';
const BROWSERS = [
    ['auto', 'auto'],
    ['edge', 'edge'],
    ['chrome', 'chrome'],
];
const WINDOWS = [
    ['maximized', 'maximized'],
    ['normal', 'normal'],
];
const FIELD_STYLE = {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    marginBottom: 10,
};
const LABEL_STYLE = {
    fontSize: 12,
    color: 'var(--dsw-alias-label-secondary, #888)',
};
const INPUT_STYLE = {
    padding: '6px 8px',
    border: '1px solid var(--dsw-alias-border-l2, #ccc)',
    borderRadius: 6,
    background: 'var(--dsw-alias-bg-layer-1, #fff)',
    color: 'inherit',
    fontSize: 13,
    width: '100%',
    boxSizing: 'border-box',
};
/** Render the launcher settings section. */
export function LauncherSection(props) {
    const { t } = props;
    const state = props.useLauncherCard((s) => s);
    const disabled = !state.writable;
    // Local staged draft, seeded from the resolved scope value.
    const [draft, setDraft] = useState(() => ({
        shortcutName: state.shortcutName,
        shortcutIcon: state.shortcutIcon,
        repo: state.repo,
        url: state.url,
        port: state.port,
        browser: state.browser,
        window: state.window,
        launcherRoot: state.launcherRoot,
        confirmOnClose: state.confirmOnClose,
    }));
    // Re-seed the draft whenever the authoritative snapshot changes and the user
    // has not yet edited (a save or external change lands as a fresh snapshot).
    const [touched, setTouched] = useState(false);
    useEffect(() => {
        if (touched)
            return;
        setDraft({
            shortcutName: state.shortcutName,
            shortcutIcon: state.shortcutIcon,
            repo: state.repo,
            url: state.url,
            port: state.port,
            browser: state.browser,
            window: state.window,
            launcherRoot: state.launcherRoot,
            confirmOnClose: state.confirmOnClose,
        });
    }, [state, touched]);
    const edit = (key, value) => {
        setTouched(true);
        setDraft((prev) => ({ ...prev, [key]: value }));
    };
    // "Create desktop shortcut": persist the draft, then ask the Host to write
    // the config into the launcher project and run install.ps1.
    const [shortcutResult, setShortcutResult] = useState(null);
    const [creating, setCreating] = useState(false);
    const createShortcut = async () => {
        setCreating(true);
        setShortcutResult(null);
        try {
            await props.save(draft);
            const resp = await fetch('/dsh-app-launcher/shortcut', { method: 'POST' });
            let data;
            try {
                data = await resp.json();
            }
            catch {
                data = { ok: false, message: `HTTP ${resp.status}` };
            }
            setShortcutResult({ ok: data.ok, text: data.message });
        }
        catch (err) {
            setShortcutResult({ ok: false, text: err instanceof Error ? err.message : String(err) });
        }
        finally {
            setCreating(false);
        }
    };
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 8, padding: 8 }, children: [_jsx("div", { style: { fontSize: 15, fontWeight: 600 }, children: t('title') }), _jsx("div", { style: { fontSize: 13, opacity: 0.7, marginBottom: 8 }, children: t('description') }), state.status === 'unavailable'
                ? _jsx("div", { style: { fontSize: 12, opacity: 0.6 }, children: t('writableHint') })
                : null, _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-shortcut-name", children: t('shortcutName') }), _jsx("input", { id: "launcher-shortcut-name", style: INPUT_STYLE, disabled: disabled, value: draft.shortcutName, onChange: (e) => edit('shortcutName', e.target.value) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-shortcut-icon", children: t('shortcutIcon') }), _jsx("input", { id: "launcher-shortcut-icon", style: INPUT_STYLE, disabled: disabled, value: draft.shortcutIcon, onChange: (e) => edit('shortcutIcon', e.target.value) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-repo", children: t('repo') }), _jsx("input", { id: "launcher-repo", style: INPUT_STYLE, disabled: disabled, value: draft.repo, onChange: (e) => edit('repo', e.target.value) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-url", children: t('url') }), _jsx("input", { id: "launcher-url", style: INPUT_STYLE, disabled: disabled, value: draft.url, onChange: (e) => edit('url', e.target.value) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-port", children: t('port') }), _jsx("input", { id: "launcher-port", style: INPUT_STYLE, disabled: disabled, value: draft.port, onChange: (e) => edit('port', e.target.value) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-browser", children: t('browser') }), _jsx("select", { id: "launcher-browser", style: INPUT_STYLE, disabled: disabled, value: draft.browser, onChange: (e) => edit('browser', e.target.value), children: BROWSERS.map(([value, label]) => _jsx("option", { value: value, children: label }, value)) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-window", children: t('window') }), _jsx("select", { id: "launcher-window", style: INPUT_STYLE, disabled: disabled, value: draft.window, onChange: (e) => edit('window', e.target.value), children: WINDOWS.map(([value, label]) => _jsx("option", { value: value, children: label }, value)) })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-confirm-on-close", children: t('confirmOnClose') }), _jsx("label", { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }, children: [_jsx("input", { id: "launcher-confirm-on-close", type: "checkbox", disabled: disabled, checked: draft.confirmOnClose, onChange: (e) => edit('confirmOnClose', e.target.checked) }), t('confirmOnCloseHint')] })] }), _jsxs("div", { style: FIELD_STYLE, children: [_jsx("label", { style: LABEL_STYLE, htmlFor: "launcher-root", children: t('launcherRoot') }), _jsx("input", { id: "launcher-root", style: INPUT_STYLE, disabled: disabled, value: draft.launcherRoot, onChange: (e) => edit('launcherRoot', e.target.value) })] }), _jsxs("div", { style: { display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }, children: [_jsx("button", { disabled: disabled, onClick: () => { void props.save(draft); setTouched(false); }, children: t('save') }), _jsx("button", { disabled: disabled, onClick: () => { setTouched(false); props.resetAll(); }, children: t('reset') }), _jsx("button", { disabled: disabled || creating, onClick: () => void createShortcut(), children: creating ? '…' : t('createShortcut') })] }), shortcutResult !== null
                ? _jsx("div", { style: { fontSize: 13, marginTop: 6, color: shortcutResult.ok ? 'var(--dsw-alias-state-success-primary, #2e7d32)' : 'var(--dsw-alias-state-error-primary, #c62828)' }, children: shortcutResult.text })
                : null] }));
}
//# sourceMappingURL=LauncherSection.js.map