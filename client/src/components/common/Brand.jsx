import React from 'react';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Gather home">
      <span className="brand-mark"><MessageCircle size={21} strokeWidth={2.5} /></span>
      <span>gather<span className="brand-dot">.</span></span>
    </Link>
  );
}
