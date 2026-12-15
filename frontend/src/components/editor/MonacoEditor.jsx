import { useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import '../../lib/monacoSetup.js';
import Spinner from '../ui/Spinner.jsx';

const OPTIONS = {
  fontSize: 14,
  fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
  fontLigatures: true,
  lineNumbers: 'on',
  minimap: { enabled: false },
  automaticLayout: true, // resizes with the page
  scrollBeyondLastLine: false,
  smoothScrolling: true,
  cursorSmoothCaretAnimation: 'on',
  padding: { top: 16, bottom: 16 },
  autoIndent: 'full',
  formatOnPaste: true,
  matchBrackets: 'always',
  bracketPairColorization: { enabled: true },
  guides: { bracketPairs: true, indentation: true },
  folding: true,
  showFoldingControls: 'always',
  renderLineHighlight: 'all',
  wordWrap: 'off',
  detectIndentation: false, // always use the language's own tab size
  insertSpaces: true,
};

/**
 * The Monaco editor itself. Loaded lazily (see EditorPanel) because Monaco is large.
 * Code state lives in the parent; this component only displays and reports edits.
 * `path` gives every language its own Monaco model, so each keeps its own undo history.
 */
export default function MonacoEditor({ path, language, tabSize, value, onChange, onMount }) {
  const editorRef = useRef(null);

  // Runs after the wrapper has switched models, so the new model gets the right indent.
  useEffect(() => {
    editorRef.current?.getModel()?.updateOptions({ tabSize, indentSize: tabSize, insertSpaces: true });
  }, [path, tabSize]);

  const handleMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.getModel()?.updateOptions({ tabSize, indentSize: tabSize, insertSpaces: true });
    onMount?.(editor, monaco);
  };

  return (
    <Editor
      path={path}
      language={language}
      value={value}
      theme="codesync-dark"
      onChange={(next) => onChange(next ?? '')}
      onMount={handleMount}
      options={OPTIONS}
      loading={
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Spinner /> Starting editor…
        </div>
      }
    />
  );
}
