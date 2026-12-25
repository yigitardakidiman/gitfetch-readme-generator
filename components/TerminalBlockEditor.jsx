'use client';

import { useMemo } from 'react';
import { Check, Copy } from 'lucide-react';
import { buildTerminalBlock, createTerminalScript } from '@/lib/terminal-block';
import { TERMINAL_BLOCK_LIMIT } from '@/lib/limits';

const COPY_LABEL = 'Terminal Block';

export default function TerminalBlockEditor({ script, fields, onChange, copied, copyToClipboard }) {
  const value = typeof script === 'string' ? script : createTerminalScript(fields);
  const html = useMemo(() => buildTerminalBlock(value), [value]);

  // Open links in a new tab so a click never navigates away from the Studio.
  const handlePreviewClick = (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    window.open(link.href, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      aria-label="Clickable terminal block"
      className="w-full max-w-[920px] bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap px-4 py-2.5 bg-[#0d1117] border-b border-[#30363d]">
        <h3 className="text-xs font-bold text-[#c9d1d9]">Clickable Terminal Block (text, no image)</h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={typeof script !== 'string'}
            className="text-[#8b949e] hover:text-white disabled:opacity-40 disabled:hover:text-[#8b949e] px-2 py-1 text-xs transition-colors"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => copyToClipboard(html, COPY_LABEL)}
            disabled={!html}
            className="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-40 text-white px-3 py-1 rounded text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            {copied === COPY_LABEL ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy HTML</span>
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        <p id="terminal-block-help" className="text-xs text-[#8b949e] leading-relaxed">
          Paste it into your README under the card. Start a command with <code>$</code>, write links as{' '}
          <code>[text](https://...)</code> and use <code>name :: description</code> for dotted rows.
        </p>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={TERMINAL_BLOCK_LIMIT}
          rows={12}
          spellCheck={false}
          wrap="off"
          aria-label="Terminal block text"
          aria-describedby="terminal-block-help"
          className="w-full bg-[#0d1117] border border-[#30363d] focus:border-[#58a6ff] rounded-md p-3 text-xs leading-relaxed text-[#c9d1d9] outline-none resize-y custom-scrollbar"
        />
        <div
          aria-label="Terminal block preview"
          onClick={handlePreviewClick}
          className="text-xs leading-relaxed text-[#f0f6fc] [&>pre]:bg-[#151b23] [&>pre]:rounded-md [&>pre]:p-4 [&>pre]:overflow-x-auto [&_a]:text-[#4493f8] [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </section>
  );
}
