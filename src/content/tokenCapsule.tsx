import React, { useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { getBydfiUrl } from '../shared/constants';
import type { BydfTokenSearchResult } from '../shared/gmgn';
import * as S from './tokenCapsuleStyles';

interface CapsuleProps {
  symbol: string;
  token: BydfTokenSearchResult | null; // null = loading
  onClick: () => void;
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
  if (isNaN(val)) return { text: '', positive: true };
  const sign = val >= 0 ? '+' : '';
  return { text: `${sign}${val.toFixed(2)}%`, positive: val >= 0 };
}

function Capsule({ symbol, token, onClick }: CapsuleProps) {
  const [hovered, setHovered] = useState(false);
  const [changeHovered, setChangeHovered] = useState(false);

  if (!token) {
    return (
      <span style={S.loadingCapsule}>
        <svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: 'msCapSpin 0.8s linear infinite', display: 'inline-block', verticalAlign: 'middle' }}>
          <circle cx="7" cy="7" r="5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" fill="none" />
          <path d="M7 2a5 5 0 0 1 5 5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
        <span style={S.symbol}>{symbol}</span>
      </span>
    );
  }

  // Use h24Percentage for 24h change
  const change = formatChange(token.h24Percentage);

  return (
    <span
      style={{ ...S.capsule, opacity: hovered ? 0.85 : 1 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <style>{`@keyframes msCapSpin { to { transform: rotate(360deg) } }`}</style>
      {token.logo ? (
        <img src={token.logo} style={S.logo} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      ) : (
        <span style={{ ...S.logo, backgroundColor: '#333', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '10px', fontWeight: 700 }}>
          {symbol.charAt(0)}
        </span>
      )}
      <span style={S.symbol}>{symbol}</span>
      <span style={S.price}>{formatPrice(token.price)}</span>
      {change.text && (
        <span
          style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
          onMouseEnter={() => setChangeHovered(true)}
          onMouseLeave={() => setChangeHovered(false)}
        >
          <span style={change.positive ? S.changePositive : S.changeNegative}>
            {change.text}
          </span>
          {changeHovered && (
            <span style={S.changeTooltip}>24h涨跌幅</span>
          )}
        </span>
      )}
      <span style={S.linkIcon}>
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
          <path d="M6 3h7v7M13 3L6 10" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

// Track mounted capsules by element reference
const mountedCapsules = new Map<HTMLElement, { root: Root; container: HTMLElement }>();

export function mountCapsule(
  anchorEl: HTMLElement,
  symbol: string,
  token: BydfTokenSearchResult | null,
  chain: string,
  tokenAddress: string,
  position: 'before' | 'after' = 'before',
) {
  // If already mounted, skip
  if (mountedCapsules.has(anchorEl)) return;

  const container = document.createElement('span');
  container.className = 'memescout-capsule-root';

  if (position === 'after') {
    // Insert after the anchor element
    anchorEl.parentNode?.insertBefore(container, anchorEl.nextSibling);
  } else {
    // Insert before the anchor element (default, original behavior)
    anchorEl.parentNode?.insertBefore(container, anchorEl);
  }

  const root = createRoot(container);
  root.render(
    <Capsule
      symbol={symbol}
      token={token}
      onClick={() => {
        const c = chain === 'SOLANA' ? 'sol' : chain === 'BSC' ? 'bsc' : chain.toLowerCase();
        window.open(getBydfiUrl(c as 'solana' | 'bsc', tokenAddress), '_blank');
      }}
    />
  );
  mountedCapsules.set(anchorEl, { root, container });
}

export function updateCapsule(
  anchorEl: HTMLElement,
  symbol: string,
  token: BydfTokenSearchResult,
  chain: string,
  tokenAddress: string,
  position: 'before' | 'after' = 'before',
) {
  const existing = mountedCapsules.get(anchorEl);
  if (!existing) {
    mountCapsule(anchorEl, symbol, token, chain, tokenAddress, position);
    return;
  }
  existing.root.render(
    <Capsule
      symbol={symbol}
      token={token}
      onClick={() => {
        const c = chain === 'SOLANA' ? 'sol' : chain === 'BSC' ? 'bsc' : chain.toLowerCase();
        window.open(getBydfiUrl(c as 'solana' | 'bsc', tokenAddress), '_blank');
      }}
    />
  );
}

export function removeCapsule(anchorEl: HTMLElement) {
  const existing = mountedCapsules.get(anchorEl);
  if (!existing) return;
  try {
    existing.root.unmount();
  } catch {}
  existing.container.remove();
  mountedCapsules.delete(anchorEl);
}

export function unmountAllCapsules() {
  for (const [, { root, container }] of mountedCapsules) {
    try {
      root.unmount();
    } catch {}
    container.remove();
  }
  mountedCapsules.clear();
}
