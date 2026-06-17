import React from 'react';
import type { ApiResponse } from '../../shared/types';

interface Props {
  data: ApiResponse;
}

const RISK_ITEMS = [
  { key: 'honeypot', label: '貔貅合约风险', descHigh: '检测到只买不卖的合约逻辑，极大概率是骗局', descMedium: '存在部分限制卖出的合约逻辑', descLow: '未检测到限制卖出的合约逻辑' },
  { key: 'whale_control', label: '庄控风险', descHigh: '前10持仓占比超过60%，高度控盘', descMedium: '前10持仓占比较高，存在一定控盘风险', descLow: '持仓分布较为分散' },
  { key: 'liquidity_risk', label: '流动性风险', descHigh: '流动性严重不足，大额卖出可能导致价格暴跌', descMedium: '流动性偏低，需注意滑点', descLow: '流动性充足' },
  { key: 'bot_ratio', label: '社区水分', descHigh: 'Twitter提及中机器人占比极高，社区虚假繁荣', descMedium: '存在一定比例的机器人活动', descLow: '社区讨论较为真实' },
  { key: 'whale_movement', label: '巨鲸异动', descYes: '近24h有大额转出或集中卖出行为', descNo: '未检测到异常大额转账', descMonitoring: '正在监控大额转账活动' },
  { key: 'is_new_token', label: '新盘风险', descNew: '上线时间不足48小时，价格波动可能极大', descStable: '已运行较长时间' },
] as const;

function getDotColor(level: string): string {
  switch (level) {
    case 'high': case 'yes': return '#EF4444';
    case 'medium': return '#F59E0B';
    case 'low': case 'no': return '#10B981';
    case 'monitoring': return '#6366F1';
    default: return '#9CA3AF';
  }
}

function getLevelLabel(level: string): string {
  switch (level) {
    case 'high': return '高风险';
    case 'medium': return '中风险';
    case 'low': return '低风险';
    case 'yes': return '有';
    case 'no': return '无';
    case 'monitoring': return '监控中';
    default: return level;
  }
}

export function RiskPanel({ data }: Props) {
  const risk = data.risk;
  const overallColor = getDotColor(risk.overall);
  const overallBg = risk.overall === 'high' ? '#FEE2E2' : risk.overall === 'medium' ? '#FEF3C7' : '#D1FAE5';
  const overallLabel = risk.overall === 'high' ? '高风险' : risk.overall === 'medium' ? '中风险' : '低风险';

  return (
    <div className="risk">
      <div className="overall-badge" style={{ backgroundColor: overallBg, color: overallColor }}>
        <span className="overall-dot" style={{ backgroundColor: overallColor }} />
        综合风险等级: {overallLabel}
      </div>

      <div className="risk-list">
        {RISK_ITEMS.map((item) => {
          const rawValue = (risk as any)[item.key];
          let level: string;
          let description: string;

          if (item.key === 'whale_movement') {
            level = rawValue;
            description = rawValue === 'yes' ? item.descYes : rawValue === 'monitoring' ? item.descMonitoring : item.descNo;
          } else if (item.key === 'is_new_token') {
            level = rawValue ? 'high' : 'low';
            description = rawValue ? item.descNew : item.descStable;
          } else {
            level = rawValue;
            description = rawValue === 'high' ? item.descHigh : rawValue === 'medium' ? item.descMedium : item.descLow;
          }

          const color = getDotColor(level);

          return (
            <div key={item.key} className="risk-item">
              <div className="risk-item-header">
                <span className="risk-dim-name">{item.label}</span>
                <span className="risk-level-dot" style={{ backgroundColor: color }} />
                <span className="risk-level-text" style={{ color }}>
                  {getLevelLabel(level)}
                </span>
              </div>
              <div className="risk-desc">{description}</div>
            </div>
          );
        })}
      </div>

      <style jsx>{`
        .risk { display: flex; flex-direction: column; gap: 12px; }
        .overall-badge {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 700;
        }
        .overall-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }
        .risk-list { display: flex; flex-direction: column; gap: 8px; }
        .risk-item {
          background: #ffffff;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        .risk-item-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }
        .risk-dim-name {
          flex: 1;
          font-size: 13px;
          font-weight: 600;
          color: #374151;
        }
        .risk-level-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .risk-level-text {
          font-size: 12px;
          font-weight: 600;
        }
        .risk-desc {
          font-size: 12px;
          color: #6b7280;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
}
