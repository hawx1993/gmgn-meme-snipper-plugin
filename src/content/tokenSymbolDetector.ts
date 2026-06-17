import { type BydfTokenSearchResult } from '../shared/gmgn';
import { mountCapsule, updateCapsule, unmountAllCapsules, removeCapsule } from './tokenCapsule';
import { showTokenTooltip, hideTokenTooltip, destroyTokenTooltip } from './tokenTooltip';

const TWITTER_HOSTNAMES = ['twitter.com', 'x.com'];

let observer: MutationObserver | null = null;
let scanTimer: ReturnType<typeof setTimeout> | null = null;
const processedElements = new WeakSet<HTMLElement>();
const pendingSymbols = new Map<string, { anchor: HTMLElement; symbol: string }[]>();
// Cache: symbol → { chain, address }
const symbolResolveCache = new Map<string, { chain: string; address: string }>();

function isTwitterPage(): boolean {
  const host = window.location.hostname;
  return TWITTER_HOSTNAMES.some((h) => host === h || host.endsWith(`.${h}`));
}

function getSymbolFromAnchor(anchor: HTMLElement): string | null {
  const href = anchor.getAttribute('href') || '';
  const text = anchor.textContent?.trim() || '';
  const match =
    text.match(/^\$([A-Za-z][A-Za-z0-9]{1,19})$/) ||
    href.match(/[?&]q=%24([A-Za-z][A-Za-z0-9]{1,19})(?:&|$)/i) ||
    href.match(/[?&]q=\$([A-Za-z][A-Za-z0-9]{1,19})(?:&|$)/i);
  return match ? match[1].toUpperCase() : null;
}

function attachHoverListeners(anchor: HTMLElement, symbol: string, chain: string, address: string) {
  const enterHandler = (e: MouseEvent) => {
    const sym = getSymbolFromAnchor(anchor);
    console.log('[tokenTooltip] attachHoverListeners sym:', sym, 'chain:', chain, 'address:', address);
    if (sym) showTokenTooltip(anchor, sym, chain, address);
  };
  anchor.addEventListener('mouseenter', enterHandler, { passive: true });
  anchor.addEventListener('mouseleave', handleLeave, { passive: true });
}

function handleHover(e: MouseEvent) {
  const anchor = e.currentTarget as HTMLElement;
  const symbol = getSymbolFromAnchor(anchor);
  if (!symbol) return;

  const cached = symbolResolveCache.get(symbol);
  const chain = cached?.chain || 'SOLANA';
  const address = cached?.address || '';

  showTokenTooltip(anchor, symbol, chain, address);
}

function handleLeave() {
  hideTokenTooltip();
}

function scanForCashtags() {
  const anchors = document.querySelectorAll('a[href*="q=%24"], a[href*="q=$"]');
  for (const anchor of Array.from(anchors) as HTMLElement[]) {
    if (processedElements.has(anchor)) continue;

    const symbol = getSymbolFromAnchor(anchor);
    if (!symbol) continue;

    processedElements.add(anchor);

    // Mount loading capsule immediately
    mountCapsule(anchor, symbol, null, '', '');

    // Attach hover listeners (chain/address resolved later)
    attachHoverListeners(anchor, symbol, 'SOLANA', '');

    // Queue for batch symbol resolution
    if (!pendingSymbols.has(symbol)) {
      pendingSymbols.set(symbol, []);
    }
    pendingSymbols.get(symbol)!.push({ anchor, symbol });
  }

  if (pendingSymbols.size > 0) {
    processPendingSymbols();
  }
}

function searchTokenViaBackground(query: string): Promise<BydfTokenSearchResult | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'BYDF_TOKEN_SEARCH_FULL', payload: { query } },
      (response) => {
        if (chrome.runtime.lastError || !response?.result) {
          resolve(null);
        } else {
          resolve(response.result as BydfTokenSearchResult);
        }
      },
    );
  });
}

async function processPendingSymbols() {
  for (const [symbol, entries] of pendingSymbols) {
    console.log('[tokenTooltip] processPendingSymbols symbol:', symbol);
    try {
      const result: BydfTokenSearchResult | null = await searchTokenViaBackground(symbol);
      console.log('[tokenTooltip] processPendingSymbols result for', symbol, ':', result?.symbol, result?.address, result?.network);
      if (result) {
        const chain = result.network;
        const address = result.address;
        symbolResolveCache.set(symbol, { chain, address });

        for (const { anchor } of entries) {
          updateCapsule(anchor, symbol, result, chain, address);
          attachHoverListeners(anchor, symbol, chain, address);
        }
      } else {
        // Token not found — remove the loading capsule
        console.log('[tokenTooltip] processPendingSymbols: token NOT FOUND for', symbol);
        for (const { anchor } of entries) {
          removeCapsule(anchor);
        }
      }
    } catch (err) {
      console.error('[tokenTooltip] processPendingSymbols error for', symbol, ':', err);
      // API error — remove the loading capsule
      for (const { anchor } of entries) {
        removeCapsule(anchor);
      }
    }
  }
  pendingSymbols.clear();
}

function debouncedScan() {
  if (scanTimer) clearTimeout(scanTimer);
  scanTimer = setTimeout(() => {
    scanForCashtags();
  }, 500);
}

export const TokenSymbolDetector = {
  init() {
    if (!isTwitterPage()) return;

    scanForCashtags();

    observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          shouldScan = true;
          break;
        }
      }
      if (shouldScan) debouncedScan();
    });

    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', debouncedScan, { passive: true });
  },

  destroy() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    window.removeEventListener('scroll', debouncedScan);
    destroyTokenTooltip();
    unmountAllCapsules();
  },
};
