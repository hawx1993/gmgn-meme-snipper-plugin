import  { useState, useEffect, useCallback } from 'react';
import type { GmgnSmartMoneyWallet } from '../../shared/gmgn';
import { getSmartMoneyWallets } from '../../shared/gmgn';
import type { FavoriteToken,  } from '../../shared/types';

interface SmartMoneyPanelProps {
  onSelectWallet: (wallet: GmgnSmartMoneyWallet) => void;
  favorites: FavoriteToken[];
  onToggleFavorite: (wallet: GmgnSmartMoneyWallet) => void;
  onToggleNotification: (wallet: GmgnSmartMoneyWallet) => void;
  notificationWallets: string[];
  visible?: boolean;
}

const PAGE_SIZE = 40;

export function SmartMoneyPanel({
  onSelectWallet,
  favorites,
  onToggleFavorite,
  onToggleNotification,
  notificationWallets,
  visible = true,
}: SmartMoneyPanelProps) {
  const [wallets, setWallets] = useState<GmgnSmartMoneyWallet[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined);
  const [totalCount, setTotalCount] = useState(0);

  const fetchWallets = useCallback(async (cursor?: string, isNextPage = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getSmartMoneyWallets('sol', PAGE_SIZE, cursor, 'pnl', 'desc');
      if (isNextPage) {
        setWallets((prev) => [...prev, ...response.list]);
      } else {
        setWallets(response.list);
      }
      setHasNext(response.has_next);
      setNextCursor(response.next);
      setTotalCount((prev) => isNextPage ? prev + response.list.length : response.list.length);
    } catch (err: any) {
      setError(err.message || '获取聪明钱列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWallets();
  }, [fetchWallets]);

  const handleLoadMore = () => {
    if (hasNext && nextCursor && !loading) {
      fetchWallets(nextCursor, true);
      setPage((p) => p + 1);
    }
  };

  const handleRefresh = () => {
    setPage(1);
    setTotalCount(0);
    fetchWallets(undefined, false);
  };

  const isFavorited = (address: string) => {
    return favorites.some((f) => f.address === address && f.type === 'smart_money');
  };

  const isNotificationEnabled = (address: string) => {
    return notificationWallets.includes(address);
  };

  const formatProfit = (profit?: number) => {
    if (profit === undefined || profit === null) return '-';
    const prefix = profit >= 0 ? '+' : '';
    if (Math.abs(profit) >= 1e6) {
      return `${prefix}$${(profit / 1e6).toFixed(2)}M`;
    }
    if (Math.abs(profit) >= 1e3) {
      return `${prefix}$${(profit / 1e3).toFixed(2)}K`;
    }
    return `${prefix}$${profit.toFixed(2)}`;
  };

  const formatWinrate = (winrate?: number) => {
    if (winrate === undefined || winrate === null) return '-';
    return `${(winrate * 100).toFixed(1)}%`;
  };

  const getTagColor = (tag: string) => {
    if (tag.includes('smart')) return '#10B981';
    if (tag.includes('whale')) return '#8B5CF6';
    if (tag.includes('kol') || tag.includes('renowned')) return '#F59E0B';
    if (tag.includes('sniper')) return '#EF4444';
    return '#6B7280';
  };

  if (error) {
    return (
      <div className="empty">
        <div className="empty-icon">⚠️</div>
        <div className="empty-text">{error}</div>
        <button className="retry-btn" onClick={handleRefresh}>重试</button>
        <style jsx>{`
          .empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 16px;
            gap: 12px;
          }
          .empty-icon { font-size: 32px; }
          .empty-text { font-size: 13px; color: #ef4444; text-align: center; }
          .retry-btn {
            padding: 8px 20px;
            background: #4f46e5;
            color: #fff;
            border: none;
            border-radius: 6px;
            font-size: 13px;
            cursor: pointer;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="smart-money-panel" style={{ display: visible ? 'flex' : 'none' }}>
      <div className="panel-header">
        <div className="header-title">
          <span>聪明钱追踪</span>
          <span className="count">{totalCount > 0 ? `(${totalCount})` : ''}</span>
        </div>
        <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
          {loading ? '加载中...' : '刷新'}
        </button>
      </div>

      {wallets.length === 0 && loading ? (
        <div className="loading">
          <div className="spinner" />
          <span>加载聪明钱数据...</span>
        </div>
      ) : (
        <>
          <div className="wallet-list">
            {wallets.map((wallet, index) => (
              <div key={wallet.address} className="wallet-item">
                <div className="wallet-rank">#{index + 1}</div>
                <div className="wallet-info" onClick={() => onSelectWallet(wallet)}>
                  <div className="wallet-name-row">
                    <span className="wallet-name">{wallet.name || `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`}</span>
                    {wallet.twitter_username && (
                      <span className="twitter">@{wallet.twitter_username}</span>
                    )}
                  </div>
                  <div className="wallet-tags">
                    {wallet.tags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag" style={{ backgroundColor: getTagColor(tag) }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="wallet-stats">
                    <div className="stat">
                      <span className="stat-label">总盈亏</span>
                      <span className={`stat-value ${(wallet.total_profit || 0) >= 0 ? 'positive' : 'negative'}`}>
                        {formatProfit(wallet.total_profit)}
                      </span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">胜率</span>
                      <span className="stat-value">{formatWinrate(wallet.winrate)}</span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">交易次数</span>
                      <span className="stat-value">{(wallet.buy_count || 0) + (wallet.sell_count || 0)}</span>
                    </div>
                  </div>
                </div>
                <div className="wallet-actions">
                  <button
                    className={`action-btn ${isFavorited(wallet.address) ? 'active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); onToggleFavorite(wallet); }}
                    title={isFavorited(wallet.address) ? '取消关注' : '关注'}
                  >
                    {isFavorited(wallet.address) ? '★' : '☆'}
                  </button>
                  <button
                    className={`action-btn ${isNotificationEnabled(wallet.address) ? 'active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); onToggleNotification(wallet); }}
                    title={isNotificationEnabled(wallet.address) ? '关闭通知' : '开启通知'}
                  >
                    {isNotificationEnabled(wallet.address) ? '🔔' : '🔕'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {hasNext && (
            <div className="load-more">
              <button className="load-more-btn" onClick={handleLoadMore} disabled={loading}>
                {loading ? '加载中...' : `加载更多 (第 ${page} 页)`}
              </button>
            </div>
          )}
        </>
      )}

      <style jsx>{`
        .smart-money-panel {
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #e5e7eb;
          background: #fff;
        }
        .header-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          font-weight: 600;
          color: #111827;
        }
        .count {
          font-size: 12px;
          color: #6b7280;
          font-weight: 400;
        }
        .refresh-btn {
          padding: 6px 12px;
          font-size: 12px;
          background: #f3f4f6;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          color: #374151;
        }
        .refresh-btn:hover:not(:disabled) {
          background: #e5e7eb;
        }
        .loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 16px;
          gap: 12px;
          color: #6b7280;
        }
        .spinner {
          width: 28px;
          height: 28px;
          border: 3px solid #e5e7eb;
          border-top-color: #4f46e5;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .wallet-list {
          flex: 1;
          overflow-y: auto;
          padding: 8px;
        }
        .wallet-item {
          display: flex;
          align-items: stretch;
          gap: 10px;
          padding: 12px;
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          margin-bottom: 8px;
          transition: all 150ms;
        }
        .wallet-item:hover {
          border-color: #4f46e5;
          box-shadow: 0 2px 8px rgba(79, 70, 229, 0.1);
        }
        .wallet-rank {
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 32px;
          font-size: 12px;
          font-weight: 700;
          color: #6b7280;
          background: #f3f4f6;
          border-radius: 6px;
        }
        .wallet-info {
          flex: 1;
          min-width: 0;
          cursor: pointer;
        }
        .wallet-name-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }
        .wallet-name {
          font-size: 14px;
          font-weight: 600;
          color: #111827;
        }
        .twitter {
          font-size: 11px;
          color: #4f46e5;
        }
        .wallet-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-bottom: 8px;
        }
        .tag {
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 4px;
          color: #fff;
          font-weight: 500;
        }
        .wallet-stats {
          display: flex;
          gap: 16px;
        }
        .stat {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .stat-label {
          font-size: 10px;
          color: #9ca3af;
        }
        .stat-value {
          font-size: 12px;
          font-weight: 600;
          color: #111827;
        }
        .stat-value.positive {
          color: #10b981;
        }
        .stat-value.negative {
          color: #ef4444;
        }
        .wallet-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          justify-content: center;
          .action-btn {
            width: 32px;
          }
        }
        .action-btn {
          height: 32px;
          border: 1px solid #e5e7eb;
          background: #fff;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 150ms;
        }
        .action-btn:hover {
          background: #f9fafb;
          border-color: #d1d5db;
        }
        .action-btn.active {
          background: #fffbeb;
          border-color: #f59e0b;
        }
        .load-more {
          padding: 16px;
          text-align: center;
        }
        .load-more-btn {
          padding: 10px 24px;
          background: #4f46e5;
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: background 150ms;
        }
        .load-more-btn:hover:not(:disabled) {
          background: #4338ca;
        }
      `}</style>
    </div>
  );
}
