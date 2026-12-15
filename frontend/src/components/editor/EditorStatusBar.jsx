/** Small footer under the editor: cursor position and line count. */
export default function EditorStatusBar({ language, position, lineCount }) {
  return (
    <div className="flex items-center gap-4 border-t border-line bg-surface-2/60 px-4 py-1.5 font-mono text-[11px] text-slate-500" data-testid="editor-status">
      <span>
        Ln {position.lineNumber}, Col {position.column}
      </span>
      <span>{lineCount} lines</span>
      <span className="ml-auto">{language.label}</span>
      <span className="hidden sm:inline">Only you see your edits for now</span>
    </div>
  );
}
