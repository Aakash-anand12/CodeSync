import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { monaco } from '../../lib/monacoSetup.js';
import { createMonacoBinding } from '../../lib/collab/createMonacoBinding.js';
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
 * The Monaco editor, bound to a shared Y.Text with y-monaco. Loaded lazily (see
 * EditorPanel) because Monaco is large.
 *
 * `path` gives every language its own Monaco model; when it changes, the binding moves
 * to the new model and that language's shared text. Undo and redo only undo your own
 * edits (Y.UndoManager), never someone else's.
 */
export default function MonacoEditor({ path, language, tabSize, ytext, awareness, onMount }) {
  const [editor, setEditor] = useState(null);
  const undoRef = useRef(null);

  // Runs after the wrapper has switched models (child effects run first).
  useEffect(() => {
    const model = editor?.getModel();
    if (!model || !ytext) return undefined;
    model.updateOptions({ tabSize, indentSize: tabSize, insertSpaces: true });
    const binding = createMonacoBinding(ytext, model, editor, awareness);
    const undo = new Y.UndoManager(ytext, { trackedOrigins: new Set([binding]) });
    undoRef.current = undo;
    return () => {
      undo.destroy();
      binding.destroy();
      if (undoRef.current === undo) undoRef.current = null;
    };
  }, [editor, path, ytext, awareness, tabSize]);

  const handleMount = (instance) => {
    const { KeyMod, KeyCode } = monaco;
    instance.addCommand(KeyMod.CtrlCmd | KeyCode.KeyZ, () => undoRef.current?.undo());
    instance.addCommand(KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyZ, () => undoRef.current?.redo());
    instance.addCommand(KeyMod.CtrlCmd | KeyCode.KeyY, () => undoRef.current?.redo());
    setEditor(instance);
    onMount?.(instance);
  };

  return (
    <Editor
      path={path}
      language={language}
      defaultValue=""
      theme="codesync-dark"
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
