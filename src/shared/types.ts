export type Chain = 'solana' | 'bsc';

export type FavoriteType = 'token' | 'smart_money';

export interface FavoriteToken {
  address: string;
  chain: Chain;
  name: string;
  symbol: string;
  favoritedAt: number; // timestamp ms
  type: FavoriteType; // 'token' or 'smart_money'
  notificationsEnabled?: boolean; // for smart money only
}

// Smart Money (Wallet) types
export interface SmartMoneyWallet {
  address: string;
  name?: string;
  twitter_username?: string;
  avatar?: string;
  tags: string[]; // e.g., ['smart_degen', 'whale', 'kol']
  chain: Chain;
  // Stats
  realized_profit: number;
  unrealized_profit: number;
  total_profit: number;
  winrate: number;
  total_cost: number;
  buy_count: number;
  sell_count: number;
  pnl: number;
  // Activity tracking for notifications
  lastActivityTimestamp?: number;
  lastCheckedAt?: number;
}

export interface SmartMoneyActivity {
  transaction_hash: string;
  type: 'buy' | 'sell' | 'add' | 'remove' | 'transfer';
  token: { address: string; symbol: string; name?: string; price?: number };
  token_amount: number;
  cost_usd: number;
  price: number;
  timestamp: number;
  chain: Chain;
}

export interface TokenInfo {
  name: string;
  symbol: string;
  address: string;
  chain: Chain;
}

export interface OnchainData {
  price_usd: number;
  price_change_1h: number;
  price_change_24h: number;
  market_cap: number;
  fdv: number;
  liquidity_usd: number;
  volume_24h: number;
  buy_volume_24h: number;
  sell_volume_24h: number;
  top10_holding_pct: number;
  dex_name: string;
  pair_address: string;
  contract_verified: boolean;
  audit_info: string | null;
  created_at: string;
}

export interface DimensionScore {
  name: string;
  key: string;
  score: number;
}

export interface AiAnalysis {
  score: number;
  recommendation: 'buy' | 'watch' | 'avoid';
  summary: string;
  dimension_scores: {
    liquidity: number;
    community: number;
    holder_health: number;
    momentum: number;
  };
  analyzed_at: string;
}

export interface RiskItem {
  dimension: string;
  label: string;
  level: 'high' | 'medium' | 'low';
  description: string;
}

export interface RiskAnalysis {
  overall: 'high' | 'medium' | 'low';
  honeypot: 'high' | 'medium' | 'low';
  whale_control: 'high' | 'medium' | 'low';
  liquidity_risk: 'high' | 'medium' | 'low';
  bot_ratio: 'high' | 'medium' | 'low';
  whale_movement: 'yes' | 'no' | 'monitoring';
  is_new_token: boolean;
}

export interface HolderInfo {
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
  maker_token_tags: string[];
  twitter_username: string;
  name: string;
}

export interface TraderInfo {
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

export interface ApiResponse {
  token: TokenInfo;
  onchain: OnchainData;
  ai: AiAnalysis;
  risk: RiskAnalysis;
  holders: HolderInfo[];
  traders: TraderInfo[];
}
