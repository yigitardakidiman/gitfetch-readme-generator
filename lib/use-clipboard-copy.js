import { useEffect, useRef, useState } from 'react';

export function useClipboardCopy(showToast) {
  const [copied, setCopied] = useState('');
  const resetTimer = useRef();
  const attempt = useRef(0);

  useEffect(() => () => {
    attempt.current++;
    clearTimeout(resetTimer.current);
  }, []);

  async function copy(text, label, successMessage = `${label} copied to clipboard!`) {
    const currentAttempt = ++attempt.current;
    clearTimeout(resetTimer.current);
    setCopied('');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (currentAttempt === attempt.current) {
        showToast?.('Could not copy to the clipboard. Try copying the text manually.', true);
      }
      return;
    }

    if (currentAttempt !== attempt.current) return;
    setCopied(label);
    showToast?.(successMessage);
    resetTimer.current = setTimeout(() => setCopied(''), 2000);
  }

  return { copied, copy };
}
