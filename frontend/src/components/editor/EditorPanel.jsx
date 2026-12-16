import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import EditorToolbar from './EditorToolbar.jsx';
import EditorStatusBar from './EditorStatusBar.jsx';
import EditorErrorBoundary from './EditorErrorBoundary.jsx';
import RemoteCursorStyles from './RemoteCursorStyles.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import Spinner from '../ui/Spinner.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useCodeEditor } from '../../hooks/useCodeEditor.js';
import { codeText } from '../../hooks/useCollaboration.js';
import { downloadFileName } from '../../constants/languages.js';

// Monaco is several MB, so it is only downloaded when someone opens a room.
const MonacoEditor = lazy(() => import('./MonacoEditor.jsx'));

const loading = (
  <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-400">
    <Spinner /> Loading editor…
  </div>
);

/** Number of other people whose cursor is in the shared document right now. */
function useOtherEditors(awareness) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!awareness) return undefined;
    const update = () => setCount([...awareness.getStates()].filter(([id, s]) => id !== awareness.clientID && s?.user).length);
    update();
    awareness.on('change', update);
    return () => awareness.off('change', update);
  }, [awareness]);
  return count;
}

/** Toolbar + shared Monaco editor + status bar. Everyone in the room edits the same code. */
export default function EditorPanel({ roomId, collab, connected }) {
  const toast = useToast();
  const editor = useCodeEditor(roomId, collab);
  const others = useOtherEditors(collab.awareness);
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
  const sync = !connected ? 'offline' : collab.synced ? 'live' : 'syncing';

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
          {collab.doc ? (
            <Suspense fallback={loading}>
              <MonacoEditor
                path={`main.${editor.language.extension}`}
                language={editor.language.monaco}
                tabSize={editor.language.tabSize}
                ytext={codeText(collab.doc, editor.language.id)}
                awareness={collab.awareness}
                onMount={handleMount}
              />
            </Suspense>
          ) : (
            loading
          )}
        </EditorErrorBoundary>
      </div>
      <RemoteCursorStyles awareness={collab.awareness} />
      <EditorStatusBar
        language={editor.language}
        position={position}
        lineCount={editor.code.split('\n').length}
        sync={sync}
        editors={others}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={`Clear the ${editor.language.label} code?`}
        message="Everyone in the room is editing this code, so this changes it for all of them. You can undo it with Ctrl+Z."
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
