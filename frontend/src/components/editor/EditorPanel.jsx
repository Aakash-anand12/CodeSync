import { lazy, Suspense, useCallback, useState } from 'react';
import EditorToolbar from './EditorToolbar.jsx';
import EditorStatusBar from './EditorStatusBar.jsx';
import EditorErrorBoundary from './EditorErrorBoundary.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import Spinner from '../ui/Spinner.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useCodeEditor } from '../../hooks/useCodeEditor.js';
import { downloadFileName } from '../../constants/languages.js';

// Monaco is several MB, so it is only downloaded when someone opens a room.
const MonacoEditor = lazy(() => import('./MonacoEditor.jsx'));

const loading = (
  <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-400">
    <Spinner /> Loading editor…
  </div>
);

/** Toolbar + Monaco + status bar. Code is local to this browser tab in Phase 3. */
export default function EditorPanel({ roomId }) {
  const toast = useToast();
  const editor = useCodeEditor(roomId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [position, setPosition] = useState({ lineNumber: 1, column: 1 });

  const { onMount: rememberEditor } = editor;
  const handleMount = useCallback(
    (instance) => {
      rememberEditor(instance);
      instance.onDidChangeCursorPosition((e) => setPosition(e.position));
    },
    [rememberEditor],
  );

  const handleFormat = async () => {
    const done = await editor.format();
    if (!done) toast(`Formatting is not available for ${editor.language.label}`, 'info');
  };

  const handleDownload = () => {
    editor.download();
    toast(`Downloaded ${downloadFileName(editor.language.id, roomId)}`, 'success');
  };

  const closeDialog = useCallback(() => setConfirmOpen(false), []);

  return (
    <div className="flex h-[70vh] min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:h-[calc(100vh-15rem)] lg:min-h-[34rem]" data-testid="editor-panel">
      <EditorToolbar
        language={editor.language}
        onLanguageChange={editor.setLanguage}
        onFormat={handleFormat}
        onDownload={handleDownload}
        onClear={() => setConfirmOpen(true)}
      />
      <div className="min-h-0 flex-1" data-testid="editor-area">
        <EditorErrorBoundary>
          <Suspense fallback={loading}>
            <MonacoEditor
              path={`main.${editor.language.extension}`}
              language={editor.language.monaco}
              tabSize={editor.language.tabSize}
              value={editor.code}
              onChange={editor.setCode}
              onMount={handleMount}
            />
          </Suspense>
        </EditorErrorBoundary>
      </div>
      <EditorStatusBar language={editor.language} position={position} lineCount={editor.code.split('\n').length} />

      <ConfirmDialog
        open={confirmOpen}
        title={`Clear the ${editor.language.label} code?`}
        message="This removes your current code in this language. It cannot be undone."
        onCancel={closeDialog}
        actions={[
          {
            label: 'Reset to template',
            variant: 'secondary',
            onClick: () => {
              editor.resetToTemplate();
              closeDialog();
              toast('Editor reset to the starter template', 'info');
            },
          },
          {
            label: 'Clear all',
            variant: 'danger',
            onClick: () => {
              editor.clear();
              closeDialog();
              toast('Editor cleared', 'info');
            },
          },
        ]}
      />
    </div>
  );
}
