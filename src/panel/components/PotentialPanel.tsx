import React, { useState, useEffect, useRef } from 'react';
import type { ApiResponse } from '../../shared/types';
import { ScoreRing } from './ScoreRing';
import { bydfWalletSearch } from '../../shared/gmgn';

interface Props {
  data: ApiResponse;
  onRefresh: () => void;
}

const REC_MAP: Record<string, { label: string; color: string }> = {
  buy: { label: '✅ 建议入场', color: '#10B981' },
  watch: { label: '⏳ 建议观望', color: '#F59E0B' },
  avoid: { label: '❌ 建议回避', color: '#EF4444' },
};

const DIM_LABELS: Record<string, string> = {
  liquidity: '流动性质量',
  community: '社区活跃度',
  holder_health: '持仓健康度',
  momentum: '价格动能',
};

function toNum(v: number | string | undefined | null, fallback = 0): number {
  if (v === undefined || v === null) return fallback;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return isNaN(n) ? fallback : n;
}

function shortAddr(addr: string): string {
  return addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';
}

function formatUsd(v: number | string | undefined | null): string {
  const n = toNum(v);
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

function tagBadge(tag: string): string {
  if (tag === 'smart_degen') return '🔶 聪明钱';
  if (tag === 'renowned') return '⭐ KOL';
  if (tag === 'sniper') return '🎯 Sniper';
  if (tag === 'bundler') return '📦 Bundler';
  if (tag === 'rat_trader') return '🐀 Rat';
  if (tag === 'whale') return '🐋 Whale';
  if (tag === 'kol') return '⭐ KOL';
  if (tag === 'top_holder') return '🏆 Top Holder';
  if (tag === 'paper_hands') return '📄 Paper';
  if (tag === 'diamond_hands') return '💎 Diamond';
  return tag;
}

function WalletCard({ holder, rank, chain }: { holder: ApiResponse['holders'][0]; rank: number; chain: string }) {
  const [hasLink, setHasLink] = useState(false);

  useEffect(() => {
    if (!holder.address) return;
    bydfWalletSearch(holder.address).then(setHasLink);
  }, [holder.address]);

  const profit = toNum(holder.profit);
  const unrealized = toNum(holder.unrealized_profit);
  const profitColor = profit > 0 ? '#10B981' : profit < 0 ? '#EF4444' : '#6B7280';
  const unrealizedColor = unrealized > 0 ? '#10B981' : unrealized < 0 ? '#EF4444' : '#6B7280';
  const bydfiUrl = `https://www.bydfi.com/zh/moonx/trade/rank/${chain}/detail/${holder.address}`;

  return (
    <div className="wallet-card">
      <div className="wallet-header">
        <span className="rank-badge">#{rank}</span>
        {hasLink && holder.address ? (
          <a className="wallet-name" href={bydfiUrl} target="_blank" rel="noopener noreferrer">
            {holder.name || shortAddr(holder.address)}
          </a>
        ) : (
          <span className="wallet-name">{holder.name || shortAddr(holder.address)}</span>
        )}
        <div className="wallet-tags">
          {holder.tags?.slice(0, 2).map((t) => (
            <span key={t} className="tag">{tagBadge(t)}</span>
          ))}
          {holder.maker_token_tags?.slice(0, 1).map((t) => (
            <span key={t} className="tag tag-yellow">{tagBadge(t)}</span>
          ))}
        </div>
      </div>
      <div className="wallet-metrics">
        <div className="wm-item">
          <span className="wm-label">持仓占比</span>
          <span className="wm-value">{(toNum(holder.amount_percentage) * 100).toFixed(2)}%</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">已实现盈亏</span>
          <span className="wm-value" style={{ color: profitColor }}>{profit >= 0 ? '+' : ''}{formatUsd(profit)}</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">未实现盈亏</span>
          <span className="wm-value" style={{ color: unrealizedColor }}>{unrealized >= 0 ? '+' : ''}{formatUsd(unrealized)}</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">持仓市值</span>
          <span className="wm-value">{formatUsd(holder.usd_value)}</span>
        </div>
      </div>
      <div className="wallet-footer">
        {holder.twitter_username && (
          <span className="twitter-link">@{holder.twitter_username}</span>
        )}
        <span className="wallet-addr">{shortAddr(holder.address)}</span>
      </div>
    </div>
  );
}

function TraderCard({ trader, rank, chain }: { trader: ApiResponse['traders'][0]; rank: number; chain: string }) {
  const [hasLink, setHasLink] = useState(false);

  useEffect(() => {
    if (!trader.address) return;
    bydfWalletSearch(trader.address).then(setHasLink);
  }, [trader.address]);

  const profit = toNum(trader.profit);
  const unrealized = toNum(trader.unrealized_profit);
  const profitColor = profit > 0 ? '#10B981' : profit < 0 ? '#EF4444' : '#6B7280';
  const bydfiUrl = `https://www.bydfi.com/zh/moonx/trade/rank/${chain}/detail/${trader.address}`;

  return (
    <div className="wallet-card trader-card">
      <div className="wallet-header">
        <span className="rank-badge">#{rank}</span>
        {hasLink && trader.address ? (
          <a className="wallet-name" href={bydfiUrl} target="_blank" rel="noopener noreferrer">
            {trader.name || shortAddr(trader.address)}
          </a>
        ) : (
          <span className="wallet-name">{trader.name || shortAddr(trader.address)}</span>
        )}
        <div className="wallet-tags">
          {trader.tags?.slice(0, 2).map((t) => (
            <span key={t} className="tag">{tagBadge(t)}</span>
          ))}
        </div>
      </div>
      <div className="wallet-metrics">
        <div className="wm-item">
          <span className="wm-label">总盈亏</span>
          <span className="wm-value" style={{ color: profitColor }}>{profit >= 0 ? '+' : ''}{formatUsd(profit)}</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">未实现</span>
          <span className="wm-value" style={{ color: unrealized >= 0 ? '#10B981' : '#EF4444' }}>{unrealized >= 0 ? '+' : ''}{formatUsd(unrealized)}</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">买量</span>
          <span className="wm-value">{formatUsd(trader.buy_volume_cur)}</span>
        </div>
        <div className="wm-item">
          <span className="wm-label">卖量</span>
          <span className="wm-value">{formatUsd(trader.sell_volume_cur)}</span>
        </div>
      </div>
      <div className="wallet-footer">
        {trader.twitter_username && (
          <span className="twitter-link">@{trader.twitter_username}</span>
        )}
        <span className="wallet-addr">{shortAddr(trader.address)}</span>
      </div>
    </div>
  );
}

type SubTab = 'holders' | 'traders';

export function PotentialPanel({ data, onRefresh }: Props) {
  const ai = data.ai;
  const rec = REC_MAP[ai.recommendation] || REC_MAP.watch;
  const [cooldown, setCooldown] = useState(0);
  const [subTab, setSubTab] = useState<SubTab>('holders');
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setInterval(() => {
        setCooldown((c) => {
          if (c <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [cooldown]);

  const handleRefresh = () => {
    if (cooldown > 0) return;
    onRefresh();
    setCooldown(30);
  };

  const holders = data.holders || [];
  const traders = data.traders || [];

  // Smart money & KOL breakdown
  const smartHolders = holders.filter((h) => h.tags?.includes('smart_degen'));
  const kolHolders = holders.filter((h) => h.tags?.includes('renowned') || h.tags?.includes('kol'));
  const smartTraders = traders.filter((t) => t.tags?.includes('smart_degen'));
  const kolTraders = traders.filter((t) => t.tags?.includes('renowned') || t.tags?.includes('kol'));

  const smartVolume = smartTraders.reduce((s, t) => s + toNum(t.buy_volume_cur) + toNum(t.sell_volume_cur), 0);
  const smartProfit = smartTraders.reduce((s, t) => s + toNum(t.profit), 0);
  const kolProfit = kolTraders.reduce((s, t) => s + toNum(t.profit), 0);

  return (
    <div className="potential">
      {/* AI Score Section */}
      <div className="score-section">
        <ScoreRing score={ai.score} size={120} />
        <div className="score-meta">
          <div className="rec-badge" style={{ color: rec.color }}>
            {rec.label}
          </div>
          <div className="timestamp">
            {ai.analyzed_at
              ? `分析时间: ${new Date(ai.analyzed_at).toLocaleTimeString('zh-CN')}`
              : ''}
          </div>
        </div>
      </div>

      {/* Dimension Scores */}
      <div className="dimensions">
        {Object.entries(ai.dimension_scores).map(([key, score]) => (
          <div key={key} className="dim-card">
            <div className="dim-header">
              <span className="dim-name">{DIM_LABELS[key] || key}</span>
              <span className="dim-score">{score}</span>
            </div>
            <div className="dim-bar">
              <div
                className="dim-bar-fill"
                style={{
                  width: `${score}%`,
                  backgroundColor: score >= 70 ? '#10B981' : score >= 40 ? '#F59E0B' : '#EF4444',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Smart Money & KOL Summary */}
      <div className="section-block">
        <div className="section-title">📊 聪明钱 & KOL 概览</div>
        <div className="sm-grid">
          <div className="sm-card sm-smart">
            <div className="sm-count">{smartHolders.length}</div>
            <div className="sm-label">聪明钱持仓地址</div>
            <div className="sm-sub">Trader {smartTraders.length} 个</div>
          </div>
          <div className="sm-card sm-kol">
            <div className="sm-count">{kolHolders.length}</div>
            <div className="sm-label">KOL 持仓地址</div>
            <div className="sm-sub">Trader {kolTraders.length} 个</div>
          </div>
          <div className="sm-card sm-profit">
            <div className="sm-count" style={{ color: smartProfit >= 0 ? '#10B981' : '#EF4444' }}>
              {smartProfit >= 0 ? '+' : ''}{formatUsd(smartProfit)}
            </div>
            <div className="sm-label">聪明钱总盈亏</div>
            <div className="sm-sub">交易量 {formatUsd(smartVolume)}</div>
          </div>
          <div className="sm-card sm-kolprofit">
            <div className="sm-count" style={{ color: kolProfit >= 0 ? '#10B981' : '#EF4444' }}>
              {kolProfit >= 0 ? '+' : ''}{formatUsd(kolProfit)}
            </div>
            <div className="sm-label">KOL 总盈亏</div>
          </div>
        </div>
      </div>

      {/* Wallet / Trader List */}
      <div className="section-block">
        <div className="section-title">👛 持仓 & 交易分析</div>
        <div className="sub-tab-bar">
          <button
            className={`sub-tab ${subTab === 'holders' ? 'active' : ''}`}
            onClick={() => setSubTab('holders')}
          >
            深度持仓分析 ({holders.length})
          </button>
          <button
            className={`sub-tab ${subTab === 'traders' ? 'active' : ''}`}
            onClick={() => setSubTab('traders')}
          >
            聪明钱画像 ({traders.length})
          </button>
        </div>

        <div className="wallet-list">
          {subTab === 'holders' && holders.length > 0 && holders.map((h, i) => (
            <WalletCard key={h.address} holder={h} rank={i + 1} chain={data.token.chain} />
          ))}
          {subTab === 'holders' && holders.length === 0 && (
            <div className="empty-hint">暂无持仓数据</div>
          )}

          {subTab === 'traders' && traders.length > 0 && traders.map((t, i) => (
            <TraderCard key={t.address} trader={t} rank={i + 1} chain={data.token.chain} />
          ))}
          {subTab === 'traders' && traders.length === 0 && (
            <div className="empty-hint">暂无交易数据</div>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="summary">{ai.summary}</div>

      {/* Refresh */}
      <button
        className="refresh-btn"
        onClick={handleRefresh}
        disabled={cooldown > 0}
        style={{ opacity: cooldown > 0 ? 0.5 : 1 }}
      >
        {cooldown > 0 ? `刷新 (${cooldown}s)` : '🔄 重新分析'}
      </button>

      <style jsx>{`
        .potential { display: flex; flex-direction: column; gap: 16px; }
        .score-section {
          display: flex;
          align-items: center;
          gap: 20px;
          background: #ffffff;
          padding: 16px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }
        .score-meta { display: flex; flex-direction: column; gap: 6px; }
        .rec-badge { font-size: 16px; font-weight: 700; }
        .timestamp { font-size: 12px; color: #9ca3af; }
        .dimensions { display: flex; flex-direction: column; gap: 10px; }
        .dim-card {
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        .dim-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .dim-name { font-size: 13px; font-weight: 600; color: #374151; }
        .dim-score { font-size: 13px; font-weight: 700; color: #111827; }
        .dim-bar {
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }
        .dim-bar-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 500ms ease-out;
        }
        .section-block { display: flex; flex-direction: column; gap: 10px; }
        .section-title {
          font-size: 13px; font-weight: 700; color: #374151; padding: 0 2px;
        }
        .sm-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .sm-card {
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .sm-count {
          font-size: 18px; font-weight: 800; color: #111827;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sm-label { font-size: 11px; color: #6b7280; font-weight: 500; }
        .sm-sub { font-size: 10px; color: #9ca3af; }
        .sub-tab-bar {
          display: flex;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        .sub-tab {
          flex: 1;
          padding: 8px 6px;
          background: transparent;
          border: none;
          font-size: 12px;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          font-family: inherit;
          transition: all 150ms;
        }
        .sub-tab.active {
          background: #4f46e5;
          color: #ffffff;
          font-weight: 600;
        }
        .wallet-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 400px;
          overflow-y: auto;
        }
        .wallet-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 10px 12px;
        }
        .trader-card { border-left: 3px solid #f59e0b; }
        .wallet-header {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
          flex-wrap: wrap;
        }
        .rank-badge {
          font-size: 11px;
          font-weight: 700;
          color: #6b7280;
          background: #f3f4f6;
          padding: 1px 5px;
          border-radius: 4px;
          flex-shrink: 0;
        }
        .wallet-name {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        a.wallet-name {
          text-decoration: none;
          border-bottom: 1px dashed transparent;
          transition: color 150ms, border-color 150ms;
          cursor: pointer;
        }
        a.wallet-name:hover {
          color: #4f46e5;
          border-bottom-color: #4f46e5;
        }
        .wallet-tags { display: flex; gap: 4px; flex-wrap: wrap; }
        .tag {
          font-size: 10px;
          padding: 1px 5px;
          background: #dbeafe;
          color: #1d4ed8;
          border-radius: 4px;
          font-weight: 500;
          white-space: nowrap;
        }
        .tag-yellow { background: #fef3c7; color: #92400e; }
        .wallet-metrics {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px 12px;
          margin-bottom: 6px;
        }
        .wm-item { display: flex; justify-content: space-between; align-items: center; }
        .wm-label { font-size: 11px; color: #9ca3af; }
        .wm-value { font-size: 11px; font-weight: 600; color: #111827; }
        .wallet-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .twitter-link { font-size: 11px; color: #4f46e5; }
        .wallet-addr { font-size: 10px; color: #9ca3af; font-family: monospace; }
        .empty-hint {
          text-align: center;
          padding: 20px;
          color: #9ca3af;
          font-size: 13px;
        }
        .summary {
          font-size: 13px;
          color: #374151;
          line-height: 1.7;
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        .refresh-btn {
          padding: 10px;
          background: #ffffff;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #374151;
          cursor: pointer;
          font-family: inherit;
          transition: background 150ms;
        }
        .refresh-btn:hover:not([disabled]) { background: #f3f4f6; }
      `}</style>
    </div>
  );
}
