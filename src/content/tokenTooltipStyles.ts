import type { CSSProperties } from 'react';

export const card: CSSProperties = {
  width: '340px',
  backgroundColor: '#1A1A1A',
  borderRadius: '12px',
  padding: '14px 16px',
  boxSizing: 'border-box',
  boxShadow: '0 8px 32px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.2)',
  opacity: 0,
  transform: 'translateY(-4px)',
  transition: 'opacity 120ms ease-out, transform 120ms ease-out',
};

export const cardVisible: CSSProperties = {
  opacity: 1,
  transform: 'translateY(0)',
};

export const header: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: '12px',
};

export const headerLeft: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
};

export const headerRight: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
};

export const logo: CSSProperties = {
  width: '28px',
  height: '28px',
  borderRadius: '50%',
  objectFit: 'cover',
  border: '1.5px solid rgba(255,255,255,0.15)',
  flexShrink: 0,
};

export const name: CSSProperties = {
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: '16px',
  lineHeight: '20px',
};

export const address: CSSProperties = {
  color: '#9CA3AF',
  fontSize: '12px',
  lineHeight: '16px',
};

export const copyBtn: CSSProperties = {
  background: 'none',
  border: 'none',
  padding: '2px',
  cursor: 'pointer',
  color: '#6B7280',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '3px',
  transition: 'color 0.15s ease',
};

export const middle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  marginBottom: '12px',
};

export const dataSection: CSSProperties = {
  flex: 1,
  minWidth: 0,
};

export const priceRow: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  gap: '8px',
  marginBottom: '10px',
};

export const price: CSSProperties = {
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: '20px',
  lineHeight: '24px',
};

export const change: CSSProperties = {
  fontWeight: 600,
  fontSize: '13px',
  lineHeight: '18px',
};

export const metrics: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '6px 12px',
};

export const metric: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1px',
};

export const metricLabel: CSSProperties = {
  color: '#6B7280',
  fontSize: '11px',
  lineHeight: '14px',
};

export const metricValue: CSSProperties = {
  color: '#D1D5DB',
  fontSize: '12px',
  fontWeight: 500,
  lineHeight: '16px',
};

export const chartSection: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '180px',
  flexShrink: 0,
};

export const chartPlaceholder: CSSProperties = {
  width: '180px',
  height: '48px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#4B5563',
  fontSize: '16px',
};

export const footer: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
};

export const tradeBtn: CSSProperties = {
  width: '100%',
  height: '36px',
  backgroundColor: '#F59E0B',
  color: '#000000',
  fontWeight: 700,
  fontSize: '14px',
  lineHeight: '36px',
  textAlign: 'center' as const,
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease',
};

export const loading: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '10px',
  height: '120px',
};

export const loadingText: CSSProperties = {
  color: '#6B7280',
  fontSize: '13px',
  lineHeight: '18px',
};

export const emptyState: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '10px',
  height: '120px',
};

export const emptyText: CSSProperties = {
  color: '#6B7280',
  fontSize: '13px',
  lineHeight: '18px',
};
