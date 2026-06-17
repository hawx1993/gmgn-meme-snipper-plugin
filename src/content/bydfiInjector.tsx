import React, { useRef, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Chain } from '../shared/types';

let injectedRoot: Root | null = null;
let containerEl: HTMLElement | null = null;

// 匹配 BYDFi token 页面 URL 模式
const BYDFI_TOKEN_REGEX = /\/moonx\/(solana|bsc)\/token\/([a-zA-Z0-9]+)/;

interface ButtonProps {
  address: string;
  chain: Chain;
}

function MemeScoutButton({ address, chain }: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLDivElement | null>(null);

  const handleClick = () => {
    setClicked(true);
    // 发送消息打开侧边栏
    chrome.runtime.sendMessage({
      type: 'OPEN_SIDE_PANEL',
      payload: {
        address,
        chain,
        openPanel: 'potential',
        detectionMode: 'token',
      },
    });
  };

  const handleMouseEnter = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setTooltipPos({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
    }
    setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTooltipPos(null);
  };

  return (
    <>
      <div
        ref={buttonRef}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '6px',
          border: clicked ? '1px solid #4F46E5' : '1px solid #1f2228',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          backgroundColor: 'transparent',
          transition: 'all 0.2s ease',
          position: 'relative',
          marginLeft: '8px',
          flexShrink: 0,
        }}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <SearchOutlined style={{ fontSize: '16px', color: '#4F46E5' }} />
      </div>
      {hovered && tooltipPos && createPortal(
        <div
          style={{
            position: 'fixed',
            top: tooltipPos.top,
            left: tooltipPos.left,
            transform: 'translate(-50%, -100%)',
            padding: '6px 10px',
            backgroundColor: '#1F2937',
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 400,
            lineHeight: '16px',
            whiteSpace: 'nowrap',
            borderRadius: '4px',
            pointerEvents: 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            zIndex: 2147483647,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          用 MemeScout 深度分析
        </div>,
        document.body
      )}
    </>
  );
}

function parseUrl(url: string): { address: string; chain: Chain } | null {
  const match = url.match(BYDFI_TOKEN_REGEX);
  if (match) {
    const chain = match[1] as Chain;
    const address = match[2];
    return { address, chain };
  }
  return null;
}

function injectButton() {
  // 检查当前页面是否是 BYDFi token 页面
  const urlInfo = parseUrl(window.location.href);
  if (!urlInfo) return;

  // 查找 token-right-info 元素
  const targetElements = document.querySelectorAll('.token-right-info');
  if (targetElements.length === 0) return;

  // 如果已经注入过，先移除
  if (containerEl) {
    cleanup();
  }

  // 为每个 token-right-info 元素注入按钮
  targetElements.forEach((targetEl) => {
    // 检查是否已经有我们的按钮
    if (targetEl.querySelector('.memescout-inject-button')) {
      return;
    }

    // 创建容器
    const container = document.createElement('div');
    container.className = 'memescout-inject-button';
    container.style.cssText = `
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
    `;

    // 将容器插入到目标元素中
    targetEl.appendChild(container);
    containerEl = container;

    // 渲染 React 组件
    const root = createRoot(container);
    injectedRoot = root;
    root.render(<MemeScoutButton address={urlInfo.address} chain={urlInfo.chain} />);
  });
}

function cleanup() {
  if (injectedRoot) {
    injectedRoot.unmount();
    injectedRoot = null;
  }
  if (containerEl) {
    containerEl.remove();
    containerEl = null;
  }
  // 清理所有注入的按钮
  document.querySelectorAll('.memescout-inject-button').forEach((el) => {
    el.remove();
  });
}

function init() {
  // 初始注入
  setTimeout(injectButton, 2000);

  // 监听 URL 变化（SPA 页面切换）
  let lastUrl = location.href;
  const observer = new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      // URL 变化时重新注入
      setTimeout(injectButton, 800);
    }
  });
  observer.observe(document, { subtree: true, childList: true });

  // 监听 DOM 变化，以便在 token-right-info 元素出现时注入按钮
  const domObserver = new MutationObserver(() => {
    const hasTokenRightInfo = document.querySelector('.token-right-info');
    const hasInjectedButton = document.querySelector('.memescout-inject-button');
    if (hasTokenRightInfo && !hasInjectedButton) {
      injectButton();
    }
  });
  domObserver.observe(document.body, { childList: true, subtree: true });

  // 清理函数
  return () => {
    observer.disconnect();
    domObserver.disconnect();
    cleanup();
  };
}

export const BydfiInjector = {
  init,
  cleanup,
};
