import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGES, downloadFileName, getLanguage } from '../constants/languages.js';
import { downloadTextFile } from '../lib/download.js';

const storageKey = (roomId) => `codesync:editor:${roomId}`;

const templates = () => Object.fromEntries(LANGUAGES.map((l) => [l.id, l.template]));

/** Restores this tab's code for the room, so a page refresh does not lose work. */
function loadSaved(roomId) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(roomId)));
    if (saved && typeof saved.codeByLanguage === 'object') {
      return {
        language: getLanguage(saved.language).id,
        codeByLanguage: { ...templates(), ...saved.codeByLanguage },
      };
    }
  } catch {
    /* ignore broken storage */
  }
  return { language: DEFAULT_LANGUAGE, codeByLanguage: templates() };
}

/**
 * Local editor state for Phase 3. Each language keeps its own code, starting from its
 * template, so switching languages never throws work away. Phase 4 replaces this local
 * state with shared, real-time state.
 */
export function useCodeEditor(roomId) {
  const [state, setState] = useState(() => loadSaved(roomId));
  const editorRef = useRef(null);
  const language = getLanguage(state.language);
  const code = state.codeByLanguage[language.id] ?? '';

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(roomId), JSON.stringify(state));
    } catch {
      /* storage full or blocked: the editor still works */
    }
  }, [roomId, state]);

  const setCode = useCallback(
    (next) => setState((s) => ({ ...s, codeByLanguage: { ...s.codeByLanguage, [s.language]: next } })),
    [],
  );

  const setLanguage = useCallback((id) => setState((s) => ({ ...s, language: getLanguage(id).id })), []);

  const resetToTemplate = useCallback(() => setCode(language.template), [language.template, setCode]);
  const clear = useCallback(() => setCode(''), [setCode]);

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
    setCode,
    setLanguage,
    resetToTemplate,
    clear,
    download,
    format,
    onMount,
    isTemplate: code === language.template,
    isEmpty: code.length === 0,
  };
}
