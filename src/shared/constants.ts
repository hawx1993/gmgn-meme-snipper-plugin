import type { Chain } from './types';

export const SOLANA_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const BSC_REGEX = /^0x[a-fA-F0-9]{40}$/;

// Both token contracts AND wallet addresses share the same Solana base58 format.
// We use the same regex but distinguish by context (toolbar button).
export const SOLANA_WALLET_REGEX = SOLANA_REGEX;
export const BSC_WALLET_REGEX = BSC_REGEX;

// Convert internal chain name to GMGN API chain name
export function toGmgnChain(chain: Chain): string {
  switch (chain) {
    case 'solana': return 'sol';
    case 'bsc': return 'bsc';
    default: return chain;
  }
}

export function detectChain(text: string): { address: string; chain: Chain } | null {
  const trimmed = text.trim();
  if (SOLANA_REGEX.test(trimmed)) {
    return { address: trimmed, chain: 'solana' };
  }
  if (BSC_REGEX.test(trimmed)) {
    return { address: trimmed, chain: 'bsc' };
  }
  return null;
}

export const CHAIN_CONFIG = {
  solana: {
    label: 'Solana',
    badge: 'SOL',
    color: '#9945FF',
    bydfiChainName: 'solana',
  },
  bsc: {
    label: 'BSC',
    badge: 'BSC',
    color: '#F3BA2F',
    bydfiChainName: 'bsc',
  },
} as const;

export function getBydfiUrl(chain: Chain, address: string): string {
  const chainName = CHAIN_CONFIG[chain].bydfiChainName;
  return `https://gmgn.ai/${chainName}/token/${address}`;
}

export const STORAGE_KEYS = {
  address: 'currentAddress',
  chain: 'currentChain',
  openPanel: 'openPanel',
  detectionMode: 'detectionMode', // 'token' | 'wallet'
  favorites: 'favorites', // FavoriteToken[]
  smartMoneyNotifications: 'smartMoneyNotifications', // string[] - wallet addresses with notifications enabled
  smartMoneyLastChecked: 'smartMoneyLastChecked', // Record<walletAddress, timestamp>
} as const;

export type DetectionMode = 'token' | 'wallet' | 'smart_money';
