import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Chain } from '../../shared/types';
import type { GmgnTrendingToken } from '../../shared/gmgn';

interface MarketCapFilterOption {
  value: string;
  label: string;
  min?: number;
  max?: number;
}

const MARKET_CAP_FILTERS: MarketCapFilterOption[] = [
  { value: 'gte_100k', label: '全部 ≥10w 美金', min: 100_000 },
  { value: '100k_500k', label: '>10w 且 ≤50w 美金', min: 100_000, max: 500_000 },
  { value: '500k_2m', label: '>50w 且 ≤200w 美金', min: 500_000, max: 2_000_000 },
  { value: '2m_50m', label: '>200w 且 ≤5000w 美金', min: 2_000_000, max: 50_000_000 },
  { value: 'gt_5m', label: '>500w 美金', min: 5_000_000 },
];

function formatUsd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(6)}`;
}

function timeAgo(ts: number): string {
  const diff = Math.floor(Date.now() / 1000) - ts;
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function getBydfiTokenUrl(chain: Chain, address: string): string {
  const chainName = chain === 'solana' ? 'sol' : 'bsc';
  return `https://gmgn.ai/${chainName}/token/${address}`;
}

export function AnomalyPanel({ chain }: Props) {
  const [tokens, setTokens] = useState<GmgnTrendingToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [marketCapFilter, setMarketCapFilter] = useState(MARKET_CAP_FILTERS[0]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchTrending = useCallback(async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_TRENDING_TOKENS',
        payload: {
          chain,
          marketCapMin: marketCapFilter.min,
          marketCapMax: marketCapFilter.max,
        },
      });
      if (response?.error) {
        setError(response.error);
      } else {
        setTokens(response.tokens || []);
        setError(null);
      }
    } catch {
      setError('获取异动数据失败');
    } finally {
      setLoading(false);
      setLastUpdate(Date.now());
    }
  }, [chain, marketCapFilter]);

  useEffect(() => {
    if (paused) return;
    fetchTrending();
    intervalRef.current = setInterval(fetchTrending, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchTrending, paused]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const togglePause = () => setPaused((p) => !p);

  const handleMarketCapFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = MARKET_CAP_FILTERS.find((option) => option.value === event.target.value) || MARKET_CAP_FILTERS[0];
    setMarketCapFilter(next);
    setLoading(true);
  };

  return (
    <div className="anomaly">
      <div className="anomaly-header">
        <div className="monitor-header-left">
          <span className="live-dot" style={{ backgroundColor: paused ? '#9CA3AF' : '#10B981' }} />
          <span className="header-title">{paused ? '已暂停' : '实时监控中'}</span>
          <span className="update-time">
            {lastUpdate ? new Date(lastUpdate).toLocaleTimeString('zh-CN') : ''}
          </span>
        </div>
        <div className="anomaly-controls">
          <label className="market-cap-filter">
            <span>市值过滤</span>
            <select value={marketCapFilter.value} onChange={handleMarketCapFilterChange}>
              {MARKET_CAP_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <button className="pause-btn" onClick={togglePause}>
            {paused ? '▶ 继续' : '⏸ 暂停'}
          </button>
        </div>
      </div>

      {loading && tokens.length === 0 && (
        <div className="loading-box">
          <div className="spinner" />
          <span>加载异动数据...</span>
        </div>
      )}

      {error && tokens.length === 0 && (
        <div className="error-box">⚠️ {error}</div>
      )}

      <div className="token-list">
        {tokens.map((token, i) => (
          <div key={token.address} className="token-card">
            <div className="card-top">
              <div className="rank">#{i + 1}</div>
              <div className="token-info">
                <a
                  className="token-name"
                  href={getBydfiTokenUrl(chain, token.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {token.name}
                </a>
              </div>
              <div className="change-5m" style={{
                color: token.price_change_percent5m >= 0 ? '#10B981' : '#EF4444',
                backgroundColor: token.price_change_percent5m >= 0 ? '#D1FAE5' : '#FEE2E2',
              }}>
                {token.price_change_percent5m >= 0 ? '▲' : '▼'}
                {' '}{Math.abs(token.price_change_percent5m).toFixed(1)}%
              </div>
            </div>
            <div className="card-metrics">
              <div className="metric">
                <span className="m-label">价格</span>
                <span className="m-value">{formatUsd(token.price)}</span>
              </div>
              <div className="metric">
                <span className="m-label">市值</span>
                <span className="m-value">{formatUsd(token.market_cap)}</span>
              </div>
              <div className="metric">
                <span className="m-label">流动性</span>
                <span className="m-value">{formatUsd(token.liquidity)}</span>
              </div>
              <div className="metric">
                <span className="m-label">Swaps</span>
                <span className="m-value">{token.swaps}</span>
              </div>
            </div>
            <div className="card-footer">
              <div className="footer-tags">
                {token.volume >= 10000 && (
                  <span className="tag tag-bigbuy tag-with-tip" data-tip={`大单买入量: ${formatUsd(token.volume)}`}>🐋 大单买入</span>
                )}
                {token.price_change_percent5m >= 20 && (
                  <span className="tag tag-fast tag-with-tip" data-tip={`5分钟涨幅 +${token.price_change_percent5m.toFixed(1)}%`}>⚡ 快速涨幅</span>
                )}
                {token.smart_degen_count > 0 && (
                  <span className="tag tag-smart">🧠 {token.smart_degen_count}</span>
                )}
                {token.renowned_count > 0 && (
                  <span className="tag tag-kol">⭐ {token.renowned_count}</span>
                )}
                {token.hot_level > 0 && (
                  <span className="tag tag-hot">🔥 {token.hot_level}</span>
                )}
                {token.launchpad_platform && (
                  <span className="tag tag-platform">{token.launchpad_platform}</span>
                )}
              </div>
              <div className="footer-right">
                <span className="change-1h" style={{
                  color: token.price_change_percent1h >= 0 ? '#10B981' : '#EF4444',
                }}>
                  1h {token.price_change_percent1h >= 0 ? '+' : ''}{token.price_change_percent1h.toFixed(1)}%
                </span>
                {token.creation_timestamp > 0 && (
                  <span className="age">{timeAgo(token.creation_timestamp)}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {!loading && tokens.length === 0 && !error && (
        <div className="empty-box">暂无异动数据</div>
      )}

      <style jsx>{`
        .anomaly {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .anomaly-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          background: #ffffff;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        .header-left {
          display: flex;
          align-items: flex-start;
          gap: 6px;
        }
        .monitor-header-left {
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;
          flex-direction: row;
        }
        .anomaly-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 0 0 auto;
        }
        .market-cap-filter {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #6B7280;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }
        .market-cap-filter select {
          height: 26px;
          max-width: 164px;
          padding: 2px 22px 2px 8px;
          border: 1px solid #D1D5DB;
          border-radius: 6px;
          background: #F9FAFB;
          color: #374151;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .header-title {
          font-size: 12px;
          font-weight: 600;
          color: #374151;
        }
        .update-time {
          font-size: 10px;
          color: #9CA3AF;
        }
        .pause-btn {
          padding: 4px 10px;
          font-size: 11px;
          font-weight: 600;
          color: #4F46E5;
          background: #EEF2FF;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-family: inherit;
          white-space: nowrap;
        }
        .pause-btn:hover {
          background: #E0E7FF;
        }
        .loading-box, .empty-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 16px;
          color: #9CA3AF;
          gap: 8px;
          font-size: 13px;
        }
        .spinner {
          width: 24px;
          height: 24px;
          border: 3px solid #e5e7eb;
          border-top-color: #4f46e5;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .error-box {
          padding: 12px;
          background: #FEF2F2;
          color: #EF4444;
          border-radius: 8px;
          font-size: 12px;
          text-align: center;
        }
        .token-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .token-card {
          background: #ffffff;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          padding: 10px 12px;
        }
        .card-top {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }
        .rank {
          font-size: 11px;
          font-weight: 700;
          color: #9CA3AF;
          min-width: 28px;
        }
        .token-info {
          flex: 1;
          overflow: hidden;
        }
        .token-name {
          font-size: 13px;
          font-weight: 700;
          color: #111827;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          text-decoration: none;
          cursor: pointer;
          display: inline-block;
          max-width: 100%;
        }
        .token-name:hover {
          color: #4F46E5;
          text-decoration: underline;
        }
        .change-5m {
          font-size: 11px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 4px;
          white-space: nowrap;
        }
        .card-metrics {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 1fr;
          gap: 4px;
          margin-bottom: 6px;
        }
        .metric {
          display: flex;
          flex-direction: column;
          gap: 1px;
        }
        .m-label {
          font-size: 9px;
          color: #9CA3AF;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
        .m-value {
          font-size: 11px;
          font-weight: 600;
          color: #374151;
        }
        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .footer-tags {
          display: flex;
          gap: 4px;
          flex-wrap: wrap;
        }
        .tag {
          font-size: 9px;
          padding: 1px 5px;
          border-radius: 3px;
          font-weight: 600;
        }
        .tag-bigbuy {
          background: #DBEAFE;
          color: #2563EB;
        }
        .tag-fast {
          background: #FEF3C7;
          color: #D97706;
        }
        .tag-with-tip {
          position: relative;
        }
        .tag-with-tip::after {
          content: attr(data-tip);
          position: absolute;
          bottom: calc(100% + 4px);
          left: 50%;
          transform: translateX(-50%);
          padding: 4px 8px;
          background: #1F2937;
          color: #F9FAFB;
          font-size: 10px;
          font-weight: 500;
          border-radius: 4px;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: opacity 150ms;
          z-index: 10;
        }
        .tag-with-tip:hover::after {
          opacity: 1;
        }
        .tag-smart {
          background: #FEF3C7;
          color: #D97706;
        }
        .tag-kol {
          background: #EDE9FE;
          color: #7C3AED;
        }
        .tag-hot {
          background: #FEE2E2;
          color: #EF4444;
        }
        .tag-platform {
          background: #F3F4F6;
          color: #6B7280;
        }
        .footer-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .change-1h {
          font-size: 11px;
          font-weight: 600;
        }
        .age {
          font-size: 10px;
          color: #9CA3AF;
        }
        @media (max-width: 420px) {
          .anomaly-header {
            align-items: stretch;
            flex-direction: column;
          }
          .anomaly-controls {
            justify-content: space-between;
          }
          .market-cap-filter {
            flex: 1;
          }
          .market-cap-filter select {
            flex: 1;
            max-width: none;
          }
        }
      `}</style>
    </div>
  );
}
