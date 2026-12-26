/**
 * Update all — a Plugins-page tab that checks every installed plugin and
 * updates every compatible release from the plugin registry in one click.
 *
 * It deliberately uses DSH's own pluginManager Remote instead of talking to a
 * registry directly: compatibility, bundle selection and rollback stay owned
 * by the Host, exactly as they are on the built-in update path.
 */
window.__ModuleLoader__.load({
  id: 'dsh_update_all_plugins',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useRef, useState } = React;

    const NS = 'updateAll';
    const TAB_ID = 'update-all';
    const STYLE_ID = 'update-all-uap-style';

    const DICT = {
      zh: {
        tab: '一键更新',
        eyebrow: 'UPDATE CENTER',
        title: '让插件保持最新',
        subtitle: '自动检查所有可升级的插件，一次点击，把兼容的新版全部装好。',
        updatesUnit: '个插件可更新',
        availableShort: '可更新',
        upToDateShort: '已是最新',
        attentionShort: '需留意',
        gitShort: 'Git 来源',
        updateAll: '一键更新',
        rescan: '重新检查',
        checking: '正在检查更新…',
        checkingShort: '正在检查…',
        updating: '正在更新',
        updatingBadge: '更新中…',
        installed: '已装',
        was: '原',
        disabled: '已停用',
        pendingTitle: '可以更新',
        attentionTitle: '需要留意',
        latestTitle: '已是最新',
        updated: '已更新',
        restartShort: '已更新 · 重启生效',
        failed: '失败',
        lastRun: '上次批量更新',
        succeeded: '成功',
        failedCount: '失败',
        lastChecked: '上次检查',
        footer: '只会更新 DSH 确认兼容的稳定版，不会自动同意安装脚本。',
        emptyTitle: '所有插件都是最新版',
        emptyBody: '已检查所有可自动更新的插件，没有发现需要安装的新版。',
        emptyNoneTitle: '没有可自动检查的插件',
        emptyNoneBody: '通过插件市场安装的插件会出现在这里。',
        errorTitle: '检查更新失败',
        retry: '再试一次',
        gitTitle: 'Git 来源插件',
        gitNote: '不参与一键检查，请到「已安装」列表里单独查看更新。',
        pendingBuilds: '安装脚本待批准：',
        statusBlocked: '新版未适配',
        statusRefused: '版本源拒绝查询',
        statusError: '检查失败',
        statusUpdate: '可更新',
        statusCurrent: '已是最新',
        noteNoBundle: '新版没有可用的插件包',
        notePrereleaseOnly: '目前只有预发布版，未自动安装',
        noteIncompatible: '新版需要更高版本的 DSH',
        noteDeprecated: '新版已被标记为弃用',
        noteNoCompatible: '暂时没有适配当前 DSH 的新版',
      },
      en: {
        tab: 'Update all',
        eyebrow: 'UPDATE CENTER',
        title: 'Keep every plugin up to date',
        subtitle: 'Check all installed plugins and install every compatible new version with one click.',
        updatesUnit: 'updates ready',
        availableShort: 'Updatable',
        upToDateShort: 'Up to date',
        attentionShort: 'Needs a look',
        gitShort: 'Git sources',
        updateAll: 'Update all',
        rescan: 'Check again',
        checking: 'Checking for updates…',
        checkingShort: 'Checking…',
        updating: 'Updating',
        updatingBadge: 'Updating…',
        installed: 'Installed',
        was: 'was',
        disabled: 'Disabled',
        pendingTitle: 'Available updates',
        attentionTitle: 'Needs a look',
        latestTitle: 'Up to date',
        updated: 'Updated',
        restartShort: 'Updated · restart to apply',
        failed: 'Failed',
        lastRun: 'Last batch',
        succeeded: 'succeeded',
        failedCount: 'failed',
        lastChecked: 'Last checked',
        footer: 'Only stable versions that DSH confirms are compatible. Install scripts are never approved automatically.',
        emptyTitle: 'Everything is up to date',
        emptyBody: 'All plugins that can be updated automatically already have the latest compatible version.',
        emptyNoneTitle: 'No plugins to check automatically',
        emptyNoneBody: 'Plugins installed from the plugin registry will show up here.',
        errorTitle: 'Could not check for updates',
        retry: 'Try again',
        gitTitle: 'Git-sourced plugins',
        gitNote: 'They are not checked here. Open Installed to update them individually.',
        pendingBuilds: 'Build scripts need approval: ',
        statusBlocked: 'Not compatible yet',
        statusRefused: 'Registry refused the lookup',
        statusError: 'Check failed',
        statusUpdate: 'Update available',
        statusCurrent: 'Up to date',
        noteNoBundle: 'The new version has no usable plugin bundle',
        notePrereleaseOnly: 'Only prereleases are available; not installed automatically',
        noteIncompatible: 'The new version requires a newer DSH',
        noteDeprecated: 'The new version is marked as deprecated',
        noteNoCompatible: 'No newer version is compatible with this DSH yet',
      },
    };

    const NOTE_KEYS = {
      noBundle: 'noteNoBundle',
      prereleaseOnly: 'notePrereleaseOnly',
      incompatible: 'noteIncompatible',
      deprecated: 'noteDeprecated',
      noCompatible: 'noteNoCompatible',
    };

    const STYLE = `
.uap-root {
  --uap-business: var(--dsw-alias-state-business-primary, #4f6bff);
  --uap-ok: var(--dsw-alias-state-success-primary, #1f9d6b);
  --uap-error: var(--dsw-alias-state-error-primary, #d14343);
  --uap-warn: var(--dsw-alias-state-warning-primary, #b7791f);
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 4px 2px 28px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
}
.uap-root *, .uap-root *::before, .uap-root *::after { box-sizing: border-box; }
.uap-hero {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 22px 24px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-panel, 16px);
  background:
    radial-gradient(120% 170% at 100% 0%, color-mix(in srgb, var(--uap-business) 20%, transparent) 0%, transparent 56%),
    linear-gradient(135deg, var(--dsw-alias-bg-layer-2), var(--dsw-alias-bg-layer-1));
  box-shadow: 0 1px 2px rgba(15, 23, 42, .04);
}
.uap-hero::after {
  content: '';
  position: absolute;
  width: 190px;
  height: 190px;
  right: -88px;
  bottom: -118px;
  border-radius: 50%;
  border: 26px solid color-mix(in srgb, var(--uap-business) 9%, transparent);
  pointer-events: none;
}
.uap-hero-copy { position: relative; z-index: 1; min-width: 0; flex: 1 1 360px; }
.uap-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  color: var(--uap-business);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 16px;
  letter-spacing: .105em;
}
.uap-title {
  margin: 0 0 6px;
  font-size: 25px;
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -.025em;
  color: var(--dsw-alias-label-primary);
}
.uap-subtitle {
  margin: 0;
  max-width: 520px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.uap-hero-side {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  flex: 0 1 auto;
}
.uap-metric {
  display: flex;
  align-items: baseline;
  gap: 7px;
  white-space: nowrap;
}
.uap-metric-num {
  font-size: 42px;
  font-weight: 680;
  line-height: .95;
  letter-spacing: -.045em;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.uap-metric-label {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
.uap-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.uap-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 35px;
  padding: 0 14px;
  border: .5px solid transparent;
  border-radius: 10px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: transform .15s ease, background-color .15s ease, opacity .15s ease, box-shadow .15s ease;
}
.uap-btn:focus-visible { outline: 2px solid var(--uap-business); outline-offset: 2px; }
.uap-btn:disabled { opacity: .46; cursor: default; transform: none; box-shadow: none; }
.uap-btn-primary {
  color: var(--dsw-alias-bg-base);
  background: var(--uap-business);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--uap-business) 30%, transparent);
}
.uap-btn-primary:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.04); }
.uap-btn-ghost {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l1);
}
.uap-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.uap-btn-count {
  display: inline-grid;
  place-items: center;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 20%, transparent);
  font-size: 11px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.uap-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 0 2px; }
.uap-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 25px;
  padding: 0 9px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 1;
  white-space: nowrap;
}
.uap-chip strong { color: var(--dsw-alias-label-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
.uap-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-dimmed); }
.uap-chip-dot.is-business { background: var(--uap-business); }
.uap-chip-dot.is-ok { background: var(--uap-ok); }
.uap-chip-dot.is-warn { background: var(--uap-warn); }
.uap-chip-dot.is-muted { background: var(--dsw-alias-label-dimmed); }
.uap-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 14px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.uap-progress-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 0; }
.uap-progress-label { display: inline-flex; align-items: center; gap: 7px; flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 550; }
.uap-progress-current { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace); font-size: 11.5px; }
.uap-bar { position: relative; height: 4px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent); }
.uap-bar-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--uap-business), color-mix(in srgb, var(--uap-business) 55%, #22d3ee)); transition: width .28s ease; }
.uap-bar.is-indeterminate .uap-bar-fill { width: 36%; animation: uap-slide 1.25s ease-in-out infinite; }
.uap-alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 13px;
  border: .5px solid color-mix(in srgb, var(--uap-error) 32%, transparent);
  border-radius: 11px;
  background: color-mix(in srgb, var(--uap-error) 8%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
}
.uap-alert-icon { flex: none; display: inline-flex; margin-top: 1px; color: var(--uap-error); }
.uap-alert-body { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.uap-alert-title { font-weight: 600; }
.uap-alert-text { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.uap-alert-action { align-self: flex-start; margin-top: 2px; padding: 0; border: 0; background: none; color: var(--uap-business); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.uap-alert-action:disabled { opacity: .45; cursor: default; }
.uap-last-run {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 9px 13px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 11px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.uap-last-run-icon { display: inline-flex; color: var(--uap-ok); }
.uap-last-run.has-fail .uap-last-run-icon { color: var(--uap-warn); }
.uap-last-run-ok { color: var(--uap-ok); font-weight: 600; }
.uap-last-run-fail { color: var(--uap-error); font-weight: 600; }
.uap-section { display: flex; flex-direction: column; gap: 8px; }
.uap-section-head {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: .01em;
}
.uap-section-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-dimmed); }
.uap-section-dot.is-business { background: var(--uap-business); }
.uap-section-dot.is-warn { background: var(--uap-warn); }
.uap-section-dot.is-ok { background: var(--uap-ok); }
.uap-section-count { color: var(--dsw-alias-label-tertiary); font-weight: 500; font-variant-numeric: tabular-nums; }
.uap-list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.uap-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  min-width: 0;
  padding: 12px 14px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  transition: background-color .15s ease;
}
.uap-row:hover { background: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 72%, var(--dsw-alias-bg-layer-1)); }
.uap-row-main { display: flex; flex: 1 1 260px; flex-direction: column; gap: 5px; min-width: 0; }
.uap-row-title { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; min-width: 0; }
.uap-pkg {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 18px;
}
.uap-tag {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 18px;
  padding: 0 6px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 1;
  white-space: nowrap;
}
.uap-versions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 18px; }
.uap-ver {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 6px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.uap-ver.is-new {
  border-color: color-mix(in srgb, var(--uap-business) 32%, transparent);
  background: color-mix(in srgb, var(--uap-business) 9%, var(--dsw-alias-bg-layer-2));
  color: var(--uap-business);
  font-weight: 600;
}
.uap-arrow { color: var(--dsw-alias-label-dimmed); font-size: 11px; }
.uap-was { color: var(--dsw-alias-label-dimmed); font-size: 11px; }
.uap-row-note {
  flex: 0 0 100%;
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.uap-row-note.is-error { color: var(--uap-error); }
.uap-row-note.is-warn { color: var(--uap-warn); }
.uap-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 25px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
}
.uap-badge-update { color: var(--uap-business); background: color-mix(in srgb, var(--uap-business) 11%, transparent); }
.uap-badge-ok { color: var(--uap-ok); background: color-mix(in srgb, var(--uap-ok) 11%, transparent); }
.uap-badge-warn { color: var(--uap-warn); background: color-mix(in srgb, var(--uap-warn) 11%, transparent); }
.uap-badge-error { color: var(--uap-error); background: color-mix(in srgb, var(--uap-error) 10%, transparent); }
.uap-badge-muted { color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
.uap-details { border: .5px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.uap-details-summary {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 11px 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.5;
  cursor: pointer;
  user-select: none;
}
.uap-details-summary:focus-visible { outline: 2px solid var(--uap-business); outline-offset: -2px; border-radius: 10px; }
.uap-details-summary::-webkit-details-marker { display: none; }
.uap-details-caret { display: inline-flex; margin-left: auto; color: var(--dsw-alias-label-tertiary); transition: transform .15s ease; }
.uap-details[open] .uap-details-caret { transform: rotate(90deg); }
.uap-details-body { padding: 0 10px 10px; }
.uap-details-body .uap-row { background: var(--dsw-alias-bg-layer-2); }
.uap-empty {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 17px 18px;
  border: .5px dashed var(--dsw-alias-border-l1);
  border-radius: 13px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 82%, transparent);
}
.uap-empty-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: var(--uap-ok);
  background: color-mix(in srgb, var(--uap-ok) 12%, transparent);
}
.uap-empty.is-neutral .uap-empty-icon { color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
.uap-empty-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 1.5; }
.uap-empty-text { margin-top: 2px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.55; }
.uap-git {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 13px 14px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.uap-git-head { display: flex; align-items: center; gap: 7px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; }
.uap-git-note { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.55; }
.uap-git-list { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 1px; }
.uap-git-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-family: var(--dsw-font-markdown-code-font-family, ui-monospace, monospace);
  font-size: 10.5px;
  overflow-wrap: anywhere;
}
.uap-loading { display: flex; flex-direction: column; gap: 8px; }
.uap-loading-card {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 58px;
  padding: 0 14px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
.uap-loading-sk { display: flex; flex-direction: column; gap: 7px; flex: 1; }
.uap-loading-sk span { display: block; height: 8px; border-radius: 5px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.uap-loading-sk span:first-child { width: 34%; }
.uap-loading-sk span:last-child { width: 22%; }
.uap-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 14px; padding: 2px 2px 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.6; }
.uap-footer-note { display: inline-flex; align-items: flex-start; gap: 5px; max-width: 680px; }
.uap-footer-note svg { flex: none; margin-top: 2px; }
.uap-footer-time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.uap-icon { display: inline-block; flex: none; vertical-align: middle; }
.uap-spin { animation: uap-rotate .9s linear infinite; }
@keyframes uap-rotate { to { transform: rotate(360deg); } }
@keyframes uap-slide { 0% { margin-left: -38%; } 100% { margin-left: 102%; } }
@media (max-width: 720px) {
  .uap-hero { align-items: flex-start; flex-direction: column; gap: 16px; padding: 18px 17px; }
  .uap-hero-side { align-items: flex-start; width: 100%; }
  .uap-metric-num { font-size: 34px; }
  .uap-actions { justify-content: flex-start; width: 100%; }
  .uap-title { font-size: 22px; }
  .uap-row { padding: 11px 12px; gap: 8px 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .uap-btn, .uap-row, .uap-bar-fill, .uap-details-caret { transition: none; }
  .uap-spin { animation: none; }
  .uap-bar.is-indeterminate .uap-bar-fill { width: 100%; animation: none; opacity: .5; }
}
`;

    function ensureStyle() {
      if (typeof document === 'undefined') return;
      const existing = document.getElementById(STYLE_ID);
      if (existing) {
        existing.textContent = STYLE;
        return;
      }
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = STYLE;
      document.head.appendChild(style);
    }

    function pickLanguageTag(value) {
      if (typeof value === 'string') return value;
      if (Array.isArray(value)) {
        for (const item of value) {
          const tag = pickLanguageTag(item);
          if (tag) return tag;
        }
        return '';
      }
      if (value && typeof value === 'object') {
        for (const key of ['locale', 'id', 'current', 'language', 'tag']) {
          const tag = pickLanguageTag(value[key]);
          if (tag) return tag;
        }
      }
      return '';
    }

    function fallbackTranslate(tag) {
      const language = String(tag || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
      const dictionary = DICT[language] || DICT.en;
      return (key) => (dictionary[key] !== undefined ? dictionary[key] : DICT.en[key] !== undefined ? DICT.en[key] : key);
    }

    function createTranslate(ctx) {
      let locale = null;
      try {
        locale = ctx && typeof ctx.get === 'function' ? ctx.get('locale') : null;
      } catch (error) {
        locale = null;
      }

      if (locale && typeof locale.register === 'function' && typeof locale.bind === 'function') {
        try {
          const dispose = locale.register(NS, { zh: DICT.zh, en: DICT.en });
          if (typeof dispose === 'function' && ctx && typeof ctx.effect === 'function') {
            ctx.effect(() => dispose, 'update-all locale dictionary');
          }
          const bound = locale.bind(NS);
          if (typeof bound === 'function') {
            return (key) => {
              try {
                const value = bound(key);
                if (typeof value === 'string' && value !== key) return value;
              } catch (error) {
                /* fall through to the built-in dictionary */
              }
              return fallbackTranslate(readTag(locale))(key);
            };
          }
        } catch (error) {
          /* the built-in fallback still localizes the page */
        }
      }

      let tag = '';
      if (locale && typeof locale.getSnapshot === 'function') {
        try {
          tag = pickLanguageTag(locale.getSnapshot());
        } catch (error) {
          tag = '';
        }
      }
      if (!tag && locale && typeof locale.getLocale === 'function') {
        try {
          tag = pickLanguageTag(locale.getLocale());
        } catch (error) {
          tag = '';
        }
      }
      if (!tag && typeof navigator !== 'undefined') tag = navigator.language || '';
      return fallbackTranslate(tag);
    }

    function readTag(locale) {
      let tag = '';
      try {
        if (locale && typeof locale.getSnapshot === 'function') tag = pickLanguageTag(locale.getSnapshot());
      } catch (error) {
        tag = '';
      }
      if (!tag) {
        try {
          if (locale && typeof locale.getLocale === 'function') tag = pickLanguageTag(locale.getLocale());
        } catch (error) {
          tag = '';
        }
      }
      if (!tag && typeof navigator !== 'undefined') tag = navigator.language || '';
      return tag;
    }

    function resolvePluginManager(ctx) {
      if (!ctx) return null;
      try {
        if (ctx.remote && ctx.remote.pluginManager) return ctx.remote.pluginManager;
      } catch (error) {
        /* try the service lookup below */
      }
      if (typeof ctx.get === 'function') {
        for (const key of ['remote.pluginManager', 'pluginManager']) {
          try {
            const candidate = ctx.get(key);
            if (candidate && typeof candidate.listBundles === 'function') return candidate;
          } catch (error) {
            /* try the next key */
          }
        }
      }
      return null;
    }

    function errorText(value, fallback) {
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (value && typeof value === 'object') {
        for (const key of ['message', 'diagnostic', 'reason', 'detail', 'code']) {
          if (typeof value[key] === 'string' && value[key].trim()) return value[key].trim();
        }
      }
      return fallback || 'Unknown error';
    }

    function unwrap(answer) {
      if (answer && answer.ok === true) return answer.value;
      if (answer && answer.ok === false) throw new Error(errorText(answer.error, 'The plugin manager refused the request.'));
      return answer;
    }

    async function invoke(pm, method, ...args) {
      if (!pm || typeof pm[method] !== 'function') throw new Error('The plugin manager is not available.');
      return unwrap(await pm[method](...args));
    }

    function newRequestId() {
      const source = typeof crypto !== 'undefined' ? crypto : null;
      if (source && typeof source.randomUUID === 'function') {
        try {
          return source.randomUUID();
        } catch (error) {
          /* fall through to a harmless local id */
        }
      }
      return 'update-all-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    function createStore(initial) {
      let state = initial;
      const listeners = new Set();
      return {
        get() {
          return state;
        },
        set(patch) {
          state = Object.assign({}, state, patch);
          for (const listener of Array.from(listeners)) listener(state);
        },
        subscribe(listener) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      };
    }

    const INITIAL_STATE = {
      phase: 'idle',
      checking: false,
      items: [],
      manualGit: [],
      results: {},
      checkProgress: { done: 0, total: 0 },
      runProgress: { done: 0, total: 0, current: '' },
      checkedAt: 0,
      lastRun: null,
      error: null,
    };
    const store = createStore(INITIAL_STATE);
    let scanSequence = 0;

    function noCandidateReason(versions) {
      const bundled = versions.filter((version) => version && version.bundle === true);
      if (bundled.length === 0) return 'noBundle';
      if (bundled.some((version) => version.prerelease === true && version.incompatible === undefined)) return 'prereleaseOnly';
      if (bundled.some((version) => version.deprecated !== undefined)) return 'deprecated';
      if (bundled.some((version) => version.incompatible !== undefined)) return 'incompatible';
      return 'noCompatible';
    }

    async function scan(ctx, options) {
      const settings = options || {};
      const before = store.get();
      if (before.phase === 'updating' || before.checking) return;

      const pm = resolvePluginManager(ctx);
      if (!pm) {
        store.set({ checking: false, error: 'The plugin manager is not available.', phase: before.items.length ? 'ready' : 'error' });
        return;
      }

      const sequence = ++scanSequence;
      const reset = settings.keepResults ? {} : { results: {}, lastRun: null };
      store.set(Object.assign({
        checking: true,
        error: null,
        checkProgress: { done: 0, total: 0 },
      }, reset));

      try {
        const bundles = await invoke(pm, 'listBundles', {});
        if (sequence !== scanSequence) return;
        const list = Array.isArray(bundles) ? bundles : [];
        const candidates = list.filter((bundle) => bundle && bundle.installed !== false && bundle.update === 'registry');
        const git = list.filter((bundle) => bundle && bundle.installed !== false && bundle.update === 'git');
        const manualGit = git.map((bundle) => ({ name: bundle.name, version: bundle.version || '', enabled: bundle.enabled !== false }));
        const total = candidates.length;
        store.set({ manualGit, checkProgress: { done: 0, total } });

        const items = [];
        for (let index = 0; index < total; index += 1) {
          if (sequence !== scanSequence) return;
          const bundle = candidates[index];
          const item = {
            name: bundle.name,
            installed: bundle.version || '?',
            enabled: bundle.enabled !== false,
            status: 'error',
            note: '',
            noteKey: '',
          };
          try {
            const available = await invoke(pm, 'listVersions', bundle.name, {});
            if (sequence !== scanSequence) return;
            if (available && available.status === 'listed') {
              const versions = Array.isArray(available.versions) ? available.versions : [];
              const candidate = versions.find((version) => version
                && version.bundle === true
                && version.incompatible === undefined
                && version.deprecated === undefined
                && version.prerelease !== true);
              if (candidate) {
                item.status = 'pending';
                item.to = candidate.version;
                item.registry = available.registry === undefined ? null : available.registry;
                item.publishedAt = candidate.publishedAt || null;
              } else if (versions.length > 0) {
                item.status = 'blocked';
                item.noteKey = noCandidateReason(versions);
              } else {
                item.status = 'current';
              }
            } else if (available && available.status === 'refused') {
              item.status = 'refused';
              item.note = errorText(available, 'The registry refused the lookup.');
            } else {
              item.status = 'error';
              item.note = 'Unexpected answer from the version source.';
            }
          } catch (error) {
            item.status = 'error';
            item.note = errorText(error, 'Could not read available versions.');
          }
          items.push(item);
          if (sequence === scanSequence) store.set({ checkProgress: { done: index + 1, total } });
        }

        if (sequence !== scanSequence) return;
        const order = { pending: 0, blocked: 1, refused: 2, error: 3, current: 4 };
        items.sort((left, right) => (order[left.status] - order[right.status]) || left.name.localeCompare(right.name));
        store.set({
          items,
          phase: 'ready',
          checking: false,
          checkedAt: Date.now(),
          checkProgress: { done: total, total },
        });
      } catch (error) {
        if (sequence !== scanSequence) return;
        const current = store.get();
        store.set({
          checking: false,
          error: errorText(error, 'Could not check for updates.'),
          phase: current.items.length > 0 ? 'ready' : 'error',
        });
      }
    }

    function changeFailure(change) {
      if (!change || typeof change !== 'object') return '';
      if (change.error) return errorText(change.error, '');
      if (change.packageResult && change.packageResult.error) return errorText(change.packageResult.error, '');
      return '';
    }

    async function runAll(ctx) {
      const before = store.get();
      if (before.phase === 'updating' || before.checking) return;
      const pm = resolvePluginManager(ctx);
      if (!pm) {
        store.set({ error: 'The plugin manager is not available.' });
        return;
      }
      const targets = before.items.filter((item) => item.status === 'pending' && typeof item.to === 'string');
      if (targets.length === 0) return;

      scanSequence += 1;
      const results = {};
      store.set({
        phase: 'updating',
        checking: false,
        error: null,
        results,
        lastRun: null,
        runProgress: { done: 0, total: targets.length, current: targets[0].name },
      });

      let ok = 0;
      let failed = 0;
      for (let index = 0; index < targets.length; index += 1) {
        const item = targets[index];
        results[item.name] = { state: 'running', from: item.installed, to: item.to };
        store.set({ results: Object.assign({}, results), runProgress: { done: index, total: targets.length, current: item.name } });

        try {
          const answer = await pm.updateBundle(item.name, item.to, {
            registry: item.registry === undefined ? null : item.registry,
            requestId: newRequestId(),
          });
          const outcome = unwrap(answer);
          const change = outcome && outcome.result && typeof outcome.result === 'object' ? outcome.result : {};
          if (change.application === 'failed' || change.application === 'cancelled') {
            failed += 1;
            const pendingBuilds = Array.isArray(change.pendingBuilds) ? change.pendingBuilds.filter((name) => typeof name === 'string') : [];
            results[item.name] = {
              state: 'failed',
              from: item.installed,
              to: item.to,
              application: change.application,
              message: changeFailure(change) || (change.application === 'cancelled' ? 'The update was cancelled.' : 'The update failed.'),
              pendingBuilds,
            };
          } else {
            ok += 1;
            results[item.name] = {
              state: 'success',
              from: item.installed,
              to: (outcome && typeof outcome.version === 'string' && outcome.version) || item.to,
              application: change.application || 'applied',
            };
          }
        } catch (error) {
          failed += 1;
          results[item.name] = {
            state: 'failed',
            from: item.installed,
            to: item.to,
            message: errorText(error, 'The update failed.'),
          };
        }

        store.set({
          results: Object.assign({}, results),
          runProgress: { done: index + 1, total: targets.length, current: '' },
        });
      }

      store.set({
        phase: 'ready',
        results: Object.assign({}, results),
        lastRun: { at: Date.now(), total: targets.length, ok, failed },
        runProgress: { done: targets.length, total: targets.length, current: '' },
      });
      await scan(ctx, { keepResults: true });
    }

    function RefreshIcon(props) {
      const settings = props || {};
      const size = settings.size || 16;
      return h('svg', {
        className: 'uap-icon' + (settings.className ? ' ' + settings.className : ''),
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5' }),
        h('path', { d: 'M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5' }),
      );
    }

    function ArrowUpIcon(props) {
      const settings = props || {};
      const size = settings.size || 16;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'M12 19V5' }),
        h('path', { d: 'M6 11l6-6 6 6' }),
      );
    }

    function CheckIcon(props) {
      const settings = props || {};
      const size = settings.size || 15;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'M20 6 9 17l-5-5' }),
      );
    }

    function AlertIcon(props) {
      const settings = props || {};
      const size = settings.size || 16;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'M12 9v4M12 17h.01' }),
        h('path', { d: 'M10.3 3.9 2.7 17.4a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' }),
      );
    }

    function SparkIcon(props) {
      const settings = props || {};
      const size = settings.size || 14;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'm12 3-1.9 5.8L4 10.7l6.1 1.9L12 18.4l1.9-5.8 6.1-1.9-6.1-1.9L12 3Z' }),
        h('path', { d: 'm19 16-.8 2.2L16 19l2.2.8L19 22l.8-2.2L22 19l-2.2-.8L19 16Z' }),
      );
    }

    function GitIcon(props) {
      const settings = props || {};
      const size = settings.size || 14;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('circle', { cx: 6, cy: 5, r: 2 }),
        h('circle', { cx: 6, cy: 19, r: 2 }),
        h('circle', { cx: 18, cy: 7, r: 2 }),
        h('path', { d: 'M6 7v10M18 9v1a3 3 0 0 1-3 3h-3a3 3 0 0 0-3 3v1' }),
      );
    }

    function LockIcon(props) {
      const settings = props || {};
      const size = settings.size || 12;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', { x: 4, y: 10, width: 16, height: 10, rx: 2 }),
        h('path', { d: 'M8 10V7a4 4 0 0 1 8 0v3' }),
      );
    }

    function InfoIcon(props) {
      const settings = props || {};
      const size = settings.size || 15;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M12 11v5M12 8h.01' }),
      );
    }

    function CaretIcon(props) {
      const settings = props || {};
      const size = settings.size || 13;
      return h('svg', {
        className: 'uap-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { d: 'm9 6 6 6-6 6' }),
      );
    }

    function Badge(tone, label, icon) {
      return h('span', { className: 'uap-badge uap-badge-' + tone },
        icon ? icon() : null,
        h('span', null, label),
      );
    }

    function noteText(item, t) {
      if (item.note) return item.note;
      if (item.noteKey) return t(NOTE_KEYS[item.noteKey] || 'noteNoCompatible');
      return '';
    }

    function rowBadge(item, result, t) {
      if (result) {
        if (result.state === 'running') return Badge('update', t('updatingBadge'), () => h(RefreshIcon, { size: 12, className: 'uap-spin' }));
        if (result.state === 'failed') return Badge('error', t('failed'), () => h(AlertIcon, { size: 12 }));
        if (result.state === 'success') {
          const restart = result.application === 'restart-required';
          return Badge(restart ? 'warn' : 'ok', restart ? t('restartShort') : t('updated'), () => h(CheckIcon, { size: 12 }));
        }
      }
      if (item.status === 'pending') return Badge('update', t('statusUpdate'), () => h(ArrowUpIcon, { size: 12 }));
      if (item.status === 'current') return Badge('muted', t('statusCurrent'), null);
      if (item.status === 'blocked') return Badge('warn', t('statusBlocked'), null);
      if (item.status === 'refused') return Badge('error', t('statusRefused'), null);
      return Badge('error', t('statusError'), null);
    }

    function PackageRow(props) {
      const { item, result, t } = props;
      const isSuccess = result && result.state === 'success';
      // After a successful update, show the version that is now installed.
      // The result's `from` is history; leading with it made the row still look
      // like it was on the old version after the update had finished.
      const current = isSuccess ? (result.to || result.from || item.installed) : item.installed;
      const pendingTo = !isSuccess && item.status === 'pending' ? item.to : null;
      const previous = isSuccess && result.from && result.from !== current ? result.from : null;
      let note = '';
      let noteClass = '';
      if (result && result.state === 'failed') {
        const parts = [];
        if (result.pendingBuilds && result.pendingBuilds.length > 0) {
          parts.push(t('pendingBuilds') + result.pendingBuilds.join(', '));
        }
        if (result.message) parts.push(result.message);
        note = parts.join(' · ');
        noteClass = ' is-error';
      } else if (!result && (item.status === 'blocked' || item.status === 'refused' || item.status === 'error')) {
        note = noteText(item, t);
        noteClass = item.status === 'blocked' ? ' is-warn' : ' is-error';
      }

      return h('li', { className: 'uap-row' },
        h('div', { className: 'uap-row-main' },
          h('div', { className: 'uap-row-title' },
            h('span', { className: 'uap-pkg' }, item.name),
            item.enabled === false ? h('span', { className: 'uap-tag' }, t('disabled')) : null,
          ),
          h('div', { className: 'uap-versions' },
            h('span', null, t('installed')),
            h('code', { className: 'uap-ver' + (isSuccess || pendingTo ? ' is-new' : '') }, 'v' + current),
            pendingTo ? h('span', { className: 'uap-arrow', 'aria-hidden': 'true' }, '→') : null,
            pendingTo ? h('code', { className: 'uap-ver is-new' }, 'v' + pendingTo) : null,
            previous ? h('span', { className: 'uap-was' }, t('was') + ' v' + previous) : null,
          ),
        ),
        rowBadge(item, result, t),
        note ? h('p', { className: 'uap-row-note' + noteClass }, note) : null,
      );
    }

    function renderRows(items, results, t) {
      return h('ul', { className: 'uap-list' },
        items.map((item) => h(PackageRow, {
          key: item.name,
          item,
          result: results[item.name],
          t,
        })),
      );
    }

    function renderHero(state, pendingCount, t, ctx) {
      const running = state.phase === 'updating';
      const busy = state.checking || running;
      const initial = state.items.length === 0 && (state.phase === 'idle' || state.phase === 'error');
      const displayCount = initial ? '—' : String(pendingCount);
      const run = state.runProgress;

      let primaryLabel = t('updateAll');
      if (running) primaryLabel = t('updating') + ' ' + run.done + '/' + run.total;

      return h('section', { className: 'uap-hero', 'aria-labelledby': 'uap-title' },
        h('div', { className: 'uap-hero-copy' },
          h('div', { className: 'uap-eyebrow' }, h(SparkIcon, { size: 13 }), h('span', null, t('eyebrow'))),
          h('h2', { className: 'uap-title', id: 'uap-title' }, t('title')),
          h('p', { className: 'uap-subtitle' }, t('subtitle')),
        ),
        h('div', { className: 'uap-hero-side' },
          h('div', { className: 'uap-metric' },
            h('span', { className: 'uap-metric-num' }, displayCount),
            h('span', { className: 'uap-metric-label' }, t('updatesUnit')),
          ),
          h('div', { className: 'uap-actions' },
            h('button', {
              type: 'button',
              className: 'uap-btn uap-btn-primary',
              disabled: busy || pendingCount === 0,
              'aria-label': pendingCount > 0 ? t('updateAll') + ': ' + pendingCount : t('updateAll'),
              onClick: () => { void runAll(ctx); },
            },
              running ? h(RefreshIcon, { size: 15, className: 'uap-spin' }) : h(ArrowUpIcon, { size: 15 }),
              h('span', null, primaryLabel),
              !running && pendingCount > 0 ? h('span', { className: 'uap-btn-count' }, String(pendingCount)) : null,
            ),
            h('button', {
              type: 'button',
              className: 'uap-btn uap-btn-ghost',
              disabled: busy,
              onClick: () => { void scan(ctx, {}); },
            },
              h(RefreshIcon, { size: 14, className: state.checking ? 'uap-spin' : '' }),
              h('span', null, state.checking ? t('checkingShort') : t('rescan')),
            ),
          ),
        ),
      );
    }

    function renderProgress(state, t) {
      const checking = state.checking;
      const running = state.phase === 'updating';
      if (!checking && !running) return null;
      const progress = checking ? state.checkProgress : state.runProgress;
      const total = progress && typeof progress.total === 'number' ? progress.total : 0;
      const done = progress && typeof progress.done === 'number' ? progress.done : 0;
      const indeterminate = checking && total === 0;
      const percent = total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
      const label = checking ? t('checking') : t('updating');
      const current = running && progress && progress.current ? progress.current : '';

      return h('div', { className: 'uap-progress', role: 'status', 'aria-live': 'polite', 'aria-busy': 'true' },
        h('div', { className: 'uap-progress-row' },
          h('span', { className: 'uap-progress-label' },
            h(RefreshIcon, { size: 13, className: 'uap-spin' }),
            h('span', null, total > 0 ? label + ' ' + done + '/' + total : label),
          ),
          current ? h('span', { className: 'uap-progress-current', title: current }, current) : null,
        ),
        h('div', { className: 'uap-bar' + (indeterminate ? ' is-indeterminate' : '') },
          h('div', { className: 'uap-bar-fill', style: { width: indeterminate ? undefined : percent + '%' } }),
        ),
      );
    }

    function renderSummary(state, pendingCount, currentCount, attentionCount, t) {
      if (state.items.length === 0 && state.manualGit.length === 0) return null;
      return h('div', { className: 'uap-summary' },
        h('span', { className: 'uap-chip' }, h('span', { className: 'uap-chip-dot is-business' }), h('strong', null, String(pendingCount)), h('span', null, t('availableShort'))),
        h('span', { className: 'uap-chip' }, h('span', { className: 'uap-chip-dot is-ok' }), h('strong', null, String(currentCount)), h('span', null, t('upToDateShort'))),
        attentionCount > 0
          ? h('span', { className: 'uap-chip' }, h('span', { className: 'uap-chip-dot is-warn' }), h('strong', null, String(attentionCount)), h('span', null, t('attentionShort')))
          : null,
        state.manualGit.length > 0
          ? h('span', { className: 'uap-chip' }, h('span', { className: 'uap-chip-dot is-muted' }), h('strong', null, String(state.manualGit.length)), h('span', null, t('gitShort')))
          : null,
      );
    }

    function renderLastRun(state, t) {
      const run = state.lastRun;
      if (!run) return null;
      return h('div', { className: 'uap-last-run' + (run.failed > 0 ? ' has-fail' : '') },
        h('span', { className: 'uap-last-run-icon' }, run.failed > 0 ? h(AlertIcon, { size: 14 }) : h(CheckIcon, { size: 14 })),
        h('span', null, t('lastRun')),
        h('span', { className: 'uap-last-run-ok' }, t('succeeded') + ' ' + run.ok),
        run.failed > 0 ? h('span', { className: 'uap-last-run-fail' }, t('failedCount') + ' ' + run.failed) : null,
      );
    }

    function renderError(state, t, ctx) {
      if (!state.error) return null;
      return h('div', { className: 'uap-alert', role: 'alert' },
        h('span', { className: 'uap-alert-icon' }, h(AlertIcon, { size: 16 })),
        h('div', { className: 'uap-alert-body' },
          h('span', { className: 'uap-alert-title' }, t('errorTitle')),
          h('span', { className: 'uap-alert-text' }, state.error),
          state.phase !== 'updating'
            ? h('button', { type: 'button', className: 'uap-alert-action', disabled: state.checking, onClick: () => { void scan(ctx, {}); } }, t('retry'))
            : null,
        ),
      );
    }

    function renderLoading(t) {
      return h('div', { className: 'uap-loading', role: 'status', 'aria-live': 'polite' },
        h('div', { className: 'uap-loading-card' },
          h(RefreshIcon, { size: 15, className: 'uap-spin' }),
          h('span', null, t('checking')),
        ),
        h('div', { className: 'uap-loading-card', 'aria-hidden': 'true' },
          h('span', { className: 'uap-loading-sk' }, h('span'), h('span')),
        ),
        h('div', { className: 'uap-loading-card', 'aria-hidden': 'true' },
          h('span', { className: 'uap-loading-sk' }, h('span'), h('span')),
        ),
      );
    }

    function renderEmpty(neutral, title, text) {
      return h('div', { className: 'uap-empty' + (neutral ? ' is-neutral' : '') },
        h('div', { className: 'uap-empty-icon' },
          neutral ? h(InfoIcon, { size: 17 }) : h(CheckIcon, { size: 17 }),
        ),
        h('div', null,
          h('div', { className: 'uap-empty-title' }, title),
          h('div', { className: 'uap-empty-text' }, text),
        ),
      );
    }

    function renderGitNote(state, t) {
      if (state.manualGit.length === 0) return null;
      return h('div', { className: 'uap-git' },
        h('div', { className: 'uap-git-head' }, h(GitIcon, { size: 14 }), h('span', null, t('gitTitle'))),
        h('p', { className: 'uap-git-note' }, t('gitNote')),
        h('div', { className: 'uap-git-list' },
          state.manualGit.map((entry) => h('span', { key: entry.name, className: 'uap-git-item' },
            h('span', null, entry.name),
            entry.enabled === false ? h('span', { className: 'uap-tag' }, t('disabled')) : null,
          )),
        ),
      );
    }

    function renderFooter(state, t) {
      if (state.items.length === 0 && state.phase !== 'ready') return null;
      let time = '';
      if (state.checkedAt) {
        try {
          const date = new Date(state.checkedAt);
          time = t('lastChecked') + ': ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch (error) {
          time = '';
        }
      }
      return h('div', { className: 'uap-footer' },
        h('span', { className: 'uap-footer-note' }, h(LockIcon, { size: 12 }), h('span', null, t('footer'))),
        time ? h('span', { className: 'uap-footer-time' }, time) : null,
      );
    }

    function UpdateAllView(props) {
      const { state, t, ctx } = props;
      const { items, results } = state;
      const pending = items.filter((item) => item.status === 'pending');
      const attention = items.filter((item) => item.status === 'blocked' || item.status === 'refused' || item.status === 'error');
      const current = items.filter((item) => item.status === 'current').sort((left, right) => {
        const leftDone = results[left.name] && results[left.name].state === 'success' ? 1 : 0;
        const rightDone = results[right.name] && results[right.name].state === 'success' ? 1 : 0;
        return (rightDone - leftDone) || left.name.localeCompare(right.name);
      });
      const running = state.phase === 'updating';
      const initialLoading = (state.phase === 'idle' || (state.checking && items.length === 0)) && !state.error;
      const showEmpty = state.phase === 'ready' && !state.checking && !running
        && pending.length === 0 && attention.length === 0
        && !(state.lastRun && state.lastRun.failed > 0);
      const anySuccess = Object.values(results).some((result) => result && result.state === 'success');

      const blocks = [];
      if (initialLoading) {
        blocks.push(h('div', { key: 'loading' }, renderLoading(t)));
      } else if (items.length > 0) {
        if (pending.length > 0) {
          blocks.push(h('section', { key: 'pending', className: 'uap-section' },
            h('div', { className: 'uap-section-head' },
              h('span', { className: 'uap-section-dot is-business' }),
              h('span', null, t('pendingTitle')),
              h('span', { className: 'uap-section-count' }, String(pending.length)),
            ),
            renderRows(pending, results, t),
          ));
        }
        if (attention.length > 0) {
          blocks.push(h('section', { key: 'attention', className: 'uap-section' },
            h('div', { className: 'uap-section-head' },
              h('span', { className: 'uap-section-dot is-warn' }),
              h('span', null, t('attentionTitle')),
              h('span', { className: 'uap-section-count' }, String(attention.length)),
            ),
            renderRows(attention, results, t),
          ));
        }
        if (showEmpty) {
          blocks.push(h('div', { key: 'empty' }, renderEmpty(false, t('emptyTitle'), t('emptyBody'))));
        }
        if (current.length > 0) {
          const open = anySuccess || current.length <= 5;
          blocks.push(h('details', { key: 'current', className: 'uap-details', open: open || undefined },
            h('summary', { className: 'uap-details-summary' },
              h('span', { className: 'uap-section-dot is-ok' }),
              h('span', null, t('latestTitle')),
              h('span', { className: 'uap-section-count' }, String(current.length)),
              h('span', { className: 'uap-details-caret' }, h(CaretIcon, { size: 13 })),
            ),
            h('div', { className: 'uap-details-body' }, renderRows(current, results, t)),
          ));
        }
      } else if (state.phase === 'ready' && !state.error) {
        blocks.push(h('div', { key: 'nothing' }, renderEmpty(true, t('emptyNoneTitle'), t('emptyNoneBody'))));
      }

      const gitNote = renderGitNote(state, t);
      if (gitNote) blocks.push(h('div', { key: 'git' }, gitNote));
      const footer = renderFooter(state, t);
      if (footer) blocks.push(h('div', { key: 'footer' }, footer));

      return h('div', { className: 'uap-root', 'data-update-all': 'root' },
        renderHero(state, pending.length, t, ctx),
        renderSummary(state, pending.length, current.length, attention.length, t),
        renderProgress(state, t),
        renderLastRun(state, t),
        renderError(state, t, ctx),
        blocks,
      );
    }

    function createTab(ctx, translate) {
      return function UpdateAllTab(props) {
        const t = props && typeof props.t === 'function' ? props.t : translate;
        const [state, setState] = useState(store.get());
        const booted = useRef(false);

        useEffect(() => store.subscribe(setState), []);

        useEffect(() => {
          if (booted.current) return;
          booted.current = true;
          const current = store.get();
          if (current.phase === 'updating' || current.checking) return;
          const keepResults = Boolean(current.lastRun) || Object.keys(current.results || {}).length > 0;
          void scan(ctx, { keepResults });
        }, []);

        return h(UpdateAllView, { state, t, ctx });
      };
    }

    return {
      inject: ['slots', 'remote', 'remote.pluginManager', 'locale'],
      apply(ctx) {
        ensureStyle();
        const translate = createTranslate(ctx);
        const Tab = createTab(ctx, translate);

        ctx.slots.inject('plugins.tab', () => ctx.slots.register({
          name: 'plugins.tab',
          id: TAB_ID,
          order: 10,
          label: () => translate('tab'),
          locale: NS,
          inject: () => ({ t: translate }),
        }, Tab));
      },
    };
  },
});
