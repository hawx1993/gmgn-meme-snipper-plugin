import { detectChain } from '../shared/constants';
import type { Chain, DetectionMode } from '../shared/constants';

export interface DetectionResult {
  address: string;
  chain: Chain;
  rect: DOMRect;
  mode: DetectionMode;
}

type OnDetected = (result: DetectionResult) => void;
type OnCleared = () => void;

let lastKey: string | null = null;
let onDetected: OnDetected | null = null;
let onCleared: OnCleared | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let toolbarClicked = false;

function checkSelection() {
  if (toolbarClicked) {
    toolbarClicked = false;
    return;
  }

  const selection = window.getSelection();
  const text = selection?.toString().trim() || '';

  if (!text) {
    if (lastKey) {
      lastKey = null;
      onCleared?.();
    }
    return;
  }

  const result = detectChain(text);
  if (!result) {
    if (lastKey) {
      lastKey = null;
      onCleared?.();
    }
    return;
  }

  const key = `${result.chain}:${result.address}`;
  if (key === lastKey) return;

  const range = selection!.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  lastKey = key;
  // Default to token mode; toolbar will set wallet mode when needed
  onDetected?.({ address: result.address, chain: result.chain, rect, mode: 'token' });
}

function debouncedCheck() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(checkSelection, 100);
}

function handleMouseDown(e: MouseEvent) {
  const target = e.target as HTMLElement;
  if (target.closest('#memescout-toolbar-root')) {
    toolbarClicked = true;
    return;
  }
  if (lastKey) {
    lastKey = null;
    onCleared?.();
  }
}

export const SelectionDetector = {
  init(handlers: { onDetected: OnDetected; onCleared: OnCleared }) {
    onDetected = handlers.onDetected;
    onCleared = handlers.onCleared;

    document.addEventListener('mouseup', debouncedCheck);
    document.addEventListener('keyup', (e: KeyboardEvent) => {
      if (e.shiftKey) debouncedCheck();
    });
    document.addEventListener('mousedown', handleMouseDown);
    // Detect address when user copies text (Ctrl+C / Cmd+C / right-click copy)
    document.addEventListener('copy', () => {
      setTimeout(checkSelection, 50);
    });
  },

  destroy() {
    document.removeEventListener('mouseup', debouncedCheck);
    document.removeEventListener('mousedown', handleMouseDown);
    onDetected = null;
    onCleared = null;
  },
};
