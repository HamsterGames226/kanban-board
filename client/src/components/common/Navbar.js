import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { useHotkeys } from '../Hotkeys/HotkeyProvider';
import { getAvatarUrl, getInitial, getAvatarColor } from '../../utils/avatar';
import BrandLogo from './BrandLogo';
import { FiLogOut, FiHome, FiChevronDown, FiSettings, FiHelpCircle, FiGlobe } from 'react-icons/fi';
import './Navbar.css';

function Navbar() {
  const { t, locale, setLocale, getAvailableLocales } = useTranslation();
  const { user, logout } = useAuth();
  const { setShowHelp } = useHotkeys();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };
  const avatarUrl = getAvatarUrl(user);
  const availableLocales = getAvailableLocales();

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/dashboard" className="navbar-brand">
          <div className="navbar-logo"><BrandLogo size={28} /></div>
          <span>TaskBoard</span>
        </Link>
      </div>
      <div className="navbar-center">
        <Link to="/dashboard" className="nav-link" title={t('nav.home')} onClick={(e) => {
          if (e.ctrlKey || e.metaKey) { e.preventDefault(); window.open('/dashboard', '_blank'); }
        }}>
          <FiHome /><span>{t('nav.home')}</span>
        </Link>
      </div>
      <div className="navbar-right">
        {/* Desktop language switcher */}
        <div className="lang-switcher">
          {availableLocales.map(l => (
            <button key={l.code} className={`lang-btn ${locale === l.code ? 'active' : ''}`}
              onClick={() => setLocale(l.code)} title={l.name}>
              <span>{l.code.toUpperCase()}</span>
            </button>
          ))}
        </div>

        {/* Mobile compact language indicator (opens menu) */}
        <button
          className="mobile-lang-trigger"
          onClick={() => setShowDropdown(prev => !prev)}
          aria-label="Language"
        >
          <FiGlobe size={15} />
          <span>{locale.toUpperCase()}</span>
        </button>

        <div className="user-menu" onClick={() => setShowDropdown(!showDropdown)}>
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="user-avatar-img" />
          ) : (
            <div className="user-avatar" style={{ background: getAvatarColor(user) }}>
              {getInitial(user)}
            </div>
          )}
          <span className="user-name">{user?.displayName || user?.username}</span>
          <FiChevronDown className={`dropdown-arrow ${showDropdown ? 'open' : ''}`} />
          {showDropdown && (
            <>
              <div className="dropdown-overlay" onClick={e => { e.stopPropagation(); setShowDropdown(false); }} />
              <div className="dropdown-menu" onClick={e => e.stopPropagation()}>
                <div className="dropdown-header">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="user-avatar-img large" />
                  ) : (
                    <div className="user-avatar large" style={{ background: getAvatarColor(user) }}>
                      {getInitial(user)}
                    </div>
                  )}
                  <div className="dropdown-user-meta">
                    <div className="dropdown-username">{user?.displayName || user?.username}</div>
                    <div className="dropdown-email">{user?.email}</div>
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item" onClick={() => { navigate('/profile'); setShowDropdown(false); }}>
                  <FiSettings /><span>{t('nav.settings')}</span>
                </button>
                <button className="dropdown-item dropdown-hotkeys-item" onClick={() => { setShowHelp(true); setShowDropdown(false); }}>
                  <FiHelpCircle /><span>{t('hotkeys.title')}</span>
                  <kbd className="dropdown-kbd">?</kbd>
                </button>
                <div className="dropdown-mobile-lang">
                  <div className="dropdown-divider" />
                  <div className="dropdown-lang-label">
                    <FiGlobe size={13} />
                    <span>{locale.toUpperCase()}</span>
                  </div>
                  <div className="dropdown-lang-grid">
                    {availableLocales.map(l => (
                      <button
                        key={l.code}
                        type="button"
                        className={`dropdown-lang-btn ${locale === l.code ? 'active' : ''}`}
                        onClick={() => { setLocale(l.code); setShowDropdown(false); }}
                      >
                        {l.code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item danger" onClick={handleLogout}>
                  <FiLogOut /><span>{t('auth.logout')}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;