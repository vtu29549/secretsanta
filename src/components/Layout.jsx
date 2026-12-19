import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';

function LogoMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="giftRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D45252" />
          <stop offset="100%" stopColor="#A83232" />
        </linearGradient>
      </defs>
      <path d="M12 28h40v26a4 4 0 01-4 4H16a4 4 0 01-4-4V28z" fill="url(#giftRed)" />
      <path d="M10 20h44a2 2 0 012 2v6H8v-6a2 2 0 012-2z" fill="#C44343" />
      <rect x="29" y="20" width="6" height="38" fill="#D4A24A" />
      <rect x="8" y="25" width="48" height="5" fill="#D4A24A" />
      <path d="M32 20c-2-6-10-12-15-9-4 2.5-3 8 2 10 3 1.2 9 0 13-1z" fill="#D4A24A" />
      <path d="M32 20c2-6 10-12 15-9 4 2.5 3 8-2 10-3 1.2-9 0-13-1z" fill="#E3B85C" />
      <path d="M32 20c-1-4-6-8-9.5-6.5-2.5 1.2-2 5 1 6.5 2 .9 6 .5 8.5 0z" fill="#F6E7C8" />
      <path d="M32 20c1-4 6-8 9.5-6.5 2.5 1.2 2 5-1 6.5-2 .9-6 .5-8.5 0z" fill="#F6E7C8" />
      <circle cx="32" cy="22" r="2.5" fill="#C48A2A" />
    </svg>
  );
}

export default function Layout({ children }) {
  const { user, logout, isConfigured } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const onHome = location.pathname === '/';

  const close = () => setOpen(false);
  const handleLogout = async () => {
    await logout();
    close();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" onClick={close} aria-label="Secret Santa, Sorted home">
            <LogoMark />
            <div className="brand-name">Secret Santa, <span>Sorted</span></div>
          </Link>

          <button className={`mobile-toggle ${open ? 'open' : ''}`} aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(v => !v)}>
            <span /><span /><span />
          </button>

          <nav className={`nav-wrap ${open ? 'open' : ''}`}>
            <div className="nav-links">
              <a href={onHome ? '#how-it-works' : '/#how-it-works'} onClick={close}>How it works</a>
              <a href={onHome ? '#features' : '/#features'} onClick={close}>Features</a>
              {user && <NavLink to="/dashboard" onClick={close}>My groups</NavLink>}
            </div>
            <div className="nav-actions">
              {user ? (
                <>
                  <span className="nav-user" title={user.email}>{user.name || user.email}</span>
                  <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Log out</button>
                </>
              ) : (
                <>
                  <Link className="btn btn-ghost btn-sm" to="/login" onClick={close}>Log in</Link>
                  <Link className="btn btn-primary btn-sm" to="/register" onClick={close}>Get started</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      {!isConfigured && (
        <div className="config-banner">
          <div className="container">
            <strong>Setup needed:</strong> AWS is not configured yet. The interface is ready, but sign-in and group features need your Cognito and API details in <code>.env.local</code>. See <code>README.md</code> for exact steps.
          </div>
        </div>
      )}

      <main>{children}</main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <div className="footer-brand-row">
              <LogoMark />
              <div>
                <div className="brand-name">Secret Santa, <span>Sorted</span></div>
                <p className="footer-tag">A little surprise, a lot of Christmas magic!</p>
              </div>
            </div>
            <p className="footer-about">A warm, simple way for friends and families in different cities to plan a thoughtful Christmas gift exchange.</p>
          </div>
          <div className="footer-cols">
            <div className="footer-col">
              <h4>Get started</h4>
              <Link to="/register">Create an account</Link>
              <Link to="/login">Log in</Link>
              <Link to="/dashboard">Create a group</Link>
              <Link to="/join">Join with a code</Link>
            </div>
            <div className="footer-col">
              <h4>The project</h4>
              <a href={onHome ? '#how-it-works' : '/#how-it-works'}>How it works</a>
              <a href={onHome ? '#features' : '/#features'}>Features</a>
              <span className="footer-note">Built for AWS Winter Hackathon · WeMakeDevs</span>
            </div>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© 2026 Secret Santa, Sorted. Made with care for the festive season.</span>
          <span className="footer-bottom-note">Powered by AWS Amplify, Cognito, Lambda &amp; DynamoDB.</span>
        </div>
      </footer>
    </div>
  );
}
