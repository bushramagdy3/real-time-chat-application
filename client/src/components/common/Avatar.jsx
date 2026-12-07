import React from 'react';

export default function Avatar({ children, color, online = false, className = '' }) {
  return (
    <span className={`avatar avatar-${color} ${className}`}>
      {children}
      {online && <span className="online-dot" />}
    </span>
  );
}
