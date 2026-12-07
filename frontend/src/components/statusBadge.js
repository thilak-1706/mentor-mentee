import React from 'react';

const PILL_STYLE_MAP = {
  open: { bg: '#ef4444', color: '#ffffff' },
  in_progress: { bg: '#f59e0b', color: '#ffffff' },
  closed: { bg: '#16a34a', color: '#ffffff' },
  planned: { bg: '#64748b', color: '#ffffff' },
  achieved: { bg: '#16a34a', color: '#ffffff' },
  dropped: { bg: '#dc2626', color: '#ffffff' },
  Applied: { bg: '#2563eb', color: '#ffffff' },
  Joined: { bg: '#6f42ff', color: '#ffffff' },
  Completed: { bg: '#16a34a', color: '#ffffff' },
  Pending: { bg: '#f59e0b', color: '#ffffff' },
  Submitted: { bg: '#2563eb', color: '#ffffff' },
  Verified: { bg: '#16a34a', color: '#ffffff' },
  Low: { bg: '#64748b', color: '#ffffff' },
  Medium: { bg: '#f59e0b', color: '#ffffff' },
  High: { bg: '#dc2626', color: '#ffffff' },
  Department: { bg: '#64748b', color: '#ffffff' },
  College: { bg: '#2563eb', color: '#ffffff' },
  National: { bg: '#16a34a', color: '#ffffff' },
  Call: { bg: '#2563eb', color: '#ffffff' },
  SMS: { bg: '#0ea5e9', color: '#ffffff' },
  Meeting: { bg: '#6f42ff', color: '#ffffff' },
};

export const renderStatusBadge = (value) => {
  if (!value) return '—';
  const style = PILL_STYLE_MAP[value] || { bg: '#e2e8f0', color: '#1e293b' };
  const label = value.replace('_', ' ');
  return (
    <span
      className="bit-pill text-capitalize"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {label}
    </span>
  );
};
