import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useTranslation } from '../../i18n';
import { renderAvatar } from '../../utils/avatar';
import api from '../../utils/api';
import { FiX, FiActivity } from 'react-icons/fi';
import './BoardExtras.css';

function ActivityDrawer({ boardId, onClose, onOpenCardById }) {
  const { t } = useTranslation();
  const { socket } = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchActivity = useCallback(async () => {
    try {
      const res = await api.get(`/boards/${boardId}/activity`);
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (entry) => {
      if (entry?.board === boardId || entry?.board?._id === boardId) {
        setItems(prev => [entry, ...prev].slice(0, 60));
      }
    };
    socket.on('activity:new', handleNew);
    return () => socket.off('activity:new', handleNew);
  }, [socket, boardId]);

  const formatAction = (item) => {
    const key = `activity.actions.${item.action}`;
    const label = t(key);
    return label === key ? item.action : label;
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
    <>
      <div className="members-backdrop" onClick={onClose} />
      <div className="activity-drawer">
        <div className="members-bar-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FiActivity size={15} />
            {t('activity.title')}
          </h3>
          <button className="members-bar-close" onClick={onClose}><FiX /></button>
        </div>

        <div className="activity-list">
          {loading ? (
            <div className="activity-empty">{t('common.loading')}</div>
          ) : items.length === 0 ? (
            <div className="activity-empty">{t('activity.empty')}</div>
          ) : (
            items.map(item => (
              <div
                key={item._id}
                className={`activity-item ${item.card ? 'clickable' : ''}`}
                onClick={() => item.card && onOpenCardById && onOpenCardById(item.card)}
              >
                <div className="activity-avatar">{renderAvatar(item.user, 28)}</div>
                <div className="activity-body">
                  <div className="activity-text">
                    <strong>{item.user?.displayName || item.user?.username}</strong>{' '}
                    <span>{formatAction(item)}</span>
                    {item.cardTitle && (
                      <>
                        {' '}
                        <span className="activity-card-title">«{item.cardTitle}»</span>
                      </>
                    )}
                  </div>
                  {item.details && <div className="activity-details">{item.details}</div>}
                  <div className="activity-time">{formatTime(item.createdAt)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

export default ActivityDrawer;
