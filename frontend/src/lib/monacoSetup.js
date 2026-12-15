/**
 * Bundles Monaco with the app instead of loading it from a CDN, which is what
 * @monaco-editor/react does by default. This keeps the editor working offline and
 * gives Phase 4 (Yjs) the same Monaco instance to bind to.
 */
import * as monaco from 'monaco-editor';
import { loader } from '@monaco-editor/react';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';

// Monaco runs its heavier work (diffing, JavaScript formatting and checks) in web workers.
// Once getWorker is defined Monaco uses it for every worker, so each label must get one:
// the TypeScript worker serves JavaScript, and the core editor worker serves the rest.
self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === 'typescript' || label === 'javascript') return new TsWorker();
    return new EditorWorker();
  },
};

monaco.editor.defineTheme('codesync-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'c4b5fd' },
    { token: 'string', foreground: '86efac' },
    { token: 'number', foreground: 'fcd34d' },
  ],
  colors: {
    'editor.background': '#0d0f17',
    'editor.foreground': '#e2e8f0',
    'editorGutter.background': '#0d0f17',
    'editorLineNumber.foreground': '#3f4657',
    'editorLineNumber.activeForeground': '#a5b4fc',
    'editor.lineHighlightBackground': '#ffffff08',
    'editor.selectionBackground': '#6366f155',
    'editorCursor.foreground': '#a5b4fc',
    'editorBracketMatch.border': '#818cf8',
    'editorBracketMatch.background': '#818cf822',
    'editorIndentGuide.background1': '#ffffff0d',
    'editorWidget.background': '#131623',
    'editorWidget.border': '#ffffff14',
    'scrollbarSlider.background': '#ffffff14',
    'scrollbarSlider.hoverBackground': '#ffffff22',
  },
});

loader.config({ monaco });

export { monaco };
