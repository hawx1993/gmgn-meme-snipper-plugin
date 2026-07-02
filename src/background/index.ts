import type { ApiResponse, HolderInfo, TraderInfo } from '../shared/types';
import type { Chain } from '../shared/types';
import {
  getTokenInfo,
  getTokenSecurity,
  getTokenTopHolders,
  getTokenTopTraders,
  calculateAiScore,
  getRecommendation,
  getAiSummary,
  getRiskLevel,
  getGmgnApiKey,
  checkAddressExists,
  bydfTokenSearch,
  bydfWalletSearch,
  bydfTokenSearchFull,
  getTrendingTokens,
  getWalletActivity,
  gmgnSearchTokenBySymbol,
} from '../shared/gmgn';
import { toGmgnChain, STORAGE_KEYS } from '../shared/constants';

// Handle smart money badge update requests from panel
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'SET_BADGE') {
    const { count } = message.payload;
    if (count > 0) {
      chrome.action.setBadgeText({ text: String(count) });
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === 'CHECK_SMART_MONEY_UPDATES') {
    (async () => {
      try {
        const result = await chrome.storage.local.get([STORAGE_KEYS.smartMoneyNotifications, STORAGE_KEYS.smartMoneyLastChecked]);
        const notificationWallets: string[] = result[STORAGE_KEYS.smartMoneyNotifications] || [];
        const lastChecked: Record<string, number> = result[STORAGE_KEYS.smartMoneyLastChecked] || {};

        if (notificationWallets.length === 0) {
          sendResponse({ count: 0 });
          return;
        }

        const now = Date.now();
        let walletsWithUpdates = 0;
        const newLastChecked = { ...lastChecked };

        for (const walletAddress of notificationWallets) {
          try {
            const activityResult = await getWalletActivity('sol', walletAddress, 5);
            const activities = activityResult.activities || [];
            const lastCheckTime = lastChecked[walletAddress] || now - 3600000;

            const hasNewActivity = activities.some((a: any) => Number(a.timestamp) * 1000 > lastCheckTime);
            if (hasNewActivity) {
              walletsWithUpdates++;
            }
            newLastChecked[walletAddress] = now;
          } catch (e) {
            // Ignore errors for individual wallets
          }
        }

        // Update badge
        if (walletsWithUpdates > 0) {
          chrome.action.setBadgeText({ text: String(walletsWithUpdates) });
          chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
        } else {
          chrome.action.setBadgeText({ text: '' });
        }

        await chrome.storage.local.set({ [STORAGE_KEYS.smartMoneyLastChecked]: newLastChecked });
        sendResponse({ count: walletsWithUpdates });
      } catch (e: any) {
        sendResponse({ count: 0, error: e.message });
      }
    })();
    return true; // async response
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'ANALYZE_TOKEN') {
    const { address, chain } = message.payload;
    analyzeToken(address, chain)
      .then((data) => sendResponse(data))
      .catch((err) => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === 'OPEN_SIDE_PANEL') {
    const payload = message.payload || {};
    // Open panel FIRST to preserve user gesture chain
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.sidePanel.open({ tabId: tabs[0].id });
      }
    });
    // Then write storage asynchronously
    const store: Record<string, any> = {};
    if (payload.address) store[STORAGE_KEYS.address] = payload.address;
    if (payload.chain) store[STORAGE_KEYS.chain] = payload.chain;
    if (payload.openPanel) store[STORAGE_KEYS.openPanel] = payload.openPanel;
    if (payload.detectionMode) store[STORAGE_KEYS.detectionMode] = payload.detectionMode;
    if (Object.keys(store).length > 0) {
      chrome.storage.session.set(store);
    }
    return false;
  }

  if (message.type === 'GET_API_KEY_STATUS') {
    getGmgnApiKey().then((key) => {
      sendResponse({ configured: !!key });
    });
    return true;
  }

  if (message.type === 'CHECK_ADDRESS_EXISTS') {
    const { address, chain } = message.payload;
    const gmgnChain = toGmgnChain(chain as any);
    checkAddressExists(gmgnChain, address)
      .then((exists) => sendResponse({ exists }))
      .catch((err) => sendResponse({ exists: false, error: err.message }));
    return true;
  }

  if (message.type === 'CHECK_BYDF_ADDRESS') {
    const { address } = message.payload;
    Promise.all([bydfTokenSearch(address), bydfWalletSearch(address)])
      .then(([isToken, isWallet]) => {
        let mode: 'token' | 'smart_money' | 'wallet' = 'wallet';
        if (isToken) mode = 'token';
        else if (isWallet) mode = 'smart_money';
        sendResponse({ mode });
      })
      .catch(() => sendResponse({ mode: 'wallet' as const }));
    return true;
  }

  if (message.type === 'GET_TRENDING_TOKENS') {
    const { chain, marketCapMin, marketCapMax } = message.payload;
    const gmgnChain = toGmgnChain(chain as any);
    getTrendingTokens(gmgnChain, '5m', 'change5m', 100, {
      min: marketCapMin,
      max: marketCapMax,
    })
      .then((tokens) => sendResponse({ tokens }))
      .catch((err) => sendResponse({ tokens: [], error: err.message }));
    return true;
  }

  if (message.type === 'BYDF_TOKEN_SEARCH_FULL') {
    const { query } = message.payload;
    console.log('[background] BYDF_TOKEN_SEARCH_FULL query:', query);
    bydfTokenSearchFull(query)
      .then(async (result) => {
        console.log('[background] bydfTokenSearchFull result:', result?.symbol, result?.address, 'network:', result?.network);
        // Fallback: if BYDFi doesn't find it, try GMGN trending search
        if (!result) {
          const gmgnResult = await gmgnSearchTokenBySymbol(query);
          console.log('[background] GMGN fallback result:', gmgnResult?.symbol, gmgnResult?.address);
          sendResponse({ result: gmgnResult });
        } else {
          sendResponse({ result });
        }
      })
      .catch((err) => {
        console.error('[background] BYDF_TOKEN_SEARCH_FULL error:', err);
        sendResponse({ result: null });
      });
    return true;
  }

  return false;
});

async function analyzeToken(address: string, chain: string): Promise<ApiResponse> {
  const apiKey = await getGmgnApiKey();
  if (!apiKey) {
    throw new Error('GMGN_API_KEY_NOT_CONFIGURED');
  }

  // Fetch all data in parallel (GMGN uses 'sol', not 'solana')
  const gmgnChain = toGmgnChain(chain as any);
  const [info, security, holdersResult, tradersResult] = await Promise.allSettled([
    getTokenInfo(gmgnChain, address),
    getTokenSecurity(gmgnChain, address),
    getTokenTopHolders(gmgnChain, address, 20),
    getTokenTopTraders(gmgnChain, address, 20),
  ]);

  // Handle token info
  if (info.status === 'rejected') throw new Error(`获取代币信息失败: ${info.reason?.message}`);
  const tokenInfo = info.value;

  // Handle security
  if (security.status === 'rejected') throw new Error(`获取安全信息失败: ${security.reason?.message}`);
  const tokenSecurity = security.value;

  // Handle holders & traders
  const rawHolders = holdersResult.status === 'fulfilled' ? holdersResult.value.list : [];
  const rawTraders = tradersResult.status === 'fulfilled' ? tradersResult.value.list : [];

  // Map to typed arrays
  const holders: HolderInfo[] = rawHolders.map((h: any) => ({
    address: h.address,
    wallet_tag_v2: h.wallet_tag_v2,
    balance: typeof h.balance === 'string' ? parseFloat(h.balance) : h.balance,
    amount_percentage: typeof h.amount_percentage === 'string' ? parseFloat(h.amount_percentage) : h.amount_percentage,
    usd_value: typeof h.usd_value === 'string' ? parseFloat(h.usd_value) : h.usd_value,
    buy_volume_cur: typeof h.buy_volume_cur === 'string' ? parseFloat(h.buy_volume_cur) : h.buy_volume_cur,
    sell_volume_cur: typeof h.sell_volume_cur === 'string' ? parseFloat(h.sell_volume_cur) : h.sell_volume_cur,
    profit: typeof h.profit === 'string' ? parseFloat(h.profit) : h.profit,
    unrealized_profit: typeof h.unrealized_profit === 'string' ? parseFloat(h.unrealized_profit) : h.unrealized_profit,
    avg_cost: typeof h.avg_cost === 'string' ? parseFloat(h.avg_cost) : h.avg_cost,
    realized_profit: typeof h.realized_profit === 'string' ? parseFloat(h.realized_profit) : h.realized_profit,
    tags: h.tags || [],
    maker_token_tags: h.maker_token_tags || [],
    twitter_username: h.twitter_username || '',
    name: h.name || shortAddr(h.address),
  }));

  const traders: TraderInfo[] = rawTraders.map((t: any) => ({
    address: t.address,
    wallet_tag_v2: t.wallet_tag_v2,
    balance: typeof t.balance === 'string' ? parseFloat(t.balance) : t.balance,
    amount_percentage: typeof t.amount_percentage === 'string' ? parseFloat(t.amount_percentage) : t.amount_percentage,
    usd_value: typeof t.usd_value === 'string' ? parseFloat(t.usd_value) : t.usd_value,
    buy_volume_cur: typeof t.buy_volume_cur === 'string' ? parseFloat(t.buy_volume_cur) : t.buy_volume_cur,
    sell_volume_cur: typeof t.sell_volume_cur === 'string' ? parseFloat(t.sell_volume_cur) : t.sell_volume_cur,
    profit: typeof t.profit === 'string' ? parseFloat(t.profit) : t.profit,
    unrealized_profit: typeof t.unrealized_profit === 'string' ? parseFloat(t.unrealized_profit) : t.unrealized_profit,
    avg_cost: typeof t.avg_cost === 'string' ? parseFloat(t.avg_cost) : t.avg_cost,
    realized_profit: typeof t.realized_profit === 'string' ? parseFloat(t.realized_profit) : t.realized_profit,
    tags: t.tags || [],
    twitter_username: t.twitter_username || '',
    name: t.name || shortAddr(t.address),
  }));

  // Calculate top 10 holder percentage
  const top10Holders = holders.slice(0, 10);
  const top10HoldingPct = top10Holders.reduce((sum, h) => sum + h.amount_percentage * 100, 0);

  // Calculate AI score
  const aiScore = calculateAiScore(tokenSecurity, tokenInfo);
  const recommendation = getRecommendation(aiScore);
  const aiSummary = getAiSummary(aiScore, tokenSecurity, tokenInfo);

  // Calculate buy/sell volume from holders
  const totalBuyVolume = holders.reduce((sum, h) => sum + h.buy_volume_cur, 0);
  const totalSellVolume = holders.reduce((sum, h) => sum + h.sell_volume_cur, 0);

  // Map GMGN data to our ApiResponse format
  const marketCap = tokenInfo.price * tokenInfo.circulating_supply;
  const overallRisk = getRiskLevel(tokenSecurity, top10HoldingPct);

  return {
    token: {
      name: tokenInfo.name,
      symbol: tokenInfo.symbol,
      address: tokenInfo.address,
      chain: chain as Chain,
    },
    onchain: {
      price_usd: tokenInfo.price,
      price_change_1h: 0,
      price_change_24h: 0,
      market_cap: marketCap,
      fdv: tokenInfo.price * tokenInfo.total_supply,
      liquidity_usd: tokenInfo.liquidity,
      volume_24h: 0,
      buy_volume_24h: totalBuyVolume,
      sell_volume_24h: totalSellVolume,
      top10_holding_pct: top10HoldingPct,
      dex_name: tokenInfo.pool?.exchange || '',
      pair_address: tokenInfo.pool?.pool_address || tokenInfo.biggest_pool_address || '',
      contract_verified: tokenSecurity.open_source === 'yes',
      audit_info: null,
      created_at: tokenInfo.open_timestamp
        ? new Date(tokenInfo.open_timestamp * 1000).toISOString()
        : new Date(tokenInfo.creation_timestamp * 1000).toISOString(),
    },
    ai: {
      score: aiScore,
      recommendation,
      summary: aiSummary,
      dimension_scores: {
        liquidity:
          tokenInfo.liquidity > 100000 ? 85 : tokenInfo.liquidity > 50000 ? 70 : tokenInfo.liquidity > 10000 ? 55 : 35,
        community:
          tokenInfo.wallet_tags_stat.renowned_wallets > 0 || tokenInfo.wallet_tags_stat.smart_wallets > 0
            ? 60
            : 50,
        holder_health: Math.max(0, Math.min(100, Math.round((1 - top10HoldingPct / 100) * 100))),
        momentum:
          tokenSecurity.sniper_count > 5
            ? 75
            : tokenSecurity.sniper_count > 0
              ? 60
              : 50,
      },
      analyzed_at: new Date().toISOString(),
    },
    risk: {
      overall: overallRisk,
      honeypot:
        tokenSecurity.is_honeypot === 'yes'
          ? 'high'
          : tokenSecurity.is_honeypot === 'no' || !tokenSecurity.is_honeypot
            ? 'low'
            : 'medium',
      whale_control:
        top10HoldingPct > 60
          ? 'high'
          : top10HoldingPct > 40
            ? 'medium'
            : 'low',
      liquidity_risk:
        tokenInfo.liquidity > 100000
          ? 'low'
          : tokenInfo.liquidity > 10000
            ? 'medium'
            : 'high',
      bot_ratio: 'medium',
      whale_movement: 'no',
      is_new_token: Date.now() / 1000 - tokenInfo.creation_timestamp < 86400 * 2,
    },
    holders,
    traders,
  };
}

function shortAddr(addr: string): string {
  return addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';
}

chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });