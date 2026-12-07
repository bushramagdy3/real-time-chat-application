import React from 'react';
import { Link } from 'react-router-dom';
import Brand from '../common/Brand.jsx';

export default function AuthLayout({ eyebrow, title, description, children }) {
  return (
    <main className="auth-screen">
      <div className="auth-card">
        <Link className="auth-back" to="/">‹ <span>Back to home</span></Link>
        <div className="auth-brand"><Brand /></div>
        <p className="auth-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </div>
    </main>
  );
}
