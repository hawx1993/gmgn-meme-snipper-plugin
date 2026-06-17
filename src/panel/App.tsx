import  { useState, useEffect, useCallback,  } from 'react';
import { ApiOutlined, ExclamationCircleOutlined, Loading3QuartersOutlined } from '@ant-design/icons';
import type { Chain, ApiResponse, FavoriteToken,  } from '../shared/types';
import { STORAGE_KEYS, type DetectionMode } from '../shared/constants';
import { TokenHeader } from './components/TokenHeader';
import { TabNav } from './components/TabNav';
import { PotentialPanel } from './components/PotentialPanel';
import { OnchainPanel } from './components/OnchainPanel';
import { RiskPanel } from './components/RiskPanel';
import { WalletPanel } from './components/WalletPanel';
import { ApiKeySetup } from './components/ApiKeySetup';
import { AnomalyPanel } from './components/AnomalyPanel';
import { FavoritesPanel } from './components/FavoritesPanel';
import { SmartMoneyPanel } from './components/SmartMoneyPanel';
import { SmartMoneyDetail } from './components/SmartMoneyDetail';
import type { GmgnSmartMoneyWallet } from '../shared/gmgn';
type Tab = 'potential' | 'onchain' | 'risk' | 'anomaly' | 'favorites' | 'smart_money';

const MAX_FAVORITES = 50;

function PanelChromeStyles() {
  return (
    <style jsx global>{`
      :root {
        color-scheme: light;
        --panel-bg: #f4f7fb;
        --panel-surface: rgba(255, 255, 255, 0.92);
        --panel-surface-strong: #ffffff;
        --panel-border: rgba(15, 23, 42, 0.08);
        --panel-border-strong: rgba(15, 23, 42, 0.14);
        --panel-text: #101827;
        --panel-muted: #64748b;
        --panel-soft: #e8eef7;
        --panel-accent: #2563eb;
        --panel-accent-strong: #1d4ed8;
        --panel-accent-soft: rgba(37, 99, 235, 0.12);
        --panel-danger: #dc2626;
        --panel-danger-soft: #fff1f2;
        --panel-shadow: 0 18px 50px rgba(15, 23, 42, 0.10);
        --panel-radius: 18px;
        font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif;
      }

      * {
        box-sizing: border-box;
      }

      html,
      body,
      #root {
        width: 100%;
        min-height: 100dvh;
        margin: 0;
        background: var(--panel-bg);
        color: var(--panel-text);
      }

      body {
        overflow: hidden;
        -webkit-font-smoothing: antialiased;
        text-rendering: geometricPrecision;
      }

      button,
      input,
      select,
      textarea {
        font: inherit;
      }

      button {
        transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease, background 160ms ease;
      }

      button:active {
        transform: translateY(1px) scale(0.99);
      }

      button:focus-visible,
      input:focus-visible,
      select:focus-visible,
      textarea:focus-visible,
      [tabindex]:focus-visible {
        outline: 2px solid rgba(37, 99, 235, 0.55);
        outline-offset: 2px;
      }

      ::selection {
        background: rgba(37, 99, 235, 0.18);
      }

      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }

      ::-webkit-scrollbar-track {
        background: transparent;
      }

      ::-webkit-scrollbar-thumb {
        background: rgba(100, 116, 139, 0.28);
        border: 3px solid transparent;
        border-radius: 999px;
        background-clip: content-box;
      }

      ::-webkit-scrollbar-thumb:hover {
        background: rgba(100, 116, 139, 0.44);
        border: 3px solid transparent;
        background-clip: content-box;
      }

      @media (prefers-color-scheme: dark) {
        :root {
          color-scheme: dark;
          --panel-bg: #0b1120;
          --panel-surface: rgba(15, 23, 42, 0.88);
          --panel-surface-strong: #111827;
          --panel-border: rgba(148, 163, 184, 0.16);
          --panel-border-strong: rgba(148, 163, 184, 0.24);
          --panel-text: #e5eefb;
          --panel-muted: #94a3b8;
          --panel-soft: rgba(148, 163, 184, 0.12);
          --panel-accent: #60a5fa;
          --panel-accent-strong: #93c5fd;
          --panel-accent-soft: rgba(96, 165, 250, 0.16);
          --panel-danger: #fca5a5;
          --panel-danger-soft: rgba(127, 29, 29, 0.28);
          --panel-shadow: 0 22px 60px rgba(0, 0, 0, 0.30);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          scroll-behavior: auto !important;
          transition-duration: 0.01ms !important;
        }
      }
    `}</style>
  );
}

function PanelFrameStyles() {
  return (
    <style jsx global>{`
      .panel {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100dvh;
        min-height: 100dvh;
        overflow: hidden;
        background:
          radial-gradient(circle at 0% 0%, rgba(37, 99, 235, 0.18), transparent 34%),
          radial-gradient(circle at 100% 10%, rgba(14, 165, 233, 0.12), transparent 32%),
          linear-gradient(145deg, var(--panel-bg), var(--panel-soft));
        color: var(--panel-text);
      }

      .panel--centered {
        align-items: center;
        justify-content: center;
        padding: 28px;
      }

      .ambient {
        position: absolute;
        pointer-events: none;
        border-radius: 999px;
        filter: blur(6px);
        opacity: 0.8;
      }

      .ambient--one {
        top: -120px;
        right: -90px;
        width: 260px;
        height: 260px;
        background: rgba(37, 99, 235, 0.14);
      }

      .ambient--two {
        bottom: -150px;
        left: -120px;
        width: 300px;
        height: 300px;
        background: rgba(14, 165, 233, 0.10);
      }

      .panel-shell {
        position: relative;
        z-index: 1;
        display: flex;
        min-height: 0;
        height: 100%;
        width: 100%;
        flex-direction: column;
        background: rgba(255, 255, 255, 0.64);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }

      .panel-shell--wallet {
        padding: 0;
      }

      .panel-topbar {
        flex: 0 0 auto;
        border-bottom: 1px solid var(--panel-border);
        background: linear-gradient(180deg, var(--panel-surface), rgba(255, 255, 255, 0.70));
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
      }

      .nav-wrap {
        flex: 0 0 auto;
        position: sticky;
        top: 0;
        z-index: 3;
        padding: 10px 12px 0;
        border-bottom: 1px solid var(--panel-border);
        background: rgba(244, 247, 251, 0.78);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
      }

      .tab-content {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 14px 14px 20px;
        scroll-behavior: smooth;
      }

      .content-section {
        animation: content-enter 260ms cubic-bezier(0.16, 1, 0.3, 1) both;
      }

      .center {
        display: flex;
        min-height: 320px;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 32px;
        text-align: center;
        color: var(--panel-muted);
        gap: 12px;
      }

      .state-card {
        position: relative;
        z-index: 1;
        display: grid;
        width: min(420px, 100%);
        gap: 18px;
        padding: 28px;
        border: 1px solid var(--panel-border);
        border-radius: 24px;
        background: var(--panel-surface);
        box-shadow: var(--panel-shadow);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        text-align: center;
      }

      .state-card--setup {
        text-align: left;
      }

      .state-icon {
        display: inline-grid;
        width: 54px;
        height: 54px;
        place-items: center;
        border: 1px solid rgba(37, 99, 235, 0.18);
        border-radius: 16px;
        background: linear-gradient(135deg, var(--panel-accent-soft), rgba(255, 255, 255, 0.72));
        color: var(--panel-accent-strong);
        font-size: 24px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.60);
      }

      .state-card--loading .state-icon {
        margin: 0 auto;
      }

      .state-icon--compact {
        width: 42px;
        height: 42px;
        border-radius: 14px;
        font-size: 18px;
      }

      .state-copy {
        display: grid;
        gap: 8px;
      }

      .state-kicker {
        width: fit-content;
        padding: 5px 9px;
        border: 1px solid rgba(37, 99, 235, 0.16);
        border-radius: 999px;
        background: var(--panel-accent-soft);
        color: var(--panel-accent-strong);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.01em;
      }

      .state-card h3,
      .center h3 {
        margin: 0;
        color: var(--panel-text);
        font-size: 18px;
        font-weight: 750;
        letter-spacing: -0.02em;
      }

      .state-card p,
      .center p {
        margin: 0;
        color: var(--panel-muted);
        font-size: 13px;
        line-height: 1.65;
      }

      .error-box {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 12px;
        padding: 13px 14px;
        border: 1px solid rgba(220, 38, 38, 0.16);
        border-radius: var(--panel-radius);
        background: var(--panel-danger-soft);
        color: var(--panel-danger);
        font-size: 13px;
        line-height: 1.5;
        box-shadow: 0 10px 30px rgba(220, 38, 38, 0.08);
      }

      .error-box .anticon {
        flex: 0 0 auto;
        margin-top: 2px;
      }

      @keyframes content-enter {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @media (prefers-color-scheme: dark) {
        .panel-shell {
          background: rgba(15, 23, 42, 0.58);
        }

        .panel-topbar {
          background: linear-gradient(180deg, var(--panel-surface), rgba(15, 23, 42, 0.74));
        }

        .nav-wrap {
          background: rgba(11, 17, 32, 0.78);
        }

        .state-icon {
          background: linear-gradient(135deg, var(--panel-accent-soft), rgba(15, 23, 42, 0.72));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.10);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .content-section {
          animation: none;
        }
      }
    `}</style>
  );
}

export function App() {
  const [address, setAddress] = useState('');
  const [chain, setChain] = useState<Chain>('solana');
  const [mode, setMode] = useState<DetectionMode>('token');
  const [activeTab, setActiveTab] = useState<Tab>('potential');
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);
  const [favorites, setFavorites] = useState<FavoriteToken[]>([]);
  const [notificationWallets, setNotificationWallets] = useState<string[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);

  // Smart money detail view
  const [selectedSmartMoney, setSelectedSmartMoney] = useState<GmgnSmartMoneyWallet | null>(null);

  // Load favorites and notification wallets from storage
  useEffect(() => {
    chrome.storage.local.get([STORAGE_KEYS.favorites, STORAGE_KEYS.smartMoneyNotifications], (result) => {
      if (result[STORAGE_KEYS.favorites]) {
        // Migrate old favorites without type field
        const migrated = result[STORAGE_KEYS.favorites].map((f: FavoriteToken) => ({
          ...f,
          type: f.type || 'token',
        }));
        setFavorites(migrated);
      }
      if (result[STORAGE_KEYS.smartMoneyNotifications]) {
        setNotificationWallets(result[STORAGE_KEYS.smartMoneyNotifications]);
      }
    });
  }, []);

  // Check for smart money updates periodically — delegate to background for badge
  useEffect(() => {
    if (notificationWallets.length === 0) {
      chrome.runtime.sendMessage({ type: 'SET_BADGE', payload: { count: 0 } });
      return;
    }


  }, [notificationWallets]);

  const isFavorited = address ? favorites.some((f) => f.address === address && f.chain === chain && f.type === 'token') : false;

  const handleToggleFavorite = useCallback(() => {
    if (!address) return;
    setFavorites((prev) => {
      const existing = prev.find((f) => f.address === address && f.chain === chain && f.type === 'token');
      let next: FavoriteToken[];
      if (existing) {
        next = prev.filter((f) => !(f.address === address && f.chain === chain && f.type === 'token'));
      } else {
        const newFav: FavoriteToken = {
          address,
          chain,
          name: data?.token?.name || '',
          symbol: data?.token?.symbol || '',
          favoritedAt: Date.now(),
          type: 'token',
        };
        next = [newFav, ...prev];
        if (next.length > MAX_FAVORITES) {
          next = next.sort((a, b) => b.favoritedAt - a.favoritedAt).slice(0, MAX_FAVORITES);
        }
      }
      chrome.storage.local.set({ [STORAGE_KEYS.favorites]: next });
      return next;
    });
  }, [address, chain, data]);

  const handleToggleSmartMoneyFavorite = useCallback((wallet: GmgnSmartMoneyWallet) => {
    setFavorites((prev) => {
      const existing = prev.find((f) => f.address === wallet.address && f.type === 'smart_money');
      let next: FavoriteToken[];
      if (existing) {
        next = prev.filter((f) => !(f.address === wallet.address && f.type === 'smart_money'));
      } else {
        const newFav: FavoriteToken = {
          address: wallet.address,
          chain: 'solana',
          name: wallet.name || `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`,
          symbol: wallet.twitter_username || '',
          favoritedAt: Date.now(),
          type: 'smart_money',
        };
        next = [newFav, ...prev];
        if (next.length > MAX_FAVORITES) {
          next = next.sort((a, b) => b.favoritedAt - a.favoritedAt).slice(0, MAX_FAVORITES);
        }
      }
      chrome.storage.local.set({ [STORAGE_KEYS.favorites]: next });
      return next;
    });
  }, []);

  const handleToggleNotification = useCallback((wallet: GmgnSmartMoneyWallet) => {
    setNotificationWallets((prev) => {
      const exists = prev.includes(wallet.address);
      let next: string[];
      if (exists) {
        next = prev.filter((addr) => addr !== wallet.address);
      } else {
        next = [...prev, wallet.address];
        // Also add to favorites when enabling notifications
        setFavorites((favPrev) => {
          const alreadyFavorited = favPrev.find((f) => f.address === wallet.address && f.type === 'smart_money');
          if (alreadyFavorited) return favPrev;
          const newFav: FavoriteToken = {
            address: wallet.address,
            chain: 'solana',
            name: wallet.name || `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`,
            symbol: wallet.twitter_username || '',
            favoritedAt: Date.now(),
            type: 'smart_money',
            notificationsEnabled: true,
          };
          return [newFav, ...favPrev];
        });
      }
      chrome.storage.local.set({ [STORAGE_KEYS.smartMoneyNotifications]: next });
      return next;
    });
  }, []);

  const handleSelectSmartMoney = useCallback((wallet: GmgnSmartMoneyWallet) => {
    setSelectedSmartMoney(wallet);
  }, []);

  const handleBackFromSmartMoney = useCallback(() => {
    setSelectedSmartMoney(null);
  }, []);

  const handleFavoriteSelect = useCallback((token: FavoriteToken) => {
    if (token.type === 'smart_money') {
      // For smart money favorites, open smart money tab with details
      setActiveTab('smart_money');
      const wallet: GmgnSmartMoneyWallet = {
        address: token.address,
        name: token.name,
        twitter_username: token.symbol,
        chain: 'sol',
        tags: [],
        realized_profit: 0,
        unrealized_profit: 0,
        total_profit: 0,
        winrate: 0,
        total_cost: 0,
        buy_count: 0,
        sell_count: 0,
        pnl: 0,
      };
      setSelectedSmartMoney(wallet);
    } else {
      setAddress(token.address);
      setChain(token.chain);
      setActiveTab('potential');
      chrome.storage.session.set({
        [STORAGE_KEYS.address]: token.address,
        [STORAGE_KEYS.chain]: token.chain,
        [STORAGE_KEYS.openPanel]: 'potential',
      });
    }
  }, []);

  const handleFavoriteRemove = useCallback((addr: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.address !== addr);
      chrome.storage.local.set({ [STORAGE_KEYS.favorites]: next });
      return next;
    });
  }, []);

  const fetchAnalysis = useCallback(async (addr: string, ch: Chain) => {
    setLoading(true);
    setError(null);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_TOKEN',
        payload: { address: addr, chain: ch },
      });
      if (response?.error) {
        setError(response.error);
      } else {
        setData(response);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load analysis data');
    } finally {
      setLoading(false);
    }
  }, []);

  // Check API key status on mount
  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_API_KEY_STATUS' }, (res: any) => {
      setApiKeyConfigured(!!res?.configured);
    });
  }, []);

  useEffect(() => {
    chrome.storage.session.get(
      [STORAGE_KEYS.address, STORAGE_KEYS.chain, STORAGE_KEYS.openPanel, STORAGE_KEYS.detectionMode],
      (result) => {
        if (result[STORAGE_KEYS.address]) {
          setAddress(result[STORAGE_KEYS.address]);
          setChain(result[STORAGE_KEYS.chain] || 'solana');
          const tab = (result[STORAGE_KEYS.openPanel] as Tab) || 'potential';
          setActiveTab(tab);
          setMode((result[STORAGE_KEYS.detectionMode] as DetectionMode) || 'token');
        }
      }
    );

    const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes[STORAGE_KEYS.address]) {
        setAddress(changes[STORAGE_KEYS.address].newValue);
      }
      if (changes[STORAGE_KEYS.chain]) {
        setChain(changes[STORAGE_KEYS.chain].newValue);
      }
      if (changes[STORAGE_KEYS.openPanel]) {
        setActiveTab((changes[STORAGE_KEYS.openPanel].newValue as Tab) || 'potential');
      }
      if (changes[STORAGE_KEYS.detectionMode]) {
        setMode((changes[STORAGE_KEYS.detectionMode].newValue as DetectionMode) || 'token');
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  useEffect(() => {
    if (address && apiKeyConfigured === true) {
      fetchAnalysis(address, chain);
    }
  }, [address, chain, fetchAnalysis, apiKeyConfigured]);

  const handleManualAddressSubmit = useCallback((nextAddress: string) => {
    setAddress(nextAddress);
    chrome.storage.session.set({ [STORAGE_KEYS.address]: nextAddress });
  }, []);

  const handleClearAddress = useCallback(() => {
    setAddress('');
    setData(null);
    setError(null);
    chrome.storage.session.remove(STORAGE_KEYS.address);
  }, []);

  // Loading state while checking API key
  if (apiKeyConfigured === null) {
    return (
      <div className="panel panel--centered">
        <PanelChromeStyles />
        <PanelFrameStyles />
        <div className="ambient ambient--one" />
        <div className="ambient ambient--two" />
        <div className="state-card state-card--loading" role="status" aria-live="polite">
          <div className="state-icon state-icon--loading" aria-hidden="true">
            <Loading3QuartersOutlined spin />
          </div>
          <div>
            <h3>正在准备 MemeScout</h3>
            <p>同步插件配置和本地缓存，请稍等。</p>
          </div>
        </div>
      </div>
    );
  }

  // API Key not configured
  if (apiKeyConfigured === false) {
    return (
      <div className="panel panel--centered">
        <PanelChromeStyles />
        <PanelFrameStyles />
        <div className="ambient ambient--one" />
        <div className="ambient ambient--two" />
        <div className="state-card state-card--setup">
          <div className="state-icon" aria-hidden="true">
            <ApiOutlined />
          </div>
          <div className="state-copy">
            <span className="state-kicker">GMGN 数据连接</span>
            <h3>配置 API Key 后开始分析</h3>
            <p>接入你的 GMGN API Key，面板会拉取真实链上数据、风险提示和聪明钱信息。</p>
          </div>
          <ApiKeySetup onConfigured={() => setApiKeyConfigured(true)} />
        </div>
      </div>
    );
  }



  // Wallet mode — show wallet panel only
  if (mode === 'wallet') {
    return (
      <div className="panel">
        <PanelChromeStyles />
        <PanelFrameStyles />
        <div className="ambient ambient--one" />
        <div className="ambient ambient--two" />
        <div className="panel-shell panel-shell--wallet">
          <WalletPanel address={address} chain={chain} />
        </div>
      </div>
    );
  }

  // Token mode — show full panel with tabs
  return (
    <div className="panel">
      <PanelChromeStyles />
      <PanelFrameStyles />
      <div className="ambient ambient--one" />
      <div className="ambient ambient--two" />
      <div className="panel-shell">
        <div className="panel-topbar">
          <TokenHeader
            name={data?.token?.name}
            symbol={data?.token?.symbol}
            chain={chain}
            address={address}
            isFavorited={isFavorited}
            onManualAddressSubmit={handleManualAddressSubmit}
            onClearAddress={handleClearAddress}
            onToggleFavorite={handleToggleFavorite}
          />
        </div>
        <div className="nav-wrap">
          <TabNav active={activeTab} onChange={setActiveTab} />
        </div>
        <main className="tab-content" aria-busy={loading}>
          {activeTab === 'favorites' && (
            <section className="content-section">
              <FavoritesPanel
                favorites={favorites}
                onSelect={handleFavoriteSelect}
                onRemove={handleFavoriteRemove}
              />
            </section>
          )}
          {activeTab === 'smart_money' && (
            <section className="content-section">
              <SmartMoneyPanel
                onSelectWallet={handleSelectSmartMoney}
                favorites={favorites}
                onToggleFavorite={handleToggleSmartMoneyFavorite}
                onToggleNotification={handleToggleNotification}
                notificationWallets={notificationWallets}
                visible={!selectedSmartMoney}
              />
            </section>
          )}
          {activeTab === 'smart_money' && (
            <section className="content-section">
              <SmartMoneyDetail
                wallet={selectedSmartMoney}
                onBack={handleBackFromSmartMoney}
                favorites={favorites}
                onToggleFavorite={handleToggleSmartMoneyFavorite}
                onToggleNotification={handleToggleNotification}
                notificationWallets={notificationWallets}
                visible={!!selectedSmartMoney}
              />
            </section>
          )}
          {activeTab === 'anomaly' && (
            <section className="content-section">
              <AnomalyPanel chain={chain} />
            </section>
          )}
          {activeTab !== 'anomaly' && activeTab !== 'favorites' && activeTab !== 'smart_money' && loading && (
            <div className="center" role="status" aria-live="polite">
              <div className="state-icon state-icon--compact state-icon--loading" aria-hidden="true">
                <Loading3QuartersOutlined spin />
              </div>
              <span>正在分析链上数据...</span>
            </div>
          )}
          {error && (
            <div className="error-box" role="alert">
              <ExclamationCircleOutlined aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {activeTab !== 'anomaly' && activeTab !== 'favorites' && activeTab !== 'smart_money' && !loading && !error && data && (
            <section className="content-section">
              {activeTab === 'potential' && (
                <PotentialPanel data={data} onRefresh={() => fetchAnalysis(address, chain)} />
              )}
              {activeTab === 'onchain' && <OnchainPanel data={data} />}
              {activeTab === 'risk' && <RiskPanel data={data} />}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
