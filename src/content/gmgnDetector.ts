import { type BydfTokenSearchResult } from '../shared/gmgn';
import { mountCapsule, updateCapsule, unmountAllCapsules } from './tokenCapsule';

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

const GMGN_HOSTNAMES = ['gmgn.ai'];
const CHAIN_MAP: Record<string, string> = {
  sol: 'solana',
  bsc: 'bsc',
};

interface ParsedGmgnUrl {
  chain: string;   // normalized: 'solana' | 'bsc'
  address: string;
}

/**
 * Parse the current URL to extract chain and token address.
 * e.g. https://gmgn.ai/sol/token/AqXXe... → { chain: 'solana', address: 'AqXXe...' }
 * e.g. https://gmgn.ai/bsc/token/0xeb9a... → { chain: 'bsc', address: '0xeb9a...' }
 */
function parseGmgnTokenUrl(): ParsedGmgnUrl | null {
  const { hostname, pathname } = window.location;
  if (!GMGN_HOSTNAMES.some((h) => hostname === h || hostname.endsWith(`.${h}`))) {
    return null;
  }

  const match = pathname.match(/^\/(sol|bsc)\/token\/([^/?]+)/);
  if (!match) return null;

  const rawChain = match[1];
  const address = match[2];
  const chain = CHAIN_MAP[rawChain];
  if (!chain) return null;

  return { chain, address };
}

let observer: MutationObserver | null = null;
let scanTimer: ReturnType<typeof setTimeout> | null = null;
let lastUrl = '';

function isGmgnPage(): boolean {
  const host = window.location.hostname;
  return GMGN_HOSTNAMES.some((h) => host === h || host.endsWith(`.${h}`));
}

async function tryInjectCapsule() {
  const parsed = parseGmgnTokenUrl();
  if (!parsed) return;

  const addressEl = document.getElementById('token-base-address');
  if (!addressEl) return;

  // Use address text or URL-derived address
  const tokenAddress = parsed.address;
  const chain = parsed.chain;

  // Fetch token info from BYDFi to get symbol & price data
  try {
    // Use the token address as the search query for BYDFi
    const result = await searchTokenViaBackground(tokenAddress);
    if (!result) return;

    const symbol = result.symbol;
    const chainName = result.network || chain.toUpperCase();

    // Mount capsule after the address element
    updateCapsule(addressEl, symbol, result, chainName, tokenAddress, 'after');
  } catch {
    // Silently fail
  }
}

function debouncedScan() {
  if (scanTimer) clearTimeout(scanTimer);
  scanTimer = setTimeout(tryInjectCapsule, 500);
}

function checkUrlChange() {
  const currentUrl = window.location.href;
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    debouncedScan();
  }
}

export const GmgnDetector = {
  init() {
    if (!isGmgnPage()) return;

    lastUrl = window.location.href;

    // Initial scan
    // tryInjectCapsule();
    setTimeout(tryInjectCapsule, 1200);

    // Watch for DOM changes (SPA navigation, lazy-loaded elements)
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

    // GMGN is an SPA — watch for URL changes
    window.addEventListener('popstate', debouncedScan);
    // Patch pushState/replaceState to catch SPA navigations
    const origPushState = history.pushState;
    const origReplaceState = history.replaceState;
    history.pushState = function (...args) {
      origPushState.apply(this, args);
      checkUrlChange();
    };
    history.replaceState = function (...args) {
      origReplaceState.apply(this, args);
      checkUrlChange();
    };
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
    window.removeEventListener('popstate', debouncedScan);
    unmountAllCapsules();
  },
};
