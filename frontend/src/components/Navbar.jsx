import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import './Navbar.css';

const navItems = [
  { path: '/',           label: 'Home',      icon: '🏠' },
  { path: '/sql',        label: 'SQL Inject', icon: '💉' },
  { path: '/password',   label: 'Password',  icon: '🔐' },
  { path: '/encrypt',    label: 'Encrypt',   icon: '🔒' },
  { path: '/phishing',   label: 'Phishing',  icon: '🎣' },
  { path: '/rbac',       label: 'RBAC',      icon: '🔑' },
  { path: '/mitm',       label: 'MITM',      icon: '🕵️' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__inner container">
        {/* Logo */}
        <NavLink to="/" className="navbar__logo">
          <span className="navbar__logo-icon">🛡️</span>
          <span>
            <span className="text-gradient">Cyber</span>
            <span style={{ color: 'var(--color-text)' }}>Sim</span>
          </span>
        </NavLink>

        {/* Desktop Links */}
        <ul className="navbar__links">
          {navItems.map(({ path, label, icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                }
              >
                <span className="navbar__link-icon">{icon}</span>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Status dot */}
        <div className="navbar__status">
          <span className="status-dot" />
          <span className="status-text">Secure Environment</span>
        </div>

        {/* Hamburger */}
        <button
          className={`navbar__hamburger ${menuOpen ? 'navbar__hamburger--open' : ''}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle Menu"
        >
          <span /><span /><span />
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`navbar__mobile ${menuOpen ? 'navbar__mobile--open' : ''}`}>
        {navItems.map(({ path, label, icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`
            }
          >
            <span>{icon}</span> {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
