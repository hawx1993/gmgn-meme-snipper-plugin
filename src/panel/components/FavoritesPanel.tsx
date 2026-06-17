import React from 'react';
import type { FavoriteToken } from '../../shared/types';
import { CHAIN_CONFIG } from '../../shared/constants';

interface FavoritesPanelProps {
  favorites: FavoriteToken[];
  onSelect: (token: FavoriteToken) => void;
  onRemove: (address: string) => void;
}

export function FavoritesPanel({ favorites, onRemove, onSelect }: FavoritesPanelProps) {
  // Separate tokens and smart money
  const tokenFavorites = favorites.filter((f) => f.type === 'token' || !f.type);
  const smartMoneyFavorites = favorites.filter((f) => f.type === 'smart_money');

  if (favorites.length === 0) {
    return (
      <div className="empty">
        <div className="empty-icon">☆</div>
        <div className="empty-text">暂无收藏</div>
        <div className="empty-sub">在代币详情页或聪明钱页面点击收藏按钮添加</div>
        <style jsx>{`
          .empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 300px;
            gap: 8px;
          }
          .empty-icon { font-size: 48px; color: #d1d5db; }
          .empty-text { font-size: 14px; font-weight: 600; color: #6b7280; }
          .empty-sub { font-size: 12px; color: #9ca3af; }
        `}</style>
      </div>
    );
  }

  return (
    <div className="favorites-list">
      {tokenFavorites.length > 0 && (
        <>
          <div className="section-title">🪙 代币收藏</div>
          {tokenFavorites.map((token) => {
            const config = CHAIN_CONFIG[token.chain];
            return (
              <div key={token.address} className="fav-item">
                <div className="fav-info" onClick={() => onSelect(token)}>
                  <div className="fav-name">
                    {token.name || 'Unknown'}
                    {token.symbol && <span className="fav-symbol"> / ${token.symbol}</span>}
                  </div>
                  <div className="fav-meta">
                    <span className="chain-badge" style={{ backgroundColor: config.color }}>
                      {config.badge}
                    </span>
                    <span className="fav-addr">
                      {token.address.slice(0, 6)}...{token.address.slice(-4)}
                    </span>
                  </div>
                </div>
                <button className="remove-btn" onClick={() => onRemove(token.address)} title="移除收藏">
                  ×
                </button>
              </div>
            );
          })}
        </>
      )}

      {smartMoneyFavorites.length > 0 && (
        <>
          <div className="section-title" style={{ marginTop: 16 }}>💎 聪明钱关注</div>
          {smartMoneyFavorites.map((wallet) => (
            <div key={wallet.address} className="fav-item smart-money">
              <div className="fav-info" onClick={() => onSelect(wallet)}>
                <div className="fav-name">
                  {wallet.name || `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`}
                  {wallet.symbol && <span className="fav-symbol"> @{wallet.symbol}</span>}
                </div>
                <div className="fav-meta">
                  <span className="type-badge">聪明钱</span>
                  <span className="fav-addr">
                    {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                  </span>
                </div>
              </div>
              <button className="remove-btn" onClick={() => onRemove(wallet.address)} title="移除关注">
                ×
              </button>
            </div>
          ))}
        </>
      )}

      <style jsx>{`
        .favorites-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .section-title {
          font-size: 12px;
          font-weight: 600;
          color: #6b7280;
          padding: 8px 4px 4px;
        }
        .fav-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          transition: all 150ms;
        }
        .fav-item:hover {
          border-color: #4f46e5;
          box-shadow: 0 1px 3px rgba(79, 70, 229, 0.1);
        }
        .fav-item.smart-money {
          border-left: 3px solid #10b981;
        }
        .fav-info {
          flex: 1;
          cursor: pointer;
          min-width: 0;
        }
        .fav-name {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fav-symbol { font-weight: 400; color: #6b7280; }
        .fav-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 4px;
        }
        .chain-badge {
          padding: 1px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 600;
          color: #ffffff;
        }
        .type-badge {
          padding: 1px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 600;
          color: #ffffff;
          background: #10b981;
        }
        .fav-addr {
          font-size: 11px;
          color: #9ca3af;
          font-family: monospace;
        }
        .remove-btn {
          width: 22px;
          height: 22px;
          border: none;
          background: rgba(239, 68, 68, 0.08);
          color: #ef4444;
          border-radius: 4px;
          cursor: pointer;
          font-size: 16px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 150ms;
        }
        .remove-btn:hover {
          background: rgba(239, 68, 68, 0.18);
        }
      `}</style>
    </div>
  );
}
