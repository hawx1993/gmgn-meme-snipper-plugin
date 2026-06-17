import type { CSSProperties } from 'react';

export const capsuleWrapper: CSSProperties = {
  display: 'inline-block',
  position: 'relative',
  verticalAlign: 'middle',
};

export const capsule: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  height: '24px',
  padding: '2px 10px 2px 6px',
  backgroundColor: '#000000',
  borderRadius: '12px',
  cursor: 'pointer',
  verticalAlign: 'middle',
  marginLeft: '1px',
  marginRight: '3px',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
  fontSize: '12px',
  lineHeight: '1',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  border: 'none',
  outline: 'none',
  transition: 'opacity 0.15s ease-in',
};

export const logo: CSSProperties = {
  width: '18px',
  height: '18px',
  borderRadius: '50%',
  objectFit: 'cover',
  flexShrink: 0,
  border: '1.5px solid rgba(255,255,255,0.25)',
};

export const symbol: CSSProperties = {
  color: '#ffffff',
  fontWeight: 700,
  fontSize: '12px',
  lineHeight: '18px',
  letterSpacing: '0.01em',
};

export const price: CSSProperties = {
  color: '#00E676',
  fontWeight: 600,
  fontSize: '11px',
  lineHeight: '18px',
};

export const changePositive: CSSProperties = {
  color: '#00E676',
  fontWeight: 600,
  fontSize: '10px',
  lineHeight: '18px',
};

export const changeNegative: CSSProperties = {
  color: '#FF5252',
  fontWeight: 600,
  fontSize: '10px',
  lineHeight: '18px',
};

export const linkIcon: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '14px',
  height: '14px',
  flexShrink: 0,
  marginLeft: '2px',
  opacity: 0.7,
};

export const loadingCapsule: CSSProperties = {
  ...capsule,
  opacity: 0.5,
  cursor: 'default',
};

export const changeTooltip: CSSProperties = {
  position: 'absolute',
  bottom: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  marginBottom: '4px',
  padding: '2px 6px',
  backgroundColor: '#374151',
  color: '#ffffff',
  fontSize: '10px',
  fontWeight: 400,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
  borderRadius: '3px',
  pointerEvents: 'none',
  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
};
