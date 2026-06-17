import { BarChartOutlined, ThunderboltOutlined, LinkOutlined, WarningOutlined, StarOutlined, RadarChartOutlined } from "@ant-design/icons";

type Tab = 'favorites' | 'potential' | 'onchain' | 'risk' | 'anomaly' | 'smart_money';

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: 'favorites', label: '收藏', icon: <StarOutlined /> },
  { key: 'potential', label: '潜力分析', icon: <ThunderboltOutlined /> },
  { key: 'onchain', label: '链上数据', icon: <LinkOutlined /> },
  { key: 'risk', label: '风险雷达', icon: <WarningOutlined /> },
  { key: 'anomaly', label: '异动分析', icon: <BarChartOutlined /> },
  { key: 'smart_money', label: '聪明钱追踪', icon: <RadarChartOutlined /> },
];

interface TabNavProps {
  active: Tab;
  onChange: (tab: Tab) => void;
}

export function TabNav({ active, onChange }: TabNavProps) {
  return (
    <div className="tab-nav">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          className={`tab-btn ${active === tab.key ? 'active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.icon} {tab.label}
        </button>
      ))}
      <style jsx>{`
        .tab-nav {
          display: flex;
          flex-wrap: nowrap;
          overflow-x: auto;
          background: #ffffff;
          border-bottom: 1px solid #e5e7eb;
          scrollbar-width: none;
        }
        .tab-nav::-webkit-scrollbar {
          display: none;
        }
        .tab-btn {
          flex: 0 0 auto;
          padding: 10px 12px;
          background: transparent;
          border: none;
          border-bottom: 2px solid transparent;
          font-size: 11px;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          font-family: inherit;
          transition: all 150ms;
          text-align: center;
          white-space: nowrap;
        }
        .tab-btn:hover { color: #374151; background: #f9fafb; }
        .tab-btn.active {
          color: #4f46e5;
          border-bottom-color: #4f46e5;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}

export type { Tab };
