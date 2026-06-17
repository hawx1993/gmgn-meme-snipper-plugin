import React, { useEffect, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { DesktopOutlined, ThunderboltOutlined, LinkOutlined, WarningOutlined } from '@ant-design/icons';
import type { Chain } from '../shared/types';
import { getBydfiUrl, type DetectionMode } from '../shared/constants';
import { bydfWalletSearch } from '../shared/gmgn';
import * as S from './toolbarStyles';

let toolbarRoot: Root | null = null;
let containerEl: HTMLElement | null = null;

const DESKTOP_PROTOCOL = 'memescout';
const BYDFI_DOWNLOAD_URL = 'https://gmgn.ai/app?chain=sol';

interface ToolbarProps {
  address: string;
  chain: Chain;
  rect: DOMRect;
  mode: DetectionMode;
  onClose: () => void;
}

/** Inline SVG spinner, 12x12 */
function Spinner() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ animation: 'mspin 0.8s linear infinite', display: 'inline-block', verticalAlign: 'middle' }}>
      <style>{`@keyframes mspin { to { transform: rotate(360deg) } }`}</style>
      <circle cx="6" cy="6" r="5" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.5" />
      <path d="M6 1a5 5 0 0 1 5 5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Toolbar({ address, chain, rect, mode, onClose }: ToolbarProps) {
  const [visible, setVisible] = useState(false);
  // null = loading, true = smart money found, false = not found
  const [smartMoney, setSmartMoney] = useState<boolean | null>(null);
  const [desktopHovered, setDesktopHovered] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSmartMoney(null);
    bydfWalletSearch(address).then((result) => {
      if (!cancelled) setSmartMoney(result);
    });
    return () => { cancelled = true; };
  }, [address]);

  const toolbarWidth = mode === 'token' ? 480 : 200;

  const position: React.CSSProperties = {
    ...S.wrapper,
    top: `${Math.max(rect.top - 52, 8)}px`,
    left: `${Math.min(
      Math.max(rect.left + rect.width / 2 - toolbarWidth / 2, 8),
      window.innerWidth - toolbarWidth - 16
    )}px`,
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(4px)',
  };

  const handlePanelClick = async (panel: string) => {
    chrome.runtime.sendMessage({
      type: 'OPEN_SIDE_PANEL',
      payload: {
        address,
        chain,
        openPanel: panel,
        detectionMode: mode,
      },
    });
  };

  const handleTrade = () => {
    window.open(getBydfiUrl(chain, address), '_blank');
  };

  const handleSmartMoney = () => {
    window.open(`https://www.bydfi.com/zh/moonx/trade/rank/${chain === 'solana' ? 'solana' : 'bsc'}/detail/${address}`, '_blank');
  };

  const handleOpenDesktop = () => {
    const deepLink = `${DESKTOP_PROTOCOL}://analyze?chain=${chain}&address=${address}`;
    const startTime = Date.now();
    window.location.href = deepLink;
    // If the app didn't open after 1.5s, redirect to download page
    setTimeout(() => {
      if (Date.now() - startTime < 2000) {
        window.open(BYDFI_DOWNLOAD_URL, '_blank');
      }
    }, 1500);
  };

  return (
    <div id="memescout-toolbar" style={position}>
      <div style={S.card}>
        {mode === 'token' && (
          <button
            style={{
              ...S.desktopButton,
              backgroundColor: desktopHovered ? '#EEF2FF' : 'transparent',
              color: desktopHovered ? '#4F46E5' : '#6B7280',
            }}
            onClick={handleOpenDesktop}
            onMouseEnter={() => setDesktopHovered(true)}
            onMouseLeave={() => setDesktopHovered(false)}
          >
            <DesktopOutlined />
            {/* {desktopHovered && (
              <span style={S.tooltip}>打开桌面端App</span>
            )} */}
          </button>
        )}
        {mode === 'token' && BUTTONS.map((btn) => (
          <button
            key={btn.key}
            style={smartMoney ? S.disabledButton : S.button}
            disabled={!!smartMoney}
            onClick={() => handlePanelClick(btn.panel)}
            onMouseEnter={(e) => { if (!smartMoney) e.currentTarget.style.backgroundColor = '#EEF2FF'; }}
            onMouseLeave={(e) => { if (!smartMoney) e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {btn.icon}
              {btn.label}
            </span>
          </button>
        ))}
        {mode === 'token' && (
          smartMoney === null ? (
            <button style={{ ...S.primaryButton, cursor: 'wait' }} disabled>
              <Spinner /> 检测中...
            </button>
          ) : smartMoney ? (
            <button
              style={S.primaryButton}
              onClick={handleSmartMoney}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#4338CA'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#4F46E5'; }}
            >
              🧠 去 BYDFi 查看聪明钱
            </button>
          ) : (
            <button
              style={S.primaryButton}
              onClick={handleTrade}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#4338CA'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#4F46E5'; }}
            >
              🚀 去 BYDFi 交易
            </button>
          )
        )}
        {mode === 'wallet' && (
          <button
            style={S.primaryButton}
            onClick={handleTrade}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#4338CA'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#4F46E5'; }}
          >
            🚀 去 BYDFi 交易
          </button>
        )}
        <button style={S.closeButton} onClick={onClose}>✕</button>
      </div>
    </div>
  );
}

const BUTTONS = [
  { key: 'potential', label: '潜力分析', panel: 'potential', icon: <ThunderboltOutlined /> },
  { key: 'onchain', label: '链上数据', panel: 'onchain', icon: <LinkOutlined /> },
  { key: 'risk', label: '风险雷达', panel: 'risk', icon: <WarningOutlined /> },
] as const;

export function mountToolbar(
  address: string,
  chain: Chain,
  rect: DOMRect,
  mode: DetectionMode = 'wallet'
) {
  unmountToolbar();
  containerEl = document.createElement('div');
  containerEl.id = 'memescout-toolbar-root';
  document.body.appendChild(containerEl);
  toolbarRoot = createRoot(containerEl);
  toolbarRoot.render(
    <Toolbar
      address={address}
      chain={chain}
      rect={rect}
      mode={mode}
      onClose={unmountToolbar}
    />
  );
}

export function unmountToolbar() {
  if (toolbarRoot) {
    toolbarRoot.unmount();
    toolbarRoot = null;
  }
  if (containerEl) {
    containerEl.remove();
    containerEl = null;
  }
}
