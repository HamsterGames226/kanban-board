import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import { useTranslation } from '../../i18n';
import { useToast } from '../../context/ToastContext';
import { renderAvatar } from '../../utils/avatar';
import api from '../../utils/api';
import { FiBell, FiCheck, FiTrash2, FiAtSign, FiMessageSquare, FiArrowRight, FiUserPlus, FiShield } from 'react-icons/fi';
import './NotificationBell.css';

function NotificationBell() {
  const { socket } = useSocket();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore silent failures (e.g. backend not updated yet)
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 50));
      setUnreadCount(prev => prev + 1);
      if (notif?.message) {
        showToast(notif.message, 'info', 4000);
      }
    };
    socket.on('notification:new', handleNew);
    return () => socket.off('notification:new', handleNew);
  }, [socket, showToast]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const markRead = async (notif) => {
    try {
      if (!notif.read) {
        await api.put(`/notifications/${notif._id}/read`);
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch {}
    setOpen(false);
    const boardId = notif.board?._id || notif.board;
    if (boardId) {
      navigate(notif.card ? `/board/${boardId}?card=${notif.card}` : `/board/${boardId}`);
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const clearAll = async () => {
    try {
      await api.delete('/notifications/clear');
      setNotifications([]);
      setUnreadCount(0);
    } catch {}
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'mention': return <FiAtSign size={12} />;
      case 'comment': return <FiMessageSquare size={12} />;
      case 'move': return <FiArrowRight size={12} />;
      case 'invite':
      case 'assign': return <FiUserPlus size={12} />;
      case 'role': return <FiShield size={12} />;
      default: return <FiBell size={12} />;
    }
  };

  const formatTime = (date) => {
    const mins = Math.floor((Date.now() - new Date(date)) / 60000);
    if (mins < 1) return t('card.justNow');
    if (mins < 60) return t('card.minutesAgo', { count: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('card.hoursAgo', { count: hours });
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="notif-wrap" ref={ref}>
      <button
        type="button"
        className={`notif-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen(prev => !prev)}
        aria-label={t('notifications.title')}
        title={t('notifications.title')}
      >
        <FiBell size={16} />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <>
          <div className="notif-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-popover" onClick={e => e.stopPropagation()}>
            <div className="notif-header">
              <span className="notif-title">{t('notifications.title')}</span>
              <div className="notif-header-actions">
                {unreadCount > 0 && (
                  <button type="button" className="notif-action-btn" onClick={markAllRead} title={t('notifications.markAllRead')}>
                    <FiCheck size={14} />
                  </button>
                )}
                {notifications.length > 0 && (
                  <button type="button" className="notif-action-btn danger" onClick={clearAll} title={t('notifications.clearAll')}>
                    <FiTrash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="notif-list">
              {notifications.length === 0 ? (
                <div className="notif-empty">
                  <FiBell size={24} />
                  <span>{t('notifications.empty')}</span>
                </div>
              ) : (
                notifications.map(n => (
                  <button
                    key={n._id}
                    type="button"
                    className={`notif-item ${n.read ? '' : 'unread'}`}
                    onClick={() => markRead(n)}
                  >
                    <div className="notif-avatar-wrap">
                      {renderAvatar(n.actor, 32)}
                      <span className={`notif-type-dot ${n.type}`}>{getTypeIcon(n.type)}</span>
                    </div>
                    <div className="notif-body">
                      <div className="notif-message">{n.message}</div>
                      <div className="notif-meta">
                        {n.board?.title && <span className="notif-board">{n.board.title}</span>}
                        <span className="notif-time">{formatTime(n.createdAt)}</span>
                      </div>
                    </div>
                    {!n.read && <span className="notif-unread-dot" />}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;
