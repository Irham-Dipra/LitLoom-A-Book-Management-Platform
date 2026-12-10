import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isDemoSession } from '../auth/session';
import './DemoBanner.css';

// A small note while the visitor is signed in as the shared demo reader.
export default function DemoBanner() {
  const [hidden, setHidden] = useState(false);
  const { pathname } = useLocation();
  if (hidden || !isDemoSession() || pathname === '/login' || pathname === '/signup') return null;
  return (
    <div className="demo-banner" role="status">
      <span className="demo-dot" aria-hidden="true" />
      <span className="demo-text-long">You're exploring as the <strong>demo reader</strong>. Changes reset every night.</span>
      <span className="demo-text-short"><strong>Demo account</strong> · resets nightly</span>
      <Link to="/login" className="demo-link"><span className="demo-text-long">Use your own account</span><span className="demo-text-short">Sign in</span></Link>
      <button className="demo-close" onClick={() => setHidden(true)} aria-label="Hide this note">×</button>
    </div>
  );
}
