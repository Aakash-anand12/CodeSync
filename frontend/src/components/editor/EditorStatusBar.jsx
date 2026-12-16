/** Small footer under the editor: cursor position, line count and live-sync status. */
export default function EditorStatusBar({ language, position, lineCount, sync, editors }) {
  const syncText = {
    live: editors > 0 ? `Live · ${editors} other${editors === 1 ? '' : 's'} here` : 'Live',
    syncing: 'Syncing…',
    offline: 'Offline · edits sync when you reconnect',
  }[sync];
  const dot = { live: 'bg-emerald-400', syncing: 'bg-amber-400', offline: 'bg-rose-400' }[sync];

  return (
    <div className="flex items-center gap-4 border-t border-line bg-surface-2/60 px-4 py-1.5 font-mono text-[11px] text-slate-500" data-testid="editor-status">
      <span>
        Ln {position.lineNumber}, Col {position.column}
      </span>
      <span>{lineCount} lines</span>
      <span className="ml-auto">{language.label}</span>
      <span className="inline-flex items-center gap-1.5" data-testid="sync-status" data-state={sync}>
        <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
        <span className="hidden sm:inline">{syncText}</span>
      </span>
    </div>
  );
}
