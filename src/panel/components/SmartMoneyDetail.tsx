import { useState, useEffect, useCallback } from 'react';
import type { GmgnSmartMoneyWallet, GmgnWalletActivity } from '../../shared/gmgn';
import { getWalletActivity, getWalletHoldings, getWalletStats } from '../../shared/gmgn';
import type { FavoriteToken } from '../../shared/types';

interface SmartMoneyDetailProps {
  wallet: GmgnSmartMoneyWallet | null;
  onBack: () => void;
  favorites: FavoriteToken[];
  onToggleFavorite: (wallet: GmgnSmartMoneyWallet) => void;
  onToggleNotification: (wallet: GmgnSmartMoneyWallet) => void;
  notificationWallets: string[];
  visible?: boolean;
}

type ActivityType = 'all' | 'buy' | 'sell';

export function SmartMoneyDetail({
  wallet,
  onBack,
  favorites,
  onToggleFavorite,
  onToggleNotification,
  notificationWallets,
  visible = true,
}: SmartMoneyDetailProps) {
  if (!wallet) return null;

  const [activities, setActivities] = useState<GmgnWalletActivity[]>([]);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityType>('all');
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const isFavorited = favorites.some((f) => f.address === wallet.address && f.type === 'smart_money');
  const isNotificationEnabled = notificationWallets.includes(wallet.address);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch wallet activities
      const activityRes = await getWalletActivity('sol', wallet.address, 20);
      setActivities(activityRes.activities);
      setNextCursor(activityRes.next || null);

      // Fetch holdings
      try {
        const holdingsRes = await getWalletHoldings('sol', wallet.address);
        setHoldings(holdingsRes.holdings || []);
      } catch (e) {
        // Holdings might fail for some wallets
      }

      // Fetch stats
      try {
        const statsRes = await getWalletStats('sol', wallet.address, '30d');
        setStats(statsRes);
      } catch (e) {
        // Stats might fail
      }
    } catch (err: any) {
      setError(err.message || '获取数据失败');
    } finally {
      setLoading(false);
    }
  }, [wallet.address]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const loadMoreActivities = async () => {
    if (!nextCursor) return;
    try {
      const res = await getWalletActivity('sol', wallet.address, 20);
      setActivities((prev) => [...prev, ...res.activities]);
      setNextCursor(res.next || null);
    } catch (e) {
      // Ignore
    }
  };

  const filteredActivities = activities.filter((a) => {
    if (activityFilter === 'all') return true;
    return a.event_type === activityFilter;
  });

  const formatProfit = (profit?: number | string) => {
    const n = Number(profit);
    if (isNaN(n)) return '-';
    const prefix = n >= 0 ? '+' : '';
    if (Math.abs(n) >= 1e6) {
      return `${prefix}$${(n / 1e6).toFixed(2)}M`;
    }
    if (Math.abs(n) >= 1e3) {
      return `${prefix}$${(n / 1e3).toFixed(2)}K`;
    }
    return `${prefix}$${n.toFixed(2)}`;
  };

  const formatTime = (timestamp: number | string) => {
    const ts = Number(timestamp);
    const date = new Date(ts * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 30) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'buy': return '🟢';
      case 'sell': return '🔴';
      case 'add': return '🔵';
      case 'remove': return '🟡';
      default: return '⚪';
    }
  };

  const getActivityLabel = (type: string) => {
    switch (type) {
      case 'buy': return '买入';
      case 'sell': return '卖出';
      case 'add': return '添加流动性';
      case 'remove': return '移除流动性';
      case 'transfer': return '转账';
      default: return type;
    }
  };
console.log('filteredActivities',filteredActivities)
  return (
    <div className="smart-money-detail" style={{ display: visible ? 'flex' : 'none' }}>
      {/* Header */}
      <div className="detail-header">
        <button className="back-btn" onClick={onBack}>← 返回</button>
        <div className="detail-header-actions">
          <button
            className={`action-btn ${isFavorited ? 'active' : ''}`}
            onClick={() => onToggleFavorite(wallet)}
          >
            {isFavorited ? '★ 已关注' : '☆ 关注'}
          </button>
          <button
            className={`action-btn ${isNotificationEnabled ? 'active' : ''}`}
            onClick={() => onToggleNotification(wallet)}
          >
            {isNotificationEnabled ? '🔔 已开启通知' : '🔕 开启通知'}
          </button>
        </div>
      </div>

      {/* Wallet Info */}
      <div className="wallet-info-card">
        <div className="wallet-header">
          <div className="avatar">
            {wallet.avatar ? (
              <img src={wallet.avatar} alt="" />
            ) : (
              <div className="avatar-placeholder">💎</div>
            )}
          </div>
          <div className="wallet-meta">
            <div className="wallet-name">{wallet.name || `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`}</div>
            {wallet.twitter_username && (
              <a
                className="twitter-link"
                href={`https://twitter.com/${wallet.twitter_username}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                @{wallet.twitter_username}
              </a>
            )}
          </div>
        </div>
        <div className="wallet-tags">
          {wallet.tags?.map((tag) => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
        <div className="wallet-address">
          <code>{wallet.address}</code>
          <button
            className="copy-btn"
            onClick={() => navigator.clipboard.writeText(wallet.address)}
          >
            📋
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-card">
          <div className="stat-row">
            <div className="stat-item">
              <span className="stat-label">总盈亏</span>
              <span className={`stat-value ${(stats.realized_profit || 0) >= 0 ? 'positive' : 'negative'}`}>
                {formatProfit(stats.realized_profit)}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">未实现盈亏</span>
              <span className={`stat-value ${(stats.unrealized_profit || 0) >= 0 ? 'positive' : 'negative'}`}>
                {formatProfit(stats.unrealized_profit)}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">胜率</span>
              <span className="stat-value">{((Number(stats.winrate) || 0) * 100).toFixed(1)}%</span>
            </div>
          </div>
          <div className="stat-row">
            <div className="stat-item">
              <span className="stat-label">总成本</span>
              <span className="stat-value">{formatProfit(stats.total_cost)}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">买入次数</span>
              <span className="stat-value">{stats.buy_count || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">卖出次数</span>
              <span className="stat-value">{stats.sell_count || 0}</span>
            </div>
          </div>
        </div>
      )}

      {/* Holdings */}
      {holdings.length > 0 && (
        <div className="section">
          <div className="section-title">📦 持仓 ({holdings.length})</div>
          <div className="holdings-list">
            {holdings.slice(0, 5).map((h) => (
              <div key={h.token.address} className="holding-item">
                <span className="token-symbol">{h.token.symbol}</span>
                <span className="token-value">{formatProfit(h.usd_value)}</span>
                <span className={`token-pnl ${(h.unrealized_profit || 0) >= 0 ? 'positive' : 'negative'}`}>
                  {formatProfit(h.unrealized_profit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activities */}
      <div className="section">
        <div className="section-header">
          <div className="section-title">📊 交易动态</div>
          <div className="filter-tabs">
            <button
              className={activityFilter === 'all' ? 'active' : ''}
              onClick={() => setActivityFilter('all')}
            >
              全部
            </button>
            <button
              className={activityFilter === 'buy' ? 'active' : ''}
              onClick={() => setActivityFilter('buy')}
            >
              买入
            </button>
            <button
              className={activityFilter === 'sell' ? 'active' : ''}
              onClick={() => setActivityFilter('sell')}
            >
              卖出
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : filteredActivities.length === 0 ? (
          <div className="empty">暂无交易记录</div>
        ) : (
          <div className="activities-list">
            {filteredActivities.map((activity) => {
              const tokenAddr = activity.token.address || '';
              const shortAddr = tokenAddr ? `${tokenAddr.slice(0, 6)}...${tokenAddr.slice(-4)}` : '';
              const tokenPageUrl = tokenAddr ? `https://gmgn.ai/sol/token/${tokenAddr}` : '';
              return (
                <div key={activity.transaction_hash} className="activity-item">
                  <div className="activity-icon">{getActivityIcon(activity.event_type)}</div>
                  <div className="activity-content">
                    <div className="activity-row">
                      <span className={`activity-badge activity-badge--${activity.event_type}`}>
                      聪明钱操作： {getActivityLabel(activity.event_type)}
                      </span>
                      <span className="activity-time">{formatTime(activity.timestamp)}</span>
                    </div>
                    <div className="activity-token-row">
                      <a
                        className="token-link"
                        href={tokenPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={tokenAddr}
                      >
                        <span className="token-symbol">{activity.token.symbol || 'Unknown'}</span>
                        <span className="token-addr">{shortAddr}</span>
                      </a>
                    </div>
                    <div className="activity-meta">
                      <span className="token-amount">
                        {Number(activity.token_amount).toFixed(4)} @ ${Number(activity.price).toFixed(6)}
                      </span>
                      <span className="activity-cost">{formatProfit(activity.cost_usd)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {nextCursor && (
              <button className="load-more" onClick={loadMoreActivities}>
                加载更多
              </button>
            )}
          </div>
        )}
      </div>

      <style jsx>{`
        .smart-money-detail {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding-bottom: 20px;
        }
        .detail-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
        }
        .back-btn {
          padding: 6px 12px;
          background: #f3f4f6;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
          color: #374151;
        }
        .back-btn:hover {
          background: #e5e7eb;
        }
        .header-actions {
          display: flex;
          gap: 8px;
          flex-direction: column;
          align-items: end;
        }
        .detail-header-actions {
          display: flex;
          gap: 8px;
          flex-direction: row;
          align-items: end;
        }
        .action-btn {
          padding: 6px 12px;
          border: 1px solid #e5e7eb;
          background: #fff;
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          transition: all 150ms;
        }
        .action-btn.active {
          background: #fffbeb;
          border-color: #f59e0b;
          color: #d97706;
        }
        .wallet-info-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 16px;
        }
        .wallet-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }
        .avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          overflow: hidden;
        }
        .avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .avatar-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f3f4f6;
          font-size: 24px;
        }
        .wallet-name {
          font-size: 16px;
          font-weight: 700;
          color: #111827;
        }
        .twitter-link {
          font-size: 13px;
          color: #4f46e5;
          text-decoration: none;
        }
        .wallet-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 12px;
        }
        .tag {
          font-size: 11px;
          padding: 3px 8px;
          background: #f3f4f6;
          border-radius: 4px;
          color: #6b7280;
        }
        .wallet-address {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #f9fafb;
          padding: 8px 12px;
          border-radius: 6px;
          word-break: break-all;
        }
        .wallet-address code {
          font-size: 12px;
          color: #374151;
          font-family: monospace;
        }
        .copy-btn {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 14px;
        }
        .stats-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 16px;
        }
        .stat-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #f3f4f6;
        }
        .stat-row:last-child {
          border-bottom: none;
        }
        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }
        .stat-label {
          font-size: 11px;
          color: #9ca3af;
        }
        .stat-value {
          font-size: 14px;
          font-weight: 600;
          color: #111827;
        }
        .stat-value.positive {
          color: #10b981;
        }
        .stat-value.negative {
          color: #ef4444;
        }
        .section {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 16px;
        }
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .section-title {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
        }
        .filter-tabs {
          display: flex;
          gap: 4px;
        }
        .filter-tabs button {
          padding: 4px 10px;
          font-size: 11px;
          border: none;
          background: #f3f4f6;
          border-radius: 4px;
          cursor: pointer;
          color: #6b7280;
        }
        .filter-tabs button.active {
          background: #4f46e5;
          color: #fff;
        }
        .holdings-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .holding-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          border-bottom: 1px solid #f3f4f6;
        }
        .holding-item:last-child {
          border-bottom: none;
        }
        .token-symbol {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }
        .token-value {
          font-size: 12px;
          color: #6b7280;
        }
        .token-pnl {
          font-size: 12px;
          font-weight: 600;
        }
        .token-pnl.positive {
          color: #10b981;
        }
        .token-pnl.negative {
          color: #ef4444;
        }
        .activities-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .activity-item {
          display: flex;
          gap: 12px;
          padding: 12px;
          background: #f9fafb;
          border-radius: 8px;
        }
        .activity-icon {
          font-size: 20px;
        }
        .activity-content {
          flex: 1;
        }
        .activity-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 4px;
        }
        .activity-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
        }
        .activity-badge--buy {
          background: #d1fae5;
          color: #065f46;
        }
        .activity-badge--sell {
          background: #fee2e2;
          color: #991b1b;
        }
        .activity-badge--add {
          background: #dbeafe;
          color: #1e40af;
        }
        .activity-badge--remove {
          background: #fef3c7;
          color: #92400e;
        }
        .activity-badge--transfer {
          background: #f3f4f6;
          color: #6b7280;
        }
        .activity-type {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }
        .activity-time {
          font-size: 11px;
          color: #9ca3af;
        }
        .activity-action-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 4px;
          font-size: 11px;
          color: #6b7280;
        }
        .activity-action-text {
          font-weight: 700;
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 4px;
        }
        .activity-action-text--buy {
          background: #d1fae5;
          color: #065f46;
        }
        .activity-action-text--sell {
          background: #fee2e2;
          color: #991b1b;
        }
        .activity-action-text--add {
          background: #dbeafe;
          color: #1e40af;
        }
        .activity-action-text--remove {
          background: #fef3c7;
          color: #92400e;
        }
        .activity-action-text--transfer {
          background: #f3f4f6;
          color: #6b7280;
        }
        .activity-token-row {
          margin-bottom: 4px;
        }
        .token-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          padding: 3px 0;
        }
        .token-link:hover .token-symbol {
          text-decoration: underline;
        }
        .token-symbol {
          font-size: 13px;
          font-weight: 600;
          color: #4f46e5;
        }
        .token-addr {
          font-size: 11px;
          color: #9ca3af;
          font-family: monospace;
        }
        .activity-meta {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        .token-amount {
          font-size: 11px;
          color: #6b7280;
        }
        .activity-cost {
          font-size: 11px;
          color: #9ca3af;
        }
        .load-more {
          padding: 10px;
          background: #f3f4f6;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
          color: #6b7280;
        }
        .loading, .error, .empty {
          text-align: center;
          padding: 40px 16px;
          color: #6b7280;
          font-size: 13px;
        }
        .error {
          color: #ef4444;
        }
      `}</style>
    </div>
  );
}
