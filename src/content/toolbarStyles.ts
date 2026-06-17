import type { CSSProperties } from 'react';

export const wrapper: CSSProperties = {
  position: 'fixed',
  zIndex: 2147483647,
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: '13px',
  lineHeight: 1,
  transition: 'opacity 100ms ease-in, transform 100ms ease-in',
};

export const card: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  height: '40px',
  padding: '4px 8px 4px 12px',
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.15), 0 1px 4px rgba(0,0,0,0.08)',
  border: '1px solid rgba(0,0,0,0.06)',
};

export const button: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  padding: '6px 10px',
  height: '32px',
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: 500,
  color: '#374151',
  whiteSpace: 'nowrap',
  fontFamily: 'inherit',
  lineHeight: 1,
};

export const primaryButton: CSSProperties = {
  ...button,
  backgroundColor: '#4F46E5',
  color: '#ffffff',
};

export const disabledButton: CSSProperties = {
  ...button,
  color: '#C0C0C0',
  cursor: 'not-allowed',
  opacity: 0.5,
};

export const closeButton: CSSProperties = {
  padding: '4px 8px',
  height: '28px',
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '16px',
  color: '#9CA3AF',
  lineHeight: 1,
  marginLeft: '2px',
};

export const desktopButton: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '32px',
  height: '32px',
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  color: '#6B7280',
  padding: '0',
  position: 'relative' as const,
  flexShrink: 0,
};

export const tooltip: CSSProperties = {
  position: 'absolute' as const,
  bottom: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  marginBottom: '6px',
  padding: '4px 8px',
  backgroundColor: '#1F2937',
  color: '#ffffff',
  fontSize: '11px',
  fontWeight: 400,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
  borderRadius: '4px',
  pointerEvents: 'none' as const,
  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
};
