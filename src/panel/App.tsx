import  { useState, useEffect, useCallback,  } from 'react';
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
      <div className="panel">
        <div className="center">
          <div className="spinner" />
          <span>加载中...</span>
        </div>
      </div>
    );
  }

  // API Key not configured
  if (apiKeyConfigured === false) {
    return (
      <div className="panel">
        <div className="center">
          <div className="icon">🔑</div>
          <h3>请配置 GMGN API Key</h3>
          <p>输入你的 GMGN API Key 以获取真实链上数据</p>
          <ApiKeySetup onConfigured={() => setApiKeyConfigured(true)} />
        </div>
      </div>
    );
  }



  // Wallet mode — show wallet panel only
  if (mode === 'wallet') {
    return (
      <div className="panel">
        <WalletPanel address={address} chain={chain} />
      </div>
    );
  }

  // Token mode — show full panel with tabs
  return (
    <div className="panel">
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
      <TabNav active={activeTab} onChange={setActiveTab} />
      <div className="tab-content">
        {activeTab === 'favorites' && (
          <FavoritesPanel
            favorites={favorites}
            onSelect={handleFavoriteSelect}
            onRemove={handleFavoriteRemove}
          />
        )}
        {activeTab === 'smart_money' && (
          <SmartMoneyPanel
            onSelectWallet={handleSelectSmartMoney}
            favorites={favorites}
            onToggleFavorite={handleToggleSmartMoneyFavorite}
            onToggleNotification={handleToggleNotification}
            notificationWallets={notificationWallets}
            visible={!selectedSmartMoney}
          />
        )}
        {activeTab === 'smart_money' && (
          <SmartMoneyDetail
            wallet={selectedSmartMoney}
            onBack={handleBackFromSmartMoney}
            favorites={favorites}
            onToggleFavorite={handleToggleSmartMoneyFavorite}
            onToggleNotification={handleToggleNotification}
            notificationWallets={notificationWallets}
            visible={!!selectedSmartMoney}
          />
        )}
        {activeTab === 'anomaly' && (
          <AnomalyPanel chain={chain} />
        )}
        {activeTab !== 'anomaly' && activeTab !== 'favorites' && activeTab !== 'smart_money' && loading && (
          <div className="center">
            <div className="spinner" />
            <span>分析中...</span>
          </div>
        )}
        {error && (
          <div className="error-box">
            <span>⚠️ {error}</span>
          </div>
        )}
        {activeTab !== 'anomaly' && activeTab !== 'favorites' && activeTab !== 'smart_money' && !loading && !error && data && (
          <>
            {activeTab === 'potential' && (
              <PotentialPanel data={data} onRefresh={() => fetchAnalysis(address, chain)} />
            )}
            {activeTab === 'onchain' && <OnchainPanel data={data} />}
            {activeTab === 'risk' && <RiskPanel data={data} />}
          </>
        )}
      </div>
      <style jsx>{`
        .panel {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100%;
          background: #f9fafb;
        }
        .tab-content {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
        }
        .center {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          padding: 32px;
          text-align: center;
          color: #6b7280;
          gap: 12px;
        }
        .icon { font-size: 48px; }
        .center h3 { font-size: 16px; font-weight: 600; color: #111827; margin: 0; }
        .center p { font-size: 13px; color: #6b7280; margin: 0; line-height: 1.6; }
        .spinner {
          width: 32px; height: 32px;
          border: 3px solid #e5e7eb;
          border-top-color: #4f46e5;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .error-box {
          padding: 16px;
          background: #fef2f2;
          color: #ef4444;
          border-radius: 8px;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
}
