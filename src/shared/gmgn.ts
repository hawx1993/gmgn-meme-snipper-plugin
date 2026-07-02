/**
 * GMGN OpenAPI client for Chrome extension service worker.
 * API docs: https://gmgn.ai/api
 * Auth: X-APIKEY header + timestamp + client_id query params
 */

const GMGN_HOST = 'https://openapi.gmgn.ai';
const API_KEY_STORAGE = 'gmgnApiKey';

export interface GmgnTokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  total_supply: number;
  circulating_supply: number;
  price: number;
  liquidity: number;
  holder_count: number;
  logo: string;
  creation_timestamp: number;
  open_timestamp: number;
  biggest_pool_address: string;
  og: boolean;
  chain?: string;
  pool: {
    pool_address: string;
    quote_address: string;
    quote_symbol: string;
    exchange: string;
    liquidity: number;
    base_reserve: number;
    quote_reserve: number;
    base_reserve_value: number;
    quote_reserve_value: number;
    fee_ratio: number;
    creation_timestamp: number;
  };
  link: {
    website: string;
    twitter_username: string;
    telegram: string;
    discord: string;
    instagram: string;
    tiktok: string;
    youtube: string;
    description: string;
    gmgn: string;
    geckoterminal: string;
    verify_status: number;
  };
  stat: {
    holder_count: number;
    bluechip_owner_count: number;
    bluechip_owner_percentage: number;
    top_10_holder_rate: number;
    dev_team_hold_rate: number;
    creator_hold_rate: number;
    creator_token_balance: number;
    top_rat_trader_percentage: number;
    top_bundler_trader_percentage: number;
    top_entrapment_trader_percentage: number;
    bot_degen_count: number;
    bot_degen_rate: number;
    fresh_wallet_rate: number;
  };
  wallet_tags_stat: {
    smart_wallets: number;
    renowned_wallets: number;
    sniper_wallets: number;
    rat_trader_wallets: number;
    bundler_wallets: number;
    whale_wallets: number;
    fresh_wallets: number;
    top_wallets: number;
  };
}

export interface GmgnTokenSecurity {
  is_honeypot: string; // 'yes' | 'no' | '' (SOL has no honeypot concept)
  open_source: string; // 'yes' | 'no' | 'unknown'
  owner_renounced: string;
  renounced_mint: boolean;
  renamed_freeze_account: boolean;
  buy_tax: number;
  sell_tax: number;
  top_10_holder_rate: number;
  dev_team_hold_rate: number;
  creator_balance_rate: number;
  creator_token_status: string; // 'creator_hold' | 'creator_close'
  suspected_insider_hold_rate: number;
  rug_ratio: number;
  is_wash_trading: boolean;
  rat_trader_amount_rate: number;
  bundler_trader_amount_rate: number;
  sniper_count: number;
  burn_status: string;
  bot_degen_rate: number;
}

export interface GmgnTokenPool {
  address: string;
  base_address: string;
  quote_address: string;
  exchange: string;
  liquidity: number;
  base_reserve: number;
  quote_reserve: number;
  price: number;
  creation_timestamp: number;
}

export interface GmgnTopHolder {
  address: string;
  wallet_tag_v2: string;
  balance: number;
  amount_percentage: number;
  usd_value: number;
  buy_volume_cur: number;
  sell_volume_cur: number;
  buy_amount_cur: number;
  sell_amount_cur: number;
  profit: number;
  unrealized_profit: number;
  avg_cost: number;
  realized_profit: number;
  tags: string[];
  maker_token_tags: string[];
  twitter_username: string;
  name: string;
  is_on_curve: boolean;
  start_holding_at: number;
  last_active_timestamp: number;
}

export interface GmgnTopTrader {
  address: string;
  wallet_tag_v2: string;
  balance: number;
  amount_percentage: number;
  usd_value: number;
  buy_volume_cur: number;
  sell_volume_cur: number;
  profit: number;
  unrealized_profit: number;
  avg_cost: number;
  realized_profit: number;
  tags: string[];
  twitter_username: string;
  name: string;
}

export interface GmgnTrendingToken {
  address: string;
  symbol: string;
  name: string;
  logo: string;
  chain: string;
  price: number;
  market_cap: number;
  liquidity: number;
  volume: number;
  history_highest_market_cap: number;
  price_change_percent: number;
  price_change_percent1m: number;
  price_change_percent5m: number;
  price_change_percent1h: number;
  swaps: number;
  buys: number;
  sells: number;
  holder_count: number;
  hot_level: number;
  rug_ratio: number;
  smart_degen_count: number;
  renowned_count: number;
  launchpad_platform: string;
  exchange: string;
  creation_timestamp: number;
  open_timestamp: number;
  is_wash_trading: boolean;
  top_10_holder_rate: number;
  creator_token_status: string;
  twitter_username: string;
  website: string;
  telegram: string;
}

export interface GmgnKline {
  time: number;
  open: string;
  close: string;
  high: string;
  low: string;
  volume: string;
  amount: string;
}

// ---- Auth helpers ----

function buildAuthQuery() {
  return {
    timestamp: Math.floor(Date.now() / 1000),
    client_id: crypto.randomUUID(),
  };
}

function buildUrl(base: string, query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined) {
      params.set(k, String(v));
    }
  }
  return `${base}?${params.toString()}`;
}

// ---- API client ----

// Global rate limiter: max 1 GMGN request per second
let lastGmgnRequestTime = 0;
const GMGN_MIN_INTERVAL = 1000; // 1 second

function waitForRateLimit(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastGmgnRequestTime;
  const wait = Math.max(0, GMGN_MIN_INTERVAL - elapsed);
  lastGmgnRequestTime = now + wait;
  return wait > 0 ? new Promise((r) => setTimeout(r, wait)) : Promise.resolve();
}

async function apiRequest<T>(
  method: 'GET' | 'POST',
  path: string,
  apiKey: string,
  query: Record<string, string | number | undefined> = {},
  body: unknown = null,
  retries = 3,
): Promise<T> {
  const { timestamp, client_id } = buildAuthQuery();
  const fullQuery = { ...query, timestamp, client_id };
  const url = buildUrl(`${GMGN_HOST}${path}`, fullQuery);
  const headers: Record<string, string> = {
    'X-APIKEY': apiKey,
    'Content-Type': 'application/json',
  };

  for (let attempt = 0; attempt < retries; attempt++) {
    await waitForRateLimit();
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 429) {
      if (attempt < retries - 1) {
        const delay = (attempt + 1) * 1500;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw new Error('请求过于频繁，请稍后再试（GMGN API 限流）');
    }

    if (!res.ok) {
      throw new Error(`GMGN API error: HTTP ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    if (json.code !== 0) {
      throw new Error(`GMGN API error: code=${json.code} message=${json.message ?? json.error ?? 'unknown'}`);
    }

    return json.data as T;
  }
  throw new Error('GMGN API 请求失败，请稍后重试');
}

// ---- Public API ----

export async function getGmgnApiKey(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get([API_KEY_STORAGE], (result) => {
      resolve(result[API_KEY_STORAGE] || null);
    });
  });
}

export async function setGmgnApiKey(key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [API_KEY_STORAGE]: key }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

export async function getTokenInfo(chain: string, address: string): Promise<GmgnTokenInfo> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnTokenInfo>('GET', '/v1/token/info', apiKey, { chain, address });
}

export async function checkAddressExists(chain: string, address: string): Promise<boolean> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  try {
    await apiRequest<GmgnTokenInfo>('GET', '/v1/token/info', apiKey, { chain, address });
    return true;
  } catch (err: any) {
    // If error indicates token not found, return false
    const msg = err?.message || '';
    if (msg.includes('not found') || msg.includes('not exist') || msg.includes('404') || msg.includes('400')) {
      return false;
    }
    // Other errors (network, auth) — rethrow so UI can show error
    throw err;
  }
}

export async function getTokenSecurity(chain: string, address: string): Promise<GmgnTokenSecurity> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnTokenSecurity>('GET', '/v1/token/security', apiKey, { chain, address });
}

export async function getTokenPoolInfo(chain: string, address: string): Promise<GmgnTokenPool> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnTokenPool>('GET', '/v1/token/pool_info', apiKey, { chain, address });
}

export async function getTokenTopHolders(
  chain: string,
  address: string,
  limit = 20,
): Promise<{ list: GmgnTopHolder[] }> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<{ list: GmgnTopHolder[] }>('GET', '/v1/market/token_top_holders', apiKey, {
    chain,
    address,
    limit,
    order_by: 'amount_percentage',
    direction: 'desc',
  });
}

export async function getTokenTopTraders(
  chain: string,
  address: string,
  limit = 20,
): Promise<{ list: GmgnTopTrader[] }> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<{ list: GmgnTopTrader[] }>('GET', '/v1/market/token_top_traders', apiKey, {
    chain,
    address,
    limit,
    order_by: 'profit',
    direction: 'desc',
  });
}

export interface GmgnWalletHolding {
  token: {
    address: string;
    symbol: string;
    name: string;
    price: number;
  };
  balance: number;
  usd_value: number;
  cost: number;
  realized_profit: number;
  unrealized_profit: number;
  total_profit: number;
  profit_change: number;
  avg_cost: number;
  buy_tx_count: number;
  sell_tx_count: number;
  last_active_timestamp: number;
}

export interface GmgnWalletActivity {
  transaction_hash: string;
  event_type: 'buy' | 'sell' ;
  token: { address: string; symbol: string };
  token_amount: number;
  cost_usd: number;
  price: number;
  timestamp: number;
  next: string;
}

export interface GmgnWalletStats {
  realized_profit: number;
  unrealized_profit: number;
  winrate: number;
  total_cost: number;
  buy_count: number;
  sell_count: number;
  pnl: number;
}

export interface GmgnSmartMoneyWallet {
  address: string;
  name?: string;
  twitter_username?: string;
  avatar?: string;
  tags?: string[];
  chain?: string;
  realized_profit?: number;
  unrealized_profit?: number;
  total_profit?: number;
  winrate?: number;
  total_cost?: number;
  buy_count?: number;
  sell_count?: number;
  pnl?: number;
  // Additional fields from GMGN API
  wallet_tag_v2?: string;
  balance?: number;
  usd_value?: number;
  buy_volume_cur?: number;
  sell_volume_cur?: number;
  profit?: number;
  avg_cost?: number;
  realized_profit_24h?: number;
  realized_profit_7d?: number;
  realized_profit_30d?: number;
}

export interface GmgnSmartMoneyListResponse {
  list: GmgnSmartMoneyWallet[];
  has_next: boolean;
  next: string; // cursor for next page
}

// Get smart money wallets list using top traders from trending tokens
// Supports pagination: each "page" fetches traders from a batch of trending tokens
export async function getSmartMoneyWallets(
  chain: string = 'sol',
  limit: number = 40,
  cursor?: string,
  orderBy: string = 'pnl',
  direction: 'asc' | 'desc' = 'desc',
): Promise<GmgnSmartMoneyListResponse> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');

  // Parse cursor to determine which batch of trending tokens to use
  // cursor format: "tokenBatch:N" where N is the starting index in trending tokens
  const tokenBatchStart = cursor ? parseInt(cursor.split(':')[1] || '0', 10) : 0;
  const batchSize = 3; // fetch traders from 3 tokens per page

  // Get trending tokens
  const trendingResult = await apiRequest<any>('GET', '/v1/market/rank', apiKey, {
    chain,
    limit: 30, // get enough tokens for multiple pages
    interval: '24h',
    order_by: 'volume',
    direction: 'desc',
  });
  const allTokens = trendingResult.data?.rank || trendingResult.rank || [];
  const tokenBatch = allTokens.slice(tokenBatchStart, tokenBatchStart + batchSize);

  // Collect top traders from this batch of tokens
  const walletsMap = new Map<string, GmgnSmartMoneyWallet>();

  for (const token of tokenBatch) {
    try {
      const tradersResult = await apiRequest<{ list: any[] }>('GET', '/v1/market/token_top_traders', apiKey, {
        chain,
        address: token.address,
        limit: 40,
        order_by: 'profit',
        direction: 'desc',
      });

      for (const t of tradersResult.list || []) {
        if (walletsMap.has(t.address)) continue;
        walletsMap.set(t.address, {
          address: t.address,
          name: t.name || t.twitter_username || null,
          twitter_username: t.twitter_username || null,
          avatar: t.avatar || null,
          tags: t.tags || [],
          chain,
          realized_profit: Number(t.realized_profit) || 0,
          unrealized_profit: Number(t.unrealized_profit) || 0,
          total_profit: Number(t.profit) || 0,
          winrate: 0,
          total_cost: Number(t.total_cost) || 0,
          buy_count: Number(t.buy_tx_count_cur) || 0,
          sell_count: Number(t.sell_tx_count_cur) || 0,
          pnl: Number(t.realized_pnl) || 0,
          wallet_tag_v2: t.wallet_tag_v2 || null,
          balance: Number(t.balance) || 0,
          usd_value: Number(t.usd_value) || 0,
          buy_volume_cur: Number(t.buy_volume_cur) || 0,
          sell_volume_cur: Number(t.sell_volume_cur) || 0,
          profit: Number(t.profit) || 0,
          avg_cost: Number(t.avg_cost) || 0,
          last_active_timestamp: t.last_active_timestamp || 0,
        });
      }
    } catch (e) {
      // Continue with next token
    }
  }

  // Sort by realized_profit desc, take limit
  const list = Array.from(walletsMap.values())
    .sort((a, b) => (b.realized_profit || 0) - (a.realized_profit || 0))
    .slice(0, limit);

  const nextBatchStart = tokenBatchStart + batchSize;
  const hasNext = nextBatchStart < allTokens.length;

  return {
    list,
    has_next: hasNext,
    next: hasNext ? `tokenBatch:${nextBatchStart}` : '',
  };
}

// Get wallet detailed info
export async function getWalletInfo(
  chain: string,
  walletAddress: string,
): Promise<GmgnSmartMoneyWallet> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnSmartMoneyWallet>('GET', '/v1/user/wallet_info', apiKey, {
    chain,
    wallet_address: walletAddress,
  });
}

export async function getWalletHoldings(chain: string, walletAddress: string): Promise<{ holdings: GmgnWalletHolding[] }> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<{ holdings: GmgnWalletHolding[] }>('GET', '/v1/user/wallet_holdings', apiKey, {
    chain,
    wallet_address: walletAddress,
    limit: 20,
  });
}

export async function getWalletActivity(
  chain: string,
  walletAddress: string,
  limit = 20,
): Promise<{ activities: GmgnWalletActivity[]; next: string }> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<{ activities: GmgnWalletActivity[]; next: string }>('GET', '/v1/user/wallet_activity', apiKey, {
    chain,
    wallet_address: walletAddress,
    limit,
  });
}

export async function getWalletStats(
  chain: string,
  walletAddress: string,
  period = '7d',
): Promise<GmgnWalletStats> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnWalletStats>('GET', '/v1/user/wallet_stats', apiKey, {
    chain,
    wallet_address: walletAddress,
    period,
  });
}

export async function getTokenKline(
  chain: string,
  address: string,
  resolution: '1m' | '5m' | '15m' | '1h' | '4h' | '1d',
  from?: number,
  to?: number,
): Promise<{ list: GmgnKline[] }> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  return apiRequest<GmgnKline[] & { list: GmgnKline[] }>('GET', '/v1/market/token_kline', apiKey, {
    chain,
    address,
    resolution,
    from,
    to,
  }) as Promise<{ list: GmgnKline[] }>;
}

export async function getTrendingTokens(
  chain: string,
  interval: '1m' | '5m' | '1h' | '6h' | '24h' = '5m',
  orderBy: string = 'change5m',
  limit: number = 100,
  marketCapRange: { min?: number; max?: number } = {},
): Promise<GmgnTrendingToken[]> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  const result = await apiRequest<any>('GET', '/v1/market/rank', apiKey, {
    chain,
    interval,
    order_by: orderBy,
    direction: 'desc',
    limit,
    min_marketcap: marketCapRange.min,
    max_marketcap: marketCapRange.max,
  });
  // API nests data: { code, data: { rank: [...] } }
  const inner = result.data ?? result;
  return (inner.rank || []) as GmgnTrendingToken[];
}

/**
 * Search for a token by symbol using GMGN's trending/rank API.
 * Used as fallback when BYDFi search returns nothing.
 */
export async function gmgnSearchTokenBySymbol(
  symbol: string,
): Promise<BydfTokenSearchResult | null> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) return null;

  const normalizedSymbol = symbol.toUpperCase();
  // Try both solana and bsc chains
  for (const gmgnChain of ['sol', 'bsc'] as const) {
    try {
      const result = await apiRequest<any>('GET', '/v1/market/rank', apiKey, {
        chain: gmgnChain,
        interval: '24h',
        order_by: 'volume',
        direction: 'desc',
        limit: 200,
      });
      const inner = result.data ?? result;
      const list: GmgnTrendingToken[] = inner.rank || [];
      const found = list.find(
        (t) => t.symbol.toUpperCase() === normalizedSymbol,
      );
      if (found) {
        const toBydf = (chain: string): string =>
          chain === 'sol' ? 'solana' : 'bsc';
        return {
          network: toBydf(gmgnChain),
          networkSymbol: gmgnChain === 'sol' ? 'SOL' : 'BNB',
          address: found.address,
          symbol: found.symbol,
          name: found.name,
          logo: found.logo || '',
          price: String(found.price),
          m5Percentage: String(found.price_change_percent5m ?? 0),
          h1Percentage: String(found.price_change_percent1h ?? 0),
          h6Percentage: String(found.price_change_percent1h ?? 0),
          h24Percentage: String(found.price_change_percent ?? 0),
          poolFdvUsd: String(found.market_cap ?? 0),
          liquidityUsd: found.liquidity ?? 0,
          holderCount: found.holder_count ?? 0,
        };
      }
    } catch {
      // continue to next chain
    }
  }
  return null;
}

// ---- Score calculation ----

export function calculateAiScore(security: GmgnTokenSecurity, info: GmgnTokenInfo): number {
  let score = 50; // base

  // Rug ratio: lower is better (< 0.1 = +15, 0.1-0.3 = +5, > 0.3 = -15)
  if (security.rug_ratio < 0.1) score += 15;
  else if (security.rug_ratio <= 0.3) score += 5;
  else score -= 15;

  // Top 10 holder rate: lower is better
  if (security.top_10_holder_rate < 0.2) score += 12;
  else if (security.top_10_holder_rate < 0.5) score += 5;
  else if (security.top_10_holder_rate > 0.6) score -= 12;

  // Smart money presence
  const smartWallets = info.wallet_tags_stat.smart_wallets;
  if (smartWallets >= 5) score += 10;
  else if (smartWallets >= 3) score += 7;
  else if (smartWallets >= 1) score += 3;
  else score -= 5;

  // Renowned wallets
  const renownedWallets = info.wallet_tags_stat.renowned_wallets;
  if (renownedWallets >= 2) score += 5;
  else if (renownedWallets >= 1) score += 3;

  // Contract safety
  if (security.open_source === 'yes') score += 5;
  else score -= 8;

  if (security.owner_renounced === 'yes') score += 5;
  else if (security.owner_renounced === 'no') score -= 5;

  // No honeypot
  if (security.is_honeypot === 'no' || !security.is_honeypot) score += 5;
  else if (security.is_honeypot === 'yes') score -= 20;

  // Tax: 0 is best
  if (security.buy_tax === 0 && security.sell_tax === 0) score += 5;
  else if (security.buy_tax <= 0.05 && security.sell_tax <= 0.05) score += 2;
  else score -= 5;

  // Liquidity
  if (info.liquidity > 100000) score += 5;
  else if (info.liquidity < 10000) score -= 5;

  // Dev has sold (creator_close is good - no future sell pressure)
  if (security.creator_token_status === 'creator_close') score += 3;
  else if (security.creator_token_status === 'creator_hold') score -= 3;

  // Wash trading
  if (security.is_wash_trading) score -= 8;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function getRecommendation(score: number): 'buy' | 'watch' | 'avoid' {
  if (score >= 70) return 'buy';
  if (score >= 45) return 'watch';
  return 'avoid';
}

export function getAiSummary(
  score: number,
  security: GmgnTokenSecurity,
  info: GmgnTokenInfo,
): string {
  const parts: string[] = [];

  if (security.is_honeypot === 'yes') {
    return '检测到该代币为貔貅合约（honeypot），禁止买入。';
  }

  if (security.rug_ratio > 0.3) {
    parts.push(`Rug风险指数偏高（${(security.rug_ratio * 100).toFixed(0)}%），存在较大风险。`);
  }

  if (security.top_10_holder_rate > 0.5) {
    parts.push(`前10持仓占比偏高（${(security.top_10_holder_rate * 100).toFixed(0)}%），庄家控盘风险较大。`);
  } else if (security.top_10_holder_rate < 0.2) {
    parts.push('持仓分布较为分散，筹码健康。');
  }

  if (info.liquidity > 100000) {
    parts.push(`流动性充足（$${info.liquidity.toLocaleString()}），交易滑点可控。`);
  } else if (info.liquidity < 10000) {
    parts.push(`流动性较低（$${info.liquidity.toLocaleString()}），大额交易需注意滑点。`);
  }

  if (info.wallet_tags_stat.smart_wallets >= 3) {
    parts.push(`有${info.wallet_tags_stat.smart_wallets}个聪明钱地址建仓，机构关注度高。`);
  }

  if (security.creator_token_status === 'creator_close') {
    parts.push('团队/creator已出货，后续抛压较小。');
  } else if (security.creator_token_status === 'creator_hold') {
    parts.push('团队仍持有代币，需关注后续动向。');
  }

  if (security.open_source === 'yes') {
    parts.push('合约已开源验证。');
  }

  if (parts.length === 0) {
    parts.push('数据获取不完整，建议进一步人工核实。');
  }

  return parts.join(' ');
}

// ---- BYDF public API (no API key needed) ----

const BYDF_HOST = 'https://www.bydfi.com/api/web3/public';

// Cache for wallet search results to avoid repeated API calls
const walletSearchCache = new Map<string, boolean>();
let lastWalletSearchTime = 0;
const WALLET_SEARCH_MIN_INTERVAL = 1000;

function waitForWalletSearchRateLimit(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastWalletSearchTime;
  const wait = Math.max(0, WALLET_SEARCH_MIN_INTERVAL - elapsed);
  lastWalletSearchTime = now + wait;
  return wait > 0 ? new Promise((r) => setTimeout(r, wait)) : Promise.resolve();
}

export interface BydfTokenSearchResult {
  network: string;
  networkSymbol: string;
  address: string;
  symbol: string;
  name: string;
  logo: string;
  price: string;
  m5Percentage: string;
  h1Percentage: string;
  h6Percentage: string;
  h24Percentage: string;
  poolFdvUsd: string;
  liquidityUsd: number;
  holderCount?: number;
}

export interface BydfKline {
  d: number; // timestamp ms
  o: number; // open
  c: number; // close
  a: number; // high
  i: number; // low
  v: number; // volume
}

export async function bydfHistoryKlines(
  network: string,
  tokenAddress: string,
  beforeTimestamp?: number,
): Promise<BydfKline[]> {
  try {
    const ts = beforeTimestamp ?? Date.now();
    const url = `https://www.bydfi.com/api/web3/public/history_klines?network=${encodeURIComponent(network)}&tokenAddress=${encodeURIComponent(tokenAddress)}&timeframe=minute&aggregate=15&beforeTimestamp=${ts}&limit=200&mode=price`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data?.outer_kline ?? []) as BydfKline[];
  } catch {
    return [];
  }
}

export async function bydfTokenHolderCount(
  network: string,
  tokenAddress: string,
): Promise<number> {
  try {
    const url = `https://www.bydfi.com/api/web3/public/token_holders?network=${encodeURIComponent(network)}&tokenAddress=${encodeURIComponent(tokenAddress)}&limit=1`;
    const res = await fetch(url);
    if (!res.ok) return 0;
    const json = await res.json();
    return parseInt(json.data?.addressCount ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export async function bydfTokenSearch(query: string): Promise<boolean> {
  try {
    const res = await fetch(`${BYDF_HOST}/token_search?query=${encodeURIComponent(query)}`);
    if (!res.ok) return false;
    const json = await res.json();
    if (!json?.data) return false;
    return Array.isArray(json.data) ? json.data.length > 0 : !!json.data;
  } catch {
    return false;
  }
}

// Cache for token search results (symbol → first result)
const tokenSearchCache = new Map<string, BydfTokenSearchResult | null>();
let lastTokenSearchTime = 0;
const TOKEN_SEARCH_MIN_INTERVAL = 500;

export async function bydfTokenSearchFull(query: string): Promise<BydfTokenSearchResult | null> {
  const key = query.toUpperCase();
  console.log('[tokenTooltip] bydfTokenSearchFull query:', query, 'cache hit:', tokenSearchCache.has(key));
  if (tokenSearchCache.has(key)) {
    return tokenSearchCache.get(key)!;
  }
  try {
    const now = Date.now();
    const elapsed = now - lastTokenSearchTime;
    const wait = Math.max(0, TOKEN_SEARCH_MIN_INTERVAL - elapsed);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastTokenSearchTime = Date.now();

    const url = `${BYDF_HOST}/token_search?query=${encodeURIComponent(query)}`;
    console.log('[tokenTooltip] fetching:', url);
    const res = await fetch(url);
    console.log('[tokenTooltip] response status:', res.status, 'ok:', res.ok);
    if (!res.ok) {
      tokenSearchCache.set(key, null);
      return null;
    }
    const json = await res.json();
    console.log('[tokenTooltip] json.code:', json.code, 'data length:', json.data?.length, 'isArray:', Array.isArray(json.data));
    if (!json?.data || !Array.isArray(json.data) || json.data.length === 0) {
      tokenSearchCache.set(key, null);
      return null;
    }
    // Return the first (most relevant) result
    const result = json.data[0] as BydfTokenSearchResult;
    console.log('[tokenTooltip] result symbol:', result.symbol, 'address:', result.address);
    tokenSearchCache.set(key, result);
    return result;
  } catch (err) {
    console.error('[tokenTooltip] bydfTokenSearchFull error:', err);
    tokenSearchCache.set(key, null);
    return null;
  }
}

export async function bydfWalletSearch(query: string): Promise<boolean> {
  if (walletSearchCache.has(query)) {
    return walletSearchCache.get(query)!;
  }
  try {
    await waitForWalletSearchRateLimit();
    const res = await fetch(`${BYDF_HOST}/kol/wallet_search?query=${encodeURIComponent(query)}`);
    if (!res.ok) return false;
    const json = await res.json();
    const hasData = json?.data && Array.isArray(json.data) ? json.data.length > 0 : false;
    walletSearchCache.set(query, hasData);
    return hasData;
  } catch {
    return false;
  }
}

export function getRiskLevel(
  security: GmgnTokenSecurity,
  top10HoldingPct: number,
): 'high' | 'medium' | 'low' {
  let riskScore = 0;

  if (security.is_honeypot === 'yes') return 'high';
  if (security.rug_ratio > 0.3) riskScore += 3;
  else if (security.rug_ratio > 0.1) riskScore += 1;

  if (top10HoldingPct > 60) riskScore += 2;
  else if (top10HoldingPct > 40) riskScore += 1;

  if (security.creator_token_status === 'creator_hold') riskScore += 1;
  if (security.is_wash_trading) riskScore += 1;
  if (security.buy_tax > 0.1 || security.sell_tax > 0.1) riskScore += 2;
  else if (security.buy_tax > 0 || security.sell_tax > 0) riskScore += 1;

  if (security.open_source === 'no') riskScore += 1;
  if (security.owner_renounced === 'no') riskScore += 1;

  if (riskScore >= 4) return 'high';
  if (riskScore >= 2) return 'medium';
  return 'low';
}
