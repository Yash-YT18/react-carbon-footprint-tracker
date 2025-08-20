export const metadata = {
  title: 'Carbon Footprint Tracker',
  description: 'Track and reduce your carbon footprint',
};

import './globals.css';
import Link from 'next/link';
import Script from 'next/script';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet"/>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <header className="site-header">
          <div className="header-inner" role="navigation" aria-label="Primary">
            <Link href="/" className="brand"><div className="logo" aria-hidden="true"></div> Carbon Tracker</Link>
            <button className="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            </button>
            <nav className="primary-nav" id="primary-nav">
              <Link href="/">Home</Link>
              <Link href="/calculate">Calculate</Link>
              <Link href="/community" id="nav-community">Community</Link>
              <Link href="/profile" id="nav-profile" className="hidden">Dashboard</Link>
              <Link href="/reports" id="nav-reports">Reports</Link>
              <Link href="/leaderboards" id="nav-leaderboards">Leaderboards</Link>
              <Link href="/air" id="nav-air">Air Quality</Link>
              <Link href="/account" id="nav-account">Account</Link>
              <button id="theme-toggle" aria-label="Toggle theme"></button>
            </nav>
          </div>
        </header>
        <main className="page">
          <div className="container">
            {children}
          </div>
        </main>
        {/* Load client-only helpers for legacy behaviors (will be replaced by React logic)
            This can be removed once all functionality is ported. */}
        <Script id="nav-theme-init" strategy="afterInteractive">{`
          (function(){
            const savedTheme = localStorage.getItem('carbon-tracker-theme') || 'light';
            document.documentElement.setAttribute('data-theme', savedTheme);
            const navToggle = document.getElementById('nav-toggle');
            const primaryNav = document.getElementById('primary-nav');
            navToggle && navToggle.addEventListener('click', () => {
              const isOpen = primaryNav.classList.contains('is-open');
              primaryNav.classList.toggle('is-open');
              navToggle.setAttribute('aria-expanded', (!isOpen).toString());
            });
            const themeToggle = document.getElementById('theme-toggle');
            themeToggle && themeToggle.addEventListener('click', () => {
              const current = document.documentElement.getAttribute('data-theme') || 'light';
              const next = current === 'light' ? 'dark' : 'light';
              document.documentElement.setAttribute('data-theme', next);
              localStorage.setItem('carbon-tracker-theme', next);
            });
          })();
        `}</Script>
      </body>
    </html>
  );
}