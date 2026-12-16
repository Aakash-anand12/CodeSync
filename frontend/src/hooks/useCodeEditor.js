import { useCallback, useEffect, useRef, useState } from 'react';
import { downloadFileName, getLanguage } from '../constants/languages.js';
import { downloadTextFile } from '../lib/download.js';
import { codeText } from './useCollaboration.js';

/**
 * Editor actions on top of the room's shared document (see useCollaboration).
 * The code itself lives in Yjs and Monaco is bound to it, so this hook only reads it
 * (for the status bar and downloads) and makes whole-document edits (clear, reset).
 */
export function useCodeEditor(roomId, collab) {
  const { doc, languageId, setLanguageId } = collab;
  const language = getLanguage(languageId);
  const editorRef = useRef(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!doc) return undefined;
    const text = codeText(doc, language.id);
    const read = () => setCode(text.toString());
    read();
    text.observe(read);
    return () => text.unobserve(read);
  }, [doc, language.id]);

  /** Replaces the whole document. Goes through Monaco when possible, so Ctrl+Z can undo it. */
  const replaceAll = useCallback(
    (next) => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (model && model.uri.path.endsWith(`main.${language.extension}`)) {
        editor.pushUndoStop();
        editor.executeEdits('codesync', [{ range: model.getFullModelRange(), text: next }]);
        editor.pushUndoStop();
      } else if (doc) {
        const text = codeText(doc, language.id);
        doc.transact(() => {
          text.delete(0, text.length);
          text.insert(0, next);
        });
      }
    },
    [doc, language.extension, language.id],
  );

  const resetToTemplate = useCallback(() => replaceAll(language.template), [language.template, replaceAll]);
  const clear = useCallback(() => replaceAll(''), [replaceAll]);

  const download = useCallback(() => {
    downloadTextFile(downloadFileName(language.id, roomId), code);
  }, [code, language.id, roomId]);

  const format = useCallback(async () => {
    const action = editorRef.current?.getAction('editor.action.formatDocument');
    if (!language.canFormat || !action) return false;
    await action.run();
    return true;
  }, [language.canFormat]);

  const onMount = useCallback((editor) => {
    editorRef.current = editor;
    editor.focus();
  }, []);

  return {
    language,
    code,
    setLanguage: setLanguageId,
    resetToTemplate,
    clear,
    download,
    format,
    onMount,
    isEmpty: code.length === 0,
  };
}
