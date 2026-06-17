import React from 'react';
import type { ApiResponse } from '../../shared/types';

interface Props {
  data: ApiResponse;
}

function toNum(v: number | string | undefined | null, fallback = 0): number {
  if (v === undefined || v === null) return fallback;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return isNaN(n) ? fallback : n;
}

function formatUsd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(4)}`;
}

function pctChange(val: number): React.ReactNode {
  if (val === 0) return <span className="neutral">0.00%</span>;
  const positive = val > 0;
  return (
    <span className={positive ? 'up' : 'down'}>
      {positive ? '▲' : '▼'} {Math.abs(val).toFixed(2)}%
    </span>
  );
}

export function OnchainPanel({ data }: Props) {
  const oc = data.onchain;

  const price = toNum(oc.price_usd);
  const marketCap = toNum(oc.market_cap);
  const fdv = toNum(oc.fdv);
  const liquidity = toNum(oc.liquidity_usd);
  const volume24h = toNum(oc.volume_24h);
  const buyVol = toNum(oc.buy_volume_24h);
  const sellVol = toNum(oc.sell_volume_24h);
  const top10Pct = toNum(oc.top10_holding_pct);
  const priceChange1h = toNum(oc.price_change_1h);
  const priceChange24h = toNum(oc.price_change_24h);

  const liqRatio = marketCap > 0 ? ((liquidity / marketCap) * 100).toFixed(1) : '--';
  const volumeBarPct = volume24h > 0 ? (buyVol / volume24h) * 100 : 50;

  return (
    <div className="onchain">
      <div className="price-section">
        <div className="price">${price < 0.01 ? price.toFixed(8) : price.toFixed(4)}</div>
        <div className="price-changes">
          <span className="change-item">1h {pctChange(priceChange1h)}</span>
          <span className="change-item">24h {pctChange(priceChange24h)}</span>
        </div>
      </div>

      <div className="metrics">
        <div className="metric-card">
          <span className="metric-label">市值</span>
          <span className="metric-value">{formatUsd(marketCap)}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">FDV</span>
          <span className="metric-value">{formatUsd(fdv)}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">流动性</span>
          <span className="metric-value">{formatUsd(liquidity)}</span>
          <span className="metric-sub">占比 {liqRatio}%</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">24h 交易量</span>
          <span className="metric-value">{formatUsd(volume24h)}</span>
          <div className="volume-bar">
            <div className="volume-buy" style={{ width: `${volumeBarPct}%` }} />
          </div>
          <span className="metric-sub">
            买 {formatUsd(buyVol)} / 卖 {formatUsd(sellVol)}
          </span>
        </div>
      </div>

      <div className="section-title">交易对信息</div>
      <div className="info-card">
        <div className="info-row">
          <span className="info-label">DEX</span>
          <span className="info-value">{oc.dex_name || '--'}</span>
        </div>
        <div className="info-row">
          <span className="info-label">交易对</span>
          <span className="info-value mono">{oc.pair_address
            ? `${oc.pair_address.slice(0, 8)}...${oc.pair_address.slice(-6)}`
            : '--'}</span>
        </div>
      </div>

      <div className="section-title">持仓分布</div>
      <div className="info-card">
        <div className="info-row">
          <span className="info-label">前10持仓占比</span>
          <span className={`info-value ${top10Pct > 60 ? 'warn' : ''}`}>
            {top10Pct.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="section-title">合约信息</div>
      <div className="info-card">
        <div className="info-row">
          <span className="info-label">开源验证</span>
          <span className="info-value">{oc.contract_verified ? '✅ 已验证' : '❌ 未验证'}</span>
        </div>
        {oc.audit_info && (
          <div className="info-row">
            <span className="info-label">审计机构</span>
            <span className="info-value">{oc.audit_info}</span>
          </div>
        )}
        <div className="info-row">
          <span className="info-label">创建时间</span>
          <span className="info-value">
            {oc.created_at ? new Date(oc.created_at).toLocaleString('zh-CN') : '--'}
          </span>
        </div>
      </div>

      <style jsx>{`
        .onchain { display: flex; flex-direction: column; gap: 14px; }
        .price-section {
          background: #ffffff;
          padding: 16px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }
        .price { font-size: 24px; font-weight: 800; color: #111827; }
        .price-changes { display: flex; gap: 16px; margin-top: 6px; }
        .change-item { font-size: 13px; color: #6b7280; }
        .change-item :global(.up) { color: #10b981; font-weight: 600; }
        .change-item :global(.down) { color: #ef4444; font-weight: 600; }
        .change-item :global(.neutral) { color: #6b7280; }
        .up { color: #10b981; font-weight: 600; }
        .down { color: #ef4444; font-weight: 600; }
        .neutral { color: #6b7280; }
        .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .metric-card {
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .metric-label {
          font-size: 11px;
          color: #9ca3af;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .metric-value { font-size: 14px; font-weight: 700; color: #111827; }
        .metric-sub { font-size: 11px; color: #9ca3af; }
        .volume-bar {
          height: 3px;
          background: #ef4444;
          border-radius: 2px;
          overflow: hidden;
          margin-top: 2px;
        }
        .volume-buy {
          height: 100%;
          background: #10b981;
          border-radius: 2px;
        }
        .section-title {
          font-size: 13px;
          font-weight: 700;
          color: #374151;
          margin-top: 4px;
        }
        .info-card {
          background: #ffffff;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          overflow: hidden;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          border-bottom: 1px solid #f3f4f6;
        }
        .info-row:last-child { border-bottom: none; }
        .info-label { font-size: 12px; color: #6b7280; }
        .info-value { font-size: 12px; color: #111827; font-weight: 500; }
        .info-value.mono { font-family: monospace; }
        .info-value.warn { color: #ef4444; }
      `}</style>
    </div>
  );
}
