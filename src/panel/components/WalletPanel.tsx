import React, { useState, useEffect } from 'react';
import type { Chain } from '../../shared/types';
import type {
  GmgnWalletHolding,
  GmgnWalletActivity,
  GmgnWalletStats,
} from '../../shared/gmgn';
import { getWalletHoldings, getWalletActivity, getWalletStats } from '../../shared/gmgn';
import { toGmgnChain } from '../../shared/constants';

interface Props {
  address: string;
  chain: Chain;
}

function toNum(v: number | string | undefined | null, fallback = 0): number {
  if (v === undefined || v === null) return fallback;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return isNaN(n) ? fallback : n;
}

function shortAddr(addr: string): string {
  return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';
}

function formatUsd(v: number | string | undefined | null): string {
  const n = toNum(v);
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(6)}`;
}

function timeAgo(ts: number): string {
  if (!ts) return '--';
  const diff = Math.floor(Date.now() / 1000) - ts;
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function HoldingCard({ h }: { h: GmgnWalletHolding }) {
  const profit = toNum(h.profit_change) * 100;
  const profitColor = profit > 0 ? '#10B981' : profit < 0 ? '#EF4444' : '#6B7280';
  const unrealized = toNum(h.unrealized_profit);
  const unrealizedColor = unrealized > 0 ? '#10B981' : unrealized < 0 ? '#EF4444' : '#6B7280';

  return (
    <div className="holding-card">
      <div className="holding-header">
        <span className="token-symbol">{h.token.symbol || shortAddr(h.token.address)}</span>
        <span className="holding-addr">{shortAddr(h.token.address)}</span>
      </div>
      <div className="holding-metrics">
        <div className="hm-item">
          <span className="hm-label">持仓数量</span>
          <span className="hm-value">{toNum(h.balance).toFixed(2)}</span>
        </div>
        <div className="hm-item">
          <span className="hm-label">市值</span>
          <span className="hm-value">{formatUsd(h.usd_value)}</span>
        </div>
        <div className="hm-item">
          <span className="hm-label">已实现盈亏</span>
          <span className="hm-value" style={{ color: profitColor }}>
            {profit >= 0 ? '+' : ''}{profit.toFixed(1)}%
          </span>
        </div>
        <div className="hm-item">
          <span className="hm-label">未实现盈亏</span>
          <span className="hm-value" style={{ color: unrealizedColor }}>
            {unrealized >= 0 ? '+' : ''}{formatUsd(unrealized)}
          </span>
        </div>
      </div>
      <div className="holding-footer">
        <span>均价 {formatUsd(h.avg_cost)}</span>
        <span>最后活跃 {timeAgo(h.last_active_timestamp)}</span>
      </div>
    </div>
  );
}

function ActivityRow({ a }: { a: GmgnWalletActivity }) {
  const isBuy = a.type === 'buy';
  return (
    <div className={`activity-row ${isBuy ? 'buy' : 'sell'}`}>
      <div className="act-left">
        <span className={`act-type ${isBuy ? 'type-buy' : 'type-sell'}`}>
          {isBuy ? '买入' : '卖出'}
        </span>
        <span className="act-symbol">{a.token.symbol || shortAddr(a.token.address)}</span>
      </div>
      <div className="act-right">
        <span className="act-amount">{formatUsd(a.cost_usd)}</span>
        <span className="act-time">{timeAgo(a.timestamp)}</span>
      </div>
    </div>
  );
}

type SubTab = 'holdings' | 'activity';

export function WalletPanel({ address, chain }: Props) {
  const [holdings, setHoldings] = useState<GmgnWalletHolding[]>([]);
  const [activities, setActivities] = useState<GmgnWalletActivity[]>([]);
  const [stats, setStats] = useState<GmgnWalletStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<SubTab>('holdings');

  useEffect(() => {
    const gmgnChain = toGmgnChain(chain);
    Promise.allSettled([
      getWalletHoldings(gmgnChain, address),
      getWalletActivity(gmgnChain, address, 30),
      getWalletStats(gmgnChain, address, '7d'),
    ]).then(([hRes, aRes, sRes]) => {
      setLoading(false);
      if (hRes.status === 'fulfilled') setHoldings(hRes.value.holdings || []);
      if (aRes.status === 'fulfilled') setActivities(aRes.value.activities || []);
      if (sRes.status === 'fulfilled') setStats(sRes.value);
      if (hRes.status === 'rejected') setError(hRes.reason?.message);
      if (aRes.status === 'rejected') setError(aRes.reason?.message);
    });
  }, [address, chain]);

  const totalValue = holdings.reduce((s, h) => s + toNum(h.usd_value), 0);
  const realized = stats ? toNum(stats.realized_profit) : 0;
  const unrealized = stats ? toNum(stats.unrealized_profit) : 0;

  if (loading) {
    return (
      <div className="wallet-panel">
        <div className="header-bar">
          <div className="wallet-icon">👛</div>
          <div className="wallet-info">
            <div className="wallet-addr">{shortAddr(address)}</div>
            <div className="wallet-chain">{chain}</div>
          </div>
        </div>
        <div className="loading-state">
          <div className="spinner" />
          <span>加载钱包数据中...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wallet-panel">
        <div className="header-bar">
          <div className="wallet-icon">👛</div>
          <div className="wallet-info">
            <div className="wallet-addr">{shortAddr(address)}</div>
            <div className="wallet-chain">{chain}</div>
          </div>
        </div>
        <div className="error-state">
          <span>⚠️ {error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="wallet-panel">
      {/* Header */}
      <div className="header-bar">
        <div className="wallet-icon">👛</div>
        <div className="wallet-info">
          <div className="wallet-addr">{shortAddr(address)}</div>
          <div className="wallet-chain">{chain}</div>
        </div>
        <div className="header-actions">
          <button
            className="copy-btn"
            onClick={() => navigator.clipboard.writeText(address)}
          >
            📋 复制地址
          </button>
        </div>
      </div>

      {/* Stats summary */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">总持仓市值</div>
          <div className="stat-value">{formatUsd(totalValue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">已实现盈亏</div>
          <div className="stat-value" style={{ color: realized >= 0 ? '#10B981' : '#EF4444' }}>
            {realized >= 0 ? '+' : ''}{formatUsd(realized)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">未实现盈亏</div>
          <div className="stat-value" style={{ color: unrealized >= 0 ? '#10B981' : '#EF4444' }}>
            {unrealized >= 0 ? '+' : ''}{formatUsd(unrealized)}
          </div>
        </div>
        {stats && (
          <div className="stat-card">
            <div className="stat-label">胜率</div>
            <div className="stat-value">{(toNum(stats.winrate) * 100).toFixed(0)}%</div>
          </div>
        )}
      </div>

      {/* Sub tabs */}
      <div className="sub-tabs">
        <button
          className={`sub-tab ${subTab === 'holdings' ? 'active' : ''}`}
          onClick={() => setSubTab('holdings')}
        >
          持仓 ({holdings.length})
        </button>
        <button
          className={`sub-tab ${subTab === 'activity' ? 'active' : ''}`}
          onClick={() => setSubTab('activity')}
        >
          交易记录 ({activities.length})
        </button>
      </div>

      {/* Content */}
      <div className="sub-content">
        {subTab === 'holdings' && holdings.length === 0 && (
          <div className="empty-state">暂无持仓数据</div>
        )}
        {subTab === 'holdings' && holdings.map((h, i) => (
          <HoldingCard key={`${h.token.address}-${i}`} h={h} />
        ))}

        {subTab === 'activity' && activities.length === 0 && (
          <div className="empty-state">暂无交易记录</div>
        )}
        {subTab === 'activity' && activities.map((a, i) => (
          <ActivityRow key={`${a.transaction_hash}-${i}`} a={a} />
        ))}
      </div>

      <style jsx>{`
        .wallet-panel { display: flex; flex-direction: column; gap: 14px; }
        .header-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #ffffff;
          padding: 14px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }
        .wallet-icon { font-size: 32px; }
        .wallet-info { flex: 1; }
        .wallet-addr { font-size: 14px; font-weight: 700; color: #111827; font-family: monospace; }
        .wallet-chain { font-size: 12px; color: #6b7280; margin-top: 2px; }
        .header-actions { display: flex; gap: 6px; }
        .copy-btn {
          padding: 5px 10px;
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          font-family: inherit;
          color: #374151;
          transition: background 150ms;
        }
        .copy-btn:hover { background: #e5e7eb; }
        .stats-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .stat-card {
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .stat-label { font-size: 11px; color: #9ca3af; }
        .stat-value { font-size: 15px; font-weight: 700; color: #111827; }
        .sub-tabs {
          display: flex;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        .sub-tab {
          flex: 1;
          padding: 8px;
          background: transparent;
          border: none;
          font-size: 12px;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          font-family: inherit;
        }
        .sub-tab.active { background: #4f46e5; color: #ffffff; font-weight: 600; }
        .sub-content { display: flex; flex-direction: column; gap: 8px; }
        .holding-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 12px;
        }
        .holding-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .token-symbol { font-size: 14px; font-weight: 700; color: #111827; }
        .holding-addr { font-size: 11px; color: #9ca3af; font-family: monospace; }
        .holding-metrics {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px 12px;
          margin-bottom: 8px;
        }
        .hm-item { display: flex; justify-content: space-between; }
        .hm-label { font-size: 11px; color: #9ca3af; }
        .hm-value { font-size: 11px; font-weight: 600; color: #111827; }
        .holding-footer {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #9ca3af;
        }
        .activity-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 10px 12px;
        }
        .activity-row.buy { border-left: 3px solid #10b981; }
        .activity-row.sell { border-left: 3px solid #ef4444; }
        .act-left { display: flex; align-items: center; gap: 8px; }
        .act-type {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
        }
        .type-buy { background: #d1fae5; color: #065f46; }
        .type-sell { background: #fee2e2; color: #991b1b; }
        .act-symbol { font-size: 13px; font-weight: 600; color: #111827; }
        .act-right { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
        .act-amount { font-size: 13px; font-weight: 700; color: #111827; }
        .act-time { font-size: 10px; color: #9ca3af; }
        .empty-state {
          text-align: center;
          padding: 24px;
          color: #9ca3af;
          font-size: 13px;
        }
        .loading-state, .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          gap: 12px;
          color: #6b7280;
          font-size: 13px;
        }
        .spinner {
          width: 28px; height: 28px;
          border: 3px solid #e5e7eb;
          border-top-color: #4f46e5;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
