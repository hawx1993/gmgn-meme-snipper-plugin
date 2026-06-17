import React, { useEffect, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { getBydfiUrl } from '../shared/constants';
import { bydfHistoryKlines, bydfTokenHolderCount, type BydfTokenSearchResult, type BydfKline } from '../shared/gmgn';
import * as S from './tokenTooltipStyles';

// In-memory cache shared between processPendingSymbols and showTokenTooltip
// This lives in the content script module scope (not shared with background)
const symbolResolveCache: Map<string, { chain: string; address: string; token: BydfTokenSearchResult | null }> = new Map();

function searchTokenViaBackground(query: string): Promise<BydfTokenSearchResult | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'BYDF_TOKEN_SEARCH_FULL', payload: { query } },
      (response) => {
        if (chrome.runtime.lastError || !response?.result) {
          resolve(null);
        } else {
          const result = response.result as BydfTokenSearchResult;
          // Populate shared cache so showTokenTooltip can use it synchronously
          if (result) {
            symbolResolveCache.set(query.toUpperCase(), {
              chain: result.network,
              address: result.address,
              token: result,
            });
          }
          resolve(result);
        }
      },
    );
  });
}

interface TokenTooltipData {
  symbol: string;
  chain: string;
  tokenAddress: string;
  token: BydfTokenSearchResult | null;
  klines: BydfKline[];
  holderCount: number;
  loading: boolean;
  notFound: boolean;
}

function formatPrice(priceStr: string): string {
  const price = parseFloat(priceStr);
  if (isNaN(price) || price === 0) return '$0';
  if (price < 0.00001) return '$' + price.toExponential(2);
  if (price < 0.01) return '$' + price.toFixed(6);
  if (price < 1) return '$' + price.toFixed(4);
  if (price < 1000) return '$' + price.toFixed(2);
  return '$' + price.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatChange(percentStr: string): { text: string; positive: boolean } {
  const val = parseFloat(percentStr);
  if (isNaN(val)) return { text: '—', positive: true };
  const sign = val >= 0 ? '+' : '';
  return { text: `${sign}${val.toFixed(2)}%`, positive: val >= 0 };
}

function formatUsd(val: number): string {
  if (isNaN(val) || val === 0) return '$0';
  if (val >= 1_000_000_000) return '$' + (val / 1_000_000_000).toFixed(2) + 'B';
  if (val >= 1_000_000) return '$' + (val / 1_000_000).toFixed(2) + 'M';
  if (val >= 1_000) return '$' + (val / 1_000).toFixed(2) + 'K';
  return '$' + val.toFixed(2);
}

function formatHolders(count: number): string {
  if (isNaN(count) || count === 0) return '—';
  if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
  return count.toString();
}

function shortenAddress(addr: string): string {
  if (!addr) return '';
  return addr.slice(0, 6) + '...' + addr.slice(-4);
}

/** SVG sparkline chart */
function Sparkline({ klines }: { klines: BydfKline[] }) {
  if (klines.length < 2) return null;

  const closes = klines.map((k) => k.c);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const W = 180;
  const H = 48;
  const pad = 2;

  const points = closes.map((v, i) => {
    const x = pad + (i / (closes.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const isUp = closes[closes.length - 1] >= closes[0];
  const color = isUp ? '#00E676' : '#FF5252';

  return (
    <svg width={W} height={H} style={{ flexShrink: 0 }}>
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="5" width="9" height="9" rx="1.5" />
      <path d="M11 5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6.5A1.5 1.5 0 0 0 3 11h2" />
    </svg>
  );
}

function TokenTooltipCard({ data }: { data: TokenTooltipData }) {
  const [copied, setCopied] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  if (data.notFound) {
    return (
      <div style={{ ...S.card, ...(visible ? S.cardVisible : {}) }}>
        <div style={S.emptyState}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
          <span style={S.emptyText}>暂无该代币信息</span>
        </div>
      </div>
    );
  }

  if (data.loading || !data.token) {
    return (
      <div style={{ ...S.card, ...(visible ? S.cardVisible : {}) }}>
        <style>{`@keyframes msTTspin { to { transform: rotate(360deg) } }`}</style>
        <div style={S.loading}>
          <svg width="20" height="20" viewBox="0 0 20 20" style={{ animation: 'msTTspin 0.8s linear infinite' }}>
            <circle cx="10" cy="10" r="8" stroke="rgba(255,255,255,0.2)" strokeWidth="2" fill="none" />
            <path d="M10 2a8 8 0 0 1 8 8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
          <span style={S.loadingText}>加载中...</span>
        </div>
      </div>
    );
  }

  const { token, klines, holderCount, chain, tokenAddress } = data;
  const change = formatChange(token.h24Percentage);

  const handleCopy = () => {
    navigator.clipboard.writeText(tokenAddress).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleTrade = () => {
    const c = chain === 'SOLANA' ? 'sol' : 'bsc';
    window.open(getBydfiUrl(c as 'solana' | 'bsc', tokenAddress), '_blank');
  };

  return (
    <div style={{ ...S.card, ...(visible ? S.cardVisible : {}) }}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          {token.logo ? (
            <img src={token.logo} style={S.logo} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          ) : (
            <span style={{ ...S.logo, backgroundColor: '#374151', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '14px', fontWeight: 700 }}>
              {token.symbol.charAt(0)}
            </span>
          )}
          <span style={S.name}>{token.symbol}</span>
        </div>
        <div style={S.headerRight}>
          <span style={S.address}>{shortenAddress(tokenAddress)}</span>
          <button style={S.copyBtn} onClick={handleCopy} title="复制合约地址">
            {copied ? (
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#00E676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="2 8 6 12 14 4" />
              </svg>
            ) : (
              <CopyIcon />
            )}
          </button>
        </div>
      </div>

      {/* Middle */}
      <div style={S.middle}>
        <div style={S.dataSection}>
          <div style={S.priceRow}>
            <span style={S.price}>{formatPrice(token.price)}</span>
            <span style={{ ...S.change, color: change.positive ? '#00E676' : '#FF5252' }}>
              {change.text}
            </span>
          </div>
          <div style={S.metrics}>
            <span style={S.metric}>
              <span style={S.metricLabel}>市值</span>
              <span style={S.metricValue}>{formatUsd(parseFloat(token.poolFdvUsd))}</span>
            </span>
            <span style={S.metric}>
              <span style={S.metricLabel}>流动性</span>
              <span style={S.metricValue}>{formatUsd(token.liquidityUsd)}</span>
            </span>
            <span style={S.metric}>
              <span style={S.metricLabel}>24h成交额</span>
              <span style={S.metricValue}>{formatUsd(parseFloat(String(token.volume24h)))}</span>
            </span>
            <span style={S.metric}>
              <span style={S.metricLabel}>持币地址数</span>
              <span style={S.metricValue}>{formatHolders(holderCount)}</span>
            </span>
          </div>
        </div>
        <div style={S.chartSection}>
          {klines.length > 0 ? (
            <Sparkline klines={klines} />
          ) : (
            <div style={S.chartPlaceholder}>
              <span>—</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={S.footer}>
        <button
          style={S.tradeBtn}
          onClick={handleTrade}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#D97706'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F59E0B'; }}
        >
          去 BYDFi 交易
        </button>
      </div>
    </div>
  );
}

// Singleton tooltip state
let tooltipRoot: Root | null = null;
let tooltipContainer: HTMLElement | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let currentData: TokenTooltipData | null = null;

function isMouseOverTooltip(): boolean {
  return !!tooltipContainer?.contains(document.elementFromPoint(lastMouseX, lastMouseY));
}

let lastMouseX = 0;
let lastMouseY = 0;

// Track mouse position globally
if (typeof document !== 'undefined') {
  document.addEventListener('mousemove', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }, { passive: true });
}

export function showTokenTooltip(
  anchorEl: HTMLElement,
  symbol: string,
  chain: string,
  tokenAddress: string,
) {
  // Cancel pending hide
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }

  // If tooltip already exists and is showing, do nothing
  if (tooltipContainer) {
    return;
  }

  tooltipContainer = document.createElement('div');
  tooltipContainer.style.cssText = `
    position: fixed;
    z-index: 2147483647;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  `;
  document.body.appendChild(tooltipContainer);
  tooltipRoot = createRoot(tooltipContainer);

  // Calculate position
  const rect = anchorEl.getBoundingClientRect();
  const cardWidth = 340;
  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + cardWidth > window.innerWidth - 8) {
    left = window.innerWidth - cardWidth - 8;
  }
  if (left < 8) left = 8;

  const cardHeight = 220;
  if (top + cardHeight > window.innerHeight - 8) {
    top = rect.top - cardHeight - 8;
  }
  if (top < 8) top = 8;

  tooltipContainer.style.left = left + 'px';
  tooltipContainer.style.top = top + 'px';

  // Attach mouseenter/mouseleave to prevent hiding when hovering tooltip
  tooltipContainer.addEventListener('mouseenter', () => {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  });
  tooltipContainer.addEventListener('mouseleave', () => {
    scheduleHide();
  });

  // Start with loading state
  currentData = { symbol, chain, tokenAddress, token: null, klines: [], holderCount: 0, loading: true, notFound: false };
  tooltipRoot.render(<TokenTooltipCard data={currentData} />);

  // Fetch data
  let cancelled = false;

  const fetchData = async () => {
    const resolvedChain = chain || 'SOLANA';
    console.log('[tokenTooltip] fetchData start: symbol:', symbol, 'chain:', chain, 'resolvedChain:', resolvedChain);

    try {
      // Always go through background message to ensure data is available
      const tokenResult = await searchTokenViaBackground(symbol);
      console.log('[tokenTooltip] fetchData tokenResult:', tokenResult?.symbol, tokenResult?.address, 'network:', tokenResult?.network);
      if (cancelled || !tooltipContainer) return;

      if (!tokenResult) {
        currentData = { symbol, chain: resolvedChain, tokenAddress: '', token: null, klines: [], holderCount: 0, loading: false, notFound: true };
      } else {
        const resolvedAddress = tokenResult.address;
        const resolvedNet = tokenResult.network;

        const [klinesResult, holderCountResult] = await Promise.all([
          bydfHistoryKlines(resolvedNet, resolvedAddress),
          bydfTokenHolderCount(resolvedNet, resolvedAddress),
        ]);

        if (cancelled || !tooltipContainer) return;

        currentData = {
          symbol,
          chain: resolvedNet,
          tokenAddress: resolvedAddress,
          token: tokenResult,
          klines: klinesResult,
          holderCount: holderCountResult,
          loading: false,
          notFound: false,
        };
      }
    } catch {
      if (cancelled || !tooltipContainer) return;
      currentData = { symbol, chain: resolvedChain, tokenAddress, token: null, klines: [], holderCount: 0, loading: false, notFound: true };
    }

    if (!cancelled && tooltipRoot && currentData) {
      tooltipRoot.render(<TokenTooltipCard data={currentData} />);
    }
  };

  fetchData();
}

function scheduleHide() {
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    // Only hide if mouse is not over tooltip
    if (!isMouseOverTooltip()) {
      destroyTokenTooltip();
    }
    hideTimer = null;
  }, 200);
}

export function hideTokenTooltip() {
  if (!tooltipContainer) return;
  scheduleHide();
}

export function destroyTokenTooltip() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (tooltipRoot) {
    tooltipRoot.unmount();
    tooltipRoot = null;
  }
  if (tooltipContainer) {
    tooltipContainer.remove();
    tooltipContainer = null;
  }
  currentData = null;
}
