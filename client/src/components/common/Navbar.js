import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { useHotkeys } from '../Hotkeys/HotkeyProvider';
import { getAvatarUrl, getInitial, getAvatarColor } from '../../utils/avatar';
import BrandLogo from './BrandLogo';
import NotificationBell from './NotificationBell';
import { FiLogOut, FiHome, FiChevronDown, FiSettings, FiHelpCircle, FiGlobe, FiCheck } from 'react-icons/fi';
import './Navbar.css';

function Navbar() {
  const { t, locale, setLocale, getAvailableLocales } = useTranslation();
  const { user, logout } = useAuth();
  const { setShowHelp } = useHotkeys();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const langRef = useRef(null);

  useEffect(() => {
    if (!showLangMenu) return;
    const handleOutside = (e) => {
      if (langRef.current && !langRef.current.contains(e.target)) {
        setShowLangMenu(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowLangMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showLangMenu]);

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
        {/* Compact language dropdown for both desktop and mobile */}
        <div className="lang-dropdown-wrap" ref={langRef}>
          <button
            type="button"
            className={`lang-trigger ${showLangMenu ? 'open' : ''}`}
            onClick={() => { setShowLangMenu(prev => !prev); setShowDropdown(false); }}
            aria-label="Language"
            aria-expanded={showLangMenu}
          >
            <FiGlobe size={14} />
            <span className="lang-trigger-code">{locale.toUpperCase()}</span>
            <FiChevronDown className={`lang-trigger-arrow ${showLangMenu ? 'open' : ''}`} />
          </button>

          {showLangMenu && (
            <div className="lang-popover" role="menu">
              {availableLocales.map(l => (
                <button
                  key={l.code}
                  type="button"
                  role="menuitem"
                  className={`lang-popover-item ${locale === l.code ? 'active' : ''}`}
                  onClick={() => { setLocale(l.code); setShowLangMenu(false); }}
                >
                  <span className="lang-popover-code">{l.code.toUpperCase()}</span>
                  <span className="lang-popover-name">{l.name}</span>
                  {locale === l.code && <FiCheck size={14} className="lang-popover-check" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <NotificationBell />

        <div className="user-menu" onClick={() => { setShowDropdown(!showDropdown); setShowLangMenu(false); }}>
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