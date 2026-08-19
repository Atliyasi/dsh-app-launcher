/** Browser card controller: staged draft over the launcher settings scope. */
import { createSnapshotStore, } from '@deepseek-ai/dsh-client-runtime/client';
/** Bridges the launcher settings scope onto the card. */
export class LauncherCardController {
    scope;
    store;
    constructor(scope) {
        this.scope = scope;
        this.store = createSnapshotStore(this.project());
        scope.subscribe(() => { this.store.set(this.project()); });
    }
    project() {
        const snap = this.scope.getSnapshot();
        const v = snap.value;
        const base = snap.base;
        return {
            shortcutName: v?.shortcutName ?? '',
            shortcutIcon: v?.shortcutIcon ?? '',
            repo: v?.repo ?? '',
            url: v?.url ?? '',
            port: String(v?.port ?? ''),
            browser: v?.browser ?? 'auto',
            window: v?.window ?? 'maximized',
            launcherRoot: v?.launcherRoot ?? '',
            confirmOnClose: v?.confirmOnClose ?? true,
            writable: snap.writable,
            status: snap.status,
            base: base === undefined ? undefined : {
                shortcutName: base.shortcutName,
                shortcutIcon: base.shortcutIcon,
                repo: base.repo,
                url: base.url,
                port: String(base.port),
                browser: base.browser,
                window: base.window,
                launcherRoot: base.launcherRoot,
                confirmOnClose: base.confirmOnClose,
            },
            user: snap.user,
        };
    }
    async save(draft) {
        const port = Number(draft.port);
        const writes = [
            ['shortcutName', draft.shortcutName],
            ['shortcutIcon', draft.shortcutIcon],
            ['repo', draft.repo],
            ['url', draft.url],
            ['port', Number.isFinite(port) ? port : 3080],
            ['browser', draft.browser],
            ['window', draft.window],
            ['launcherRoot', draft.launcherRoot],
            ['confirmOnClose', draft.confirmOnClose],
        ];
        await Promise.all(writes.map(([field, value]) => this.scope.set(field, value)));
    }
    resetAll() {
        for (const field of ['shortcutName', 'shortcutIcon', 'repo', 'url', 'port', 'browser', 'window', 'launcherRoot', 'confirmOnClose']) {
            void this.scope.unset(field);
        }
    }
    inject() {
        return {
            hooks: { launcherCard: this.store },
            save: (draft) => this.save(draft),
            resetAll: () => this.resetAll(),
        };
    }
}
//# sourceMappingURL=controller.js.map