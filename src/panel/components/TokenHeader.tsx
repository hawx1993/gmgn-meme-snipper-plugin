import React, { useState } from 'react';
import type { Chain } from '../../shared/types';
import { CHAIN_CONFIG, getBydfiUrl } from '../../shared/constants';

interface TokenHeaderProps {
  name?: string;
  symbol?: string;
  chain: Chain;
  address: string;
  isFavorited?: boolean;
  onManualAddressSubmit?: (address: string) => void;
  onClearAddress?: () => void;
  onToggleFavorite?: () => void;
}

export function TokenHeader({ name, symbol, chain, address, isFavorited, onManualAddressSubmit, onClearAddress, onToggleFavorite }: TokenHeaderProps) {
  const config = CHAIN_CONFIG[chain];
  const shortAddr = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '';
  const [copied, setCopied] = useState(false);
  const [manualAddress, setManualAddress] = useState('');

  const copyAddress = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleManualSubmit = () => {
    const trimmed = manualAddress.trim();
    if (!trimmed || !onManualAddressSubmit) return;
    onManualAddressSubmit(trimmed);
    setManualAddress('');
  };

  return (
    <div className="header">
      <div className="header-left">
        <div className="token-info">
          <span className="token-name">{name || 'Loading...'}</span>
          {symbol && <span className="token-symbol">/ ${symbol}</span>}
        </div>
        <div className="meta-row">
          <span className="chain-badge" style={{ backgroundColor: config.color }}>
            {config.badge}
          </span>
          {address && (
            <span className="address" onClick={copyAddress} title={address}>
              {shortAddr} {copied ? '✓' : '📋'}
            </span>
          )}
        </div>
        <div className="manual-row">
          <div className="address-input-wrap">
            <input
              className="address-input"
              value={manualAddress}
              onChange={(e) => setManualAddress(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleManualSubmit();
              }}
              placeholder="请输入合约地址"
            />
            <button className="address-submit" onClick={handleManualSubmit}>
              分析
            </button>
            {address && (
              <button className="address-clear" onClick={onClearAddress}>
                清空地址
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="header-actions">
        {address && (
          <button
            className={`fav-btn ${isFavorited ? 'fav-btn--active' : ''}`}
            onClick={onToggleFavorite}
            title={isFavorited ? '取消收藏' : '添加收藏'}
          >
            {isFavorited ? '★' : '☆'} {isFavorited ? '已收藏' : '收藏'}
          </button>
        )}
        {address ? (
          <a
            className="trade-btn"
            href={getBydfiUrl(chain, address)}
            target="_blank"
            rel="noopener noreferrer"
          >
            🚀 去 BYDFi 交易
          </a>
        ) : (
          <a
            className="trade-btn"
            href="https://gmgn.ai/trend?chain=sol&ref=30nqIDyD"
            target="_blank"
            rel="noopener noreferrer"
          >
            打开 gmgn 热门市场
          </a>
        )}
      </div>
      <style jsx>{`
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 14px 16px;
          background: #ffffff;
          border-bottom: 1px solid #e5e7eb;
        }
        .header-left { display: flex; flex-direction: column; gap: 6px; }
        .token-info { display: flex; align-items: baseline; gap: 6px; }
        .token-name { font-size: 16px; font-weight: 700; color: #111827; }
        .token-symbol { font-size: 13px; color: #6b7280; }
        .meta-row { display: flex; align-items: center; gap: 8px; }
        .chain-badge {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          color: #ffffff;
        }
        .address {
          font-size: 12px;
          color: #9ca3af;
          font-family: monospace;
          cursor: pointer;
          transition: color 150ms;
        }
        .address:hover { color: #4f46e5; }
        .address-input-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .address-input {
          width: 170px;
          padding: 4px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 12px;
          outline: none;
        }
        .address-input:focus {
          border-color: #4f46e5;
          box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.12);
        }
        .address-submit {
          padding: 4px 8px;
          font-size: 12px;
          border: none;
          border-radius: 6px;
          background: #4f46e5;
          color: #ffffff;
          cursor: pointer;
          transition: background 150ms;
        }
        .address-submit:hover {
          background: #4338ca;
        }
        .address-clear {
          padding: 4px 8px;
          font-size: 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: #ffffff;
          color: #374151;
          cursor: pointer;
          transition: all 150ms;
        }
        .address-clear:hover {
          background: #f9fafb;
          border-color: #9ca3af;
          color: #111827;
        }
        .header-actions {
          display: flex;
          gap: 6px;
          flex-direction: column;
          align-items: end;
        }
        .trade-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          width: 100%;
          padding: 8px 14px;
          background: #4f46e5;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
          transition: background 150ms;
        }
        .trade-btn:hover { background: #4338ca; }
        .header-actions {
          display: flex;
          align-items: end;
          flex-direction: column;
          gap: 6px;
        }
        .fav-btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 600;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: #ffffff;
          color: #374151;
          cursor: pointer;
          transition: all 150ms;
          white-space: nowrap;
        }
        .fav-btn:hover {
          background: #fffbeb;
          border-color: #f59e0b;
          color: #d97706;
        }
        .fav-btn--active {
          background: #fffbeb;
          border-color: #f59e0b;
          color: #d97706;
        }
        .fav-btn--active:hover {
          background: #fef3c7;
        }
      `}</style>
    </div>
  );
}
