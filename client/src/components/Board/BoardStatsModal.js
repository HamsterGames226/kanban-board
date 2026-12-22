import React, { useMemo } from 'react';
import { useTranslation } from '../../i18n';
import { renderAvatar } from '../../utils/avatar';
import { FiX, FiBarChart2, FiCheckCircle, FiAlertCircle, FiClock, FiLayers } from 'react-icons/fi';
import './BoardExtras.css';

function BoardStatsModal({ board, onClose }) {
  const { t } = useTranslation();

  const stats = useMemo(() => {
    const columns = board?.columns || [];
    const allCards = [];
    const byColumn = columns.map(col => {
      const cards = col.cards || [];
      cards.forEach(c => allCards.push({ ...c, colTitle: col.title }));
      return { id: col._id, title: col.title, color: col.color || '#5865f2', count: cards.length };
    });

    const total = allCards.length;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    // Heuristic: last column titled done/готово counts as completed
    const doneColIds = new Set(
      columns
        .filter((col, idx) =>
          /готов|done|закрыт|closed|усво|complete/i.test(col.title || '') ||
          (columns.length >= 2 && idx === columns.length - 1)
        )
        .map(c => c._id)
    );

    let completed = 0;
    let overdue = 0;
    let dueToday = 0;
    let checkTotal = 0;
    let checkDone = 0;
    const byPriority = { critical: 0, high: 0, medium: 0, low: 0, none: 0 };
    const byMember = new Map();

    (board?.members || []).forEach(m => {
      if (m.user?._id) {
        byMember.set(m.user._id, { user: m.user, count: 0 });
      }
    });

    allCards.forEach(c => {
      const isDone = doneColIds.has(c.column);
      if (isDone) completed++;

      if (c.dueDate) {
        const d = new Date(c.dueDate);
        if (!isDone && d < todayStart) overdue++;
        else if (d >= todayStart && d < todayEnd) dueToday++;
      }

      byPriority[c.priority || 'none'] = (byPriority[c.priority || 'none'] || 0) + 1;

      if (Array.isArray(c.checklist)) {
        checkTotal += c.checklist.length;
        checkDone += c.checklist.filter(i => i.completed).length;
      }

      (c.assignees || []).forEach(a => {
        const id = a._id || a;
        if (byMember.has(id)) {
          byMember.get(id).count++;
        }
      });
    });

    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const checklistPct = checkTotal > 0 ? Math.round((checkDone / checkTotal) * 100) : 0;
    const maxColCount = Math.max(1, ...byColumn.map(c => c.count));
    const membersArr = Array.from(byMember.values()).sort((a, b) => b.count - a.count);

    return {
      total, completed, overdue, dueToday,
      completionPct, checkTotal, checkDone, checklistPct,
      byPriority, byColumn, maxColCount, membersArr
    };
  }, [board]);

  const priorityColors = {
    critical: '#ed4245',
    high: '#f0b232',
    medium: '#fee75c',
    low: '#5865f2',
    none: '#4e5058'
  };

  return (
    <div className="card-modal-overlay" onClick={onClose}>
      <div className="stats-modal" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FiBarChart2 /> {t('stats.title')}
          </h2>
          <button className="card-modal-close" onClick={onClose}><FiX /></button>
        </div>

        <div className="stats-body">
          {/* KPI grid */}
          <div className="stats-kpi-grid">
            <div className="stats-kpi">
              <FiLayers className="stats-kpi-icon indigo" />
              <div className="stats-kpi-val">{stats.total}</div>
              <div className="stats-kpi-label">{t('stats.totalCards')}</div>
            </div>
            <div className="stats-kpi">
              <FiCheckCircle className="stats-kpi-icon green" />
              <div className="stats-kpi-val">{stats.completed}</div>
              <div className="stats-kpi-label">{t('stats.completed')}</div>
            </div>
            <div className="stats-kpi">
              <FiAlertCircle className="stats-kpi-icon red" />
              <div className="stats-kpi-val">{stats.overdue}</div>
              <div className="stats-kpi-label">{t('stats.overdue')}</div>
            </div>
            <div className="stats-kpi">
              <FiClock className="stats-kpi-icon yellow" />
              <div className="stats-kpi-val">{stats.dueToday}</div>
              <div className="stats-kpi-label">{t('stats.dueToday')}</div>
            </div>
          </div>

          {/* Progress bars */}
          <div className="stats-card">
            <div className="stats-row-head">
              <span>{t('stats.completionRate')}</span>
              <strong>{stats.completionPct}%</strong>
            </div>
            <div className="stats-bar-track">
              <div className="stats-bar-fill green" style={{ width: `${stats.completionPct}%` }} />
            </div>

            {stats.checkTotal > 0 && (
              <>
                <div className="stats-row-head" style={{ marginTop: 14 }}>
                  <span>{t('stats.checklistProgress')} ({stats.checkDone}/{stats.checkTotal})</span>
                  <strong>{stats.checklistPct}%</strong>
                </div>
                <div className="stats-bar-track">
                  <div className="stats-bar-fill indigo" style={{ width: `${stats.checklistPct}%` }} />
                </div>
              </>
            )}
          </div>

          {/* Columns breakdown */}
          <div className="stats-card">
            <div className="stats-section-title">{t('stats.byColumn')}</div>
            <div className="stats-bars-list">
              {stats.byColumn.map(col => (
                <div key={col.id} className="stats-bar-row">
                  <span className="stats-bar-label">{col.title}</span>
                  <div className="stats-bar-track">
                    <div
                      className="stats-bar-fill"
                      style={{
                        width: `${Math.round((col.count / stats.maxColCount) * 100)}%`,
                        background: col.color
                      }}
                    />
                  </div>
                  <span className="stats-bar-count">{col.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Priorities */}
          <div className="stats-card">
            <div className="stats-section-title">{t('stats.byPriority')}</div>
            <div className="stats-prio-grid">
              {['critical', 'high', 'medium', 'low', 'none'].map(p => (
                <div key={p} className="stats-prio-chip">
                  <span className="stats-prio-dot" style={{ background: priorityColors[p] }} />
                  <span>{t(`card.priorities.${p}`)}</span>
                  <strong>{stats.byPriority[p] || 0}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Members workload */}
          {stats.membersArr.length > 0 && (
            <div className="stats-card">
              <div className="stats-section-title">{t('stats.byMember')}</div>
              <div className="stats-members-list">
                {stats.membersArr.map(({ user, count }) => (
                  <div key={user._id} className="stats-member-row">
                    <div className="stats-member-info">
                      {renderAvatar(user, 26)}
                      <span>{user.displayName || user.username}</span>
                    </div>
                    <span className="stats-member-count">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BoardStatsModal;
