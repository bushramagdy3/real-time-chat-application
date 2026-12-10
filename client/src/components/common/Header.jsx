import React from 'react';
import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';

export default function Header() {
  return (
    <header className="site-header">
      <Brand />
      <nav className="site-nav" aria-label="Main navigation">
        <Link to="/metrics" target="_blank" rel="noopener noreferrer">Live metrics</Link>
        <Link to="/login">Sign in</Link>
        <Link className="site-nav-button" to="/register">Get started</Link>
      </nav>
    </header>
  );
}
