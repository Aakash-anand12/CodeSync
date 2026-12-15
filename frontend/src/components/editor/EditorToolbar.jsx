import { Download, Eraser, FileCode2, WandSparkles } from 'lucide-react';
import LanguageSelect from './LanguageSelect.jsx';
import { cn } from '../../lib/cn.js';

function ToolbarButton({ icon: Icon, label, onClick, disabled, title, testId }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
      aria-label={label}
      data-testid={testId}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white disabled:pointer-events-none disabled:opacity-35"
    >
      <Icon className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export default function EditorToolbar({ language, onLanguageChange, onFormat, onDownload, onClear }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/60 px-3 py-2">
      <LanguageSelect value={language.id} onChange={onLanguageChange} />
      <span
        className={cn('inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 font-mono text-xs')}
        data-testid="language-indicator"
        title={`Editing ${language.label} (.${language.extension})`}
      >
        <FileCode2 className="size-3.5" style={{ color: language.color }} />
        <span style={{ color: language.color }}>{language.short}</span>
        <span className="text-slate-500">.{language.extension}</span>
      </span>

      <div className="ml-auto flex items-center gap-1">
        <ToolbarButton
          icon={WandSparkles}
          label="Format"
          onClick={onFormat}
          disabled={!language.canFormat}
          title={language.canFormat ? 'Format code (Shift+Alt+F)' : `Formatting is not available for ${language.label} in the browser editor`}
          testId="format-button"
        />
        <ToolbarButton icon={Download} label="Download" onClick={onDownload} testId="download-button" />
        <ToolbarButton icon={Eraser} label="Clear" onClick={onClear} testId="clear-button" />
      </div>
    </div>
  );
}
