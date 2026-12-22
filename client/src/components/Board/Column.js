import React, { useState, useEffect, useRef } from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';
import { useTranslation } from '../../i18n';
import { useToast } from '../../context/ToastContext';
import { renderAvatar } from '../../utils/avatar';
import { getFileUrl } from '../../utils/attachments';
import api from '../../utils/api';
import CardContextMenu from './CardContextMenu';
import {
  FiPlus, FiEdit2, FiTrash2, FiMoreHorizontal, FiMoreVertical,
  FiDroplet, FiMaximize2, FiMinimize2, FiCopy, FiInbox,
  FiPaperclip, FiChevronLeft, FiChevronRight, FiLayers
} from 'react-icons/fi';

const CARD_TEMPLATES = [
  {
    key: 'bug',
    label: 'Баг',
    title: 'Баг: ',
    priority: 'high',
    checklist: [
      { text: 'Воспроизвести ошибку', completed: false },
      { text: 'Найти причину', completed: false },
      { text: 'Исправить и проверить', completed: false }
    ]
  },
  {
    key: 'feature',
    label: 'Фича',
    title: 'Фича: ',
    priority: 'medium',
    checklist: [
      { text: 'Спроектировать UI/логику', completed: false },
      { text: 'Реализовать', completed: false },
      { text: 'Протестировать на телефоне', completed: false }
    ]
  },
  {
    key: 'meeting',
    label: 'Встреча',
    title: 'Встреча: ',
    priority: 'low',
    checklist: [
      { text: 'Подготовить повестку', completed: false },
      { text: 'Зафиксировать итоги', completed: false }
    ]
  }
];
import { BsClock, BsChatDots, BsCheckSquare } from 'react-icons/bs';

const COLUMN_COLORS = [
  '#ed4245', '#f0b232', '#fee75c', '#57f287', '#23a559',
  '#5865f2', '#00a8fc', '#eb459e', '#9b59b6', '#4e5058',
];

function Column({
  column, boardId, dragHandleProps, onCardClick, onUpdate,
  members, userRole, allColumns, showDescPreview, savedLabels,
  forceAddCard, onCancelQuickAdd
}) {
  const { t } = useTranslation();
  const { showToast, confirmDialog } = useToast();
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardPriority, setNewCardPriority] = useState('none');
  const [newCardChecklist, setNewCardChecklist] = useState([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(column.title);
  const [contextMenu, setContextMenu] = useState(null);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('collapsedColumns') || '[]');
      return saved.includes(column._id);
    } catch { return false; }
  });

  const toggleCollapse = (value) => {
    setCollapsed(value);
    try {
      const saved = JSON.parse(localStorage.getItem('collapsedColumns') || '[]');
      if (value) {
        if (!saved.includes(column._id)) saved.push(column._id);
      } else {
        const idx = saved.indexOf(column._id);
        if (idx !== -1) saved.splice(idx, 1);
      }
      localStorage.setItem('collapsedColumns', JSON.stringify(saved));
    } catch {}
  };
  const columnMenuRef = useRef(null);
  const addCardRef = useRef(null);

  const canEdit = ['member', 'admin', 'owner'].includes(userRole);
  const canDeleteColumn = ['admin', 'owner'].includes(userRole);

  // Быстрое добавление по горячей клавише
  useEffect(() => {
    if (forceAddCard) {
      setAddingCard(true);
      setTimeout(() => {
        if (addCardRef.current) addCardRef.current.focus();
      }, 50);
    }
  }, [forceAddCard]);

  // Закрыть меню при клике вне
  useEffect(() => {
    if (!showColumnMenu) return;
    const handle = (e) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(e.target)) {
        setShowColumnMenu(false);
        setShowColorPicker(false);
      }
    };
    document.addEventListener('mousedown', handle);
    document.addEventListener('touchstart', handle);
    return () => {
      document.removeEventListener('mousedown', handle);
      document.removeEventListener('touchstart', handle);
    };
  }, [showColumnMenu]);

  const cancelAddCard = () => {
    setAddingCard(false);
    setNewCardTitle('');
    setNewCardPriority('none');
    setNewCardChecklist([]);
    setShowTemplates(false);
    if (onCancelQuickAdd) onCancelQuickAdd();
  };

  const applyTemplate = (tpl) => {
    setNewCardTitle(tpl.title);
    setNewCardPriority(tpl.priority);
    setNewCardChecklist(tpl.checklist);
    setShowTemplates(false);
    setTimeout(() => addCardRef.current?.focus(), 20);
  };

  const addCard = async () => {
    if (!newCardTitle.trim() || !canEdit) return;
    try {
      await api.post('/cards', {
        title: newCardTitle,
        columnId: column._id,
        boardId,
        priority: newCardPriority,
        checklist: newCardChecklist
      });
      setNewCardTitle('');
      setNewCardPriority('none');
      setNewCardChecklist([]);
      setShowTemplates(false);
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const colIndex = allColumns ? allColumns.findIndex(c => c._id === column._id) : -1;
  const prevCol = colIndex > 0 ? allColumns[colIndex - 1] : null;
  const nextCol = colIndex >= 0 && colIndex < (allColumns?.length || 0) - 1 ? allColumns[colIndex + 1] : null;

  const quickMoveCard = async (e, cardData, targetCol) => {
    e.stopPropagation();
    if (!canEdit || !targetCol) return;
    try {
      await api.put(`/cards/${cardData._id}/move`, {
        sourceColumnId: column._id,
        destColumnId: targetCol._id,
        newOrder: targetCol.cards?.length || 0
      });
      showToast(`→ ${targetCol.title}`, 'success', 1800);
      if (onUpdate) onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const updateColumn = async () => {
    if (!editTitle.trim() || !canEdit) return;
    try {
      await api.put(`/columns/${column._id}`, { title: editTitle });
      setEditing(false);
    } catch (err) { console.error(err); }
  };

  const changeColor = async (color) => {
    try {
      await api.put(`/columns/${column._id}`, { color });
      setShowColorPicker(false);
      setShowColumnMenu(false);
    } catch (err) { console.error(err); }
  };

  const deleteColumn = async () => {
    if (!canDeleteColumn) return;
    const ok = await confirmDialog({
      title: t('column.delete'),
      message: t('board.deleteColumnConfirm', { name: column.title }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      danger: true
    });
    if (!ok) return;
    try {
      await api.delete(`/columns/${column._id}`);
      showToast(t('common.success'), 'success');
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const duplicateColumn = async () => {
    try {
      const res = await api.post('/columns', {
        title: `${column.title} (${t('contextMenu.copyLabel')})`,
        boardId,
        color: column.color
      });
      // Копируем карточки
      for (const card of column.cards || []) {
        await api.post('/cards', {
          title: card.title,
          description: card.description,
          columnId: res.data._id,
          boardId,
          priority: card.priority
        });
      }
      onUpdate();
      setShowColumnMenu(false);
    } catch (err) { console.error(err); }
  };

  const handleCardContextMenu = (e, card) => {
    e.preventDefault();
    e.stopPropagation();
    const x = e.clientX || (e.currentTarget.getBoundingClientRect().left + 12);
    const y = e.clientY || (e.currentTarget.getBoundingClientRect().bottom + 4);
    setContextMenu({ card, position: { x, y } });
  };

  const formatDueDate = (date) => {
    if (!date) return null;
    const d = new Date(date);
    const days = Math.ceil((d - new Date()) / (1000 * 60 * 60 * 24));
    if (days < 0) return { text: t('board.due.overdue'), className: 'overdue' };
    if (days === 0) return { text: t('board.due.today'), className: 'soon' };
    if (days === 1) return { text: t('board.due.tomorrow'), className: 'soon' };
    if (days <= 7) return { text: t('board.due.days', { count: days }), className: 'soon' };
    return { text: d.toLocaleDateString(), className: '' };
  };

  const truncateDesc = (text, maxLen = 80) => {
    if (!text) return '';
    const plain = text
      .replace(/#{1,6}\s/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/>\s/g, '')
      .replace(/---/g, '')
      .trim();
    return plain.length <= maxLen ? plain : plain.substring(0, maxLen) + '...';
  };

  const cardCount = column.cards?.length || 0;

  // ===== Свёрнутый столбец =====
  if (collapsed) {
    return (
      <div className="column column-collapsed" onClick={() => toggleCollapse(false)}>
        <div className="column-collapsed-color" style={{ background: column.color }} />
        <div className="column-collapsed-title">{column.title}</div>
        <div className="column-collapsed-count">{cardCount}</div>
        <FiMaximize2 className="column-collapsed-expand" />
      </div>
    );
  }

  return (
    <div className="column" style={{ '--col-color': column.color || '#5865f2' }}>
      <div className="column-accent-bar" style={{ background: column.color || '#5865f2' }} />
      {/* ===== ШАПКА СТОЛБЦА ===== */}
      <div className="column-header" {...dragHandleProps}>
        <div className="column-header-left">
          <div
            className="column-color-dot"
            style={{ background: column.color }}
            onClick={(e) => { e.stopPropagation(); canEdit && setShowColorPicker(!showColorPicker); }}
            title={canEdit ? t('column.changeColor') : ''}
          />
          {editing ? (
            <input
              type="text"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onBlur={updateColumn}
              autoFocus
              className="column-title-input"
              onKeyDown={e => {
                if (e.key === 'Enter') updateColumn();
                if (e.key === 'Escape') { setEditing(false); setEditTitle(column.title); }
              }}
            />
          ) : (
            <span
              className="column-title"
              onDoubleClick={() => canEdit && setEditing(true)}
            >
              {column.title}
            </span>
          )}
          <span className="column-count">{cardCount}</span>
        </div>

        {canEdit && (
          <div className="column-header-actions">
            <button
              className="column-action-btn"
              onClick={(e) => { e.stopPropagation(); setShowColumnMenu(!showColumnMenu); }}
            >
              <FiMoreHorizontal />
            </button>
          </div>
        )}

        {/* Выпадающее меню столбца */}
        {showColumnMenu && (
          <div className="column-dropdown" ref={columnMenuRef}>
            <button className="column-dropdown-item" onClick={() => { setEditing(true); setShowColumnMenu(false); }}>
              <FiEdit2 /><span>{t('column.rename')}</span>
            </button>
            <button className="column-dropdown-item" onClick={() => setShowColorPicker(!showColorPicker)}>
              <FiDroplet /><span>{t('column.changeColor')}</span>
            </button>

            {showColorPicker && (
              <div className="column-color-grid">
                {COLUMN_COLORS.map(c => (
                  <div
                    key={c}
                    className={`column-color-option ${column.color === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => changeColor(c)}
                  />
                ))}
              </div>
            )}

            <button className="column-dropdown-item" onClick={() => { toggleCollapse(true); setShowColumnMenu(false); }}>
              <FiMinimize2 /><span>{t('column.collapse')}</span>
            </button>
            <button className="column-dropdown-item" onClick={duplicateColumn}>
              <FiCopy /><span>{t('column.duplicate')}</span>
            </button>

            {canDeleteColumn && (
              <>
                <div className="column-dropdown-divider" />
                <button className="column-dropdown-item danger" onClick={() => { deleteColumn(); setShowColumnMenu(false); }}>
                  <FiTrash2 /><span>{t('column.delete')}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ===== КАРТОЧКИ ===== */}
      <Droppable droppableId={column._id} type="card">
        {(provided, snapshot) => (
          <div
            className={`column-cards ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            <div className="column-cards-inner">
              {cardCount === 0 && (
                <div className="column-empty-state">
                  <FiInbox size={20} className="column-empty-icon" />
                  <span>{t('board.addCard')}</span>
                </div>
              )}
              {column.cards?.map((cardData, index) => {
                const due = formatDueDate(cardData.dueDate);
                const checkDone = cardData.checklist?.filter(c => c.completed).length || 0;
                const checkTotal = cardData.checklist?.length || 0;
                const descPreview = showDescPreview ? truncateDesc(cardData.description) : '';

                return (
                  <Draggable key={cardData._id} draggableId={cardData._id} index={index}
                    isDragDisabled={!canEdit}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        className={`card ${snapshot.isDragging ? 'dragging' : ''}`}
                        onClick={() => onCardClick(cardData)}
                        onContextMenu={(e) => handleCardContextMenu(e, cardData)}
                      >
                        <div className={`card-priority-bar ${cardData.priority}`} />

                        {cardData.coverImage && (
                          <div className="card-cover-img-wrap">
                            <img
                              src={getFileUrl(cardData.coverImage)}
                              alt=""
                              className="card-cover-img"
                              loading="lazy"
                            />
                          </div>
                        )}

                        {cardData.labels?.length > 0 && (
                          <div className="card-labels">
                            {cardData.labels.map((labelId, i) => {
                              const label = savedLabels?.find(l => l._id === labelId) || (labelId && labelId.color ? labelId : null);
                              if (!label) return null;
                              return (
                                <span key={i} className="card-label" style={{ background: label.color }}>
                                  {label.text}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        <div className="card-top-row">
                          <div className="card-title">{cardData.title}</div>
                          <button
                            type="button"
                            className="card-mobile-menu-btn"
                            onClick={(e) => handleCardContextMenu(e, cardData)}
                            aria-label={t('common.actions')}
                          >
                            <FiMoreVertical size={15} />
                          </button>
                        </div>

                        {descPreview && (
                          <div className="card-desc-preview">{descPreview}</div>
                        )}

                        <div className="card-footer">
                          <div className="card-meta">
                            {cardData.priority !== 'none' && (
                              <span className={`priority-badge ${cardData.priority}`}>
                                {t(`card.priorityLabels.${cardData.priority}`)}
                              </span>
                            )}
                            {due && (
                              <span className={`card-due ${due.className}`}>
                                <BsClock size={11} />{due.text}
                              </span>
                            )}
                            {cardData.comments?.length > 0 && (
                              <span className="card-meta-item">
                                <BsChatDots size={12} />{cardData.comments.length}
                              </span>
                            )}
                            {cardData.attachments?.length > 0 && (
                              <span className="card-meta-item">
                                <FiPaperclip size={11} />{cardData.attachments.length}
                              </span>
                            )}
                            {checkTotal > 0 && (
                              <span className={`card-meta-item ${checkDone === checkTotal ? 'check-done' : ''}`}>
                                <BsCheckSquare size={11} />{checkDone}/{checkTotal}
                              </span>
                            )}
                          </div>

                          <div className="card-footer-right">
                            {canEdit && (prevCol || nextCol) && (
                              <div className="card-quick-move">
                                {prevCol && (
                                  <button
                                    type="button"
                                    className="card-quick-move-btn"
                                    onClick={(e) => quickMoveCard(e, cardData, prevCol)}
                                    title={`← ${prevCol.title}`}
                                    aria-label={`Move to ${prevCol.title}`}
                                  >
                                    <FiChevronLeft size={13} />
                                  </button>
                                )}
                                {nextCol && (
                                  <button
                                    type="button"
                                    className="card-quick-move-btn"
                                    onClick={(e) => quickMoveCard(e, cardData, nextCol)}
                                    title={`→ ${nextCol.title}`}
                                    aria-label={`Move to ${nextCol.title}`}
                                  >
                                    <FiChevronRight size={13} />
                                  </button>
                                )}
                              </div>
                            )}
                            {cardData.assignees?.length > 0 && (
                              <div className="card-assignees">
                                {cardData.assignees.slice(0, 3).map(a => (
                                  <React.Fragment key={a._id}>
                                    {renderAvatar(a, 22, 'card-assignee-avatar')}
                                  </React.Fragment>
                                ))}
                                {cardData.assignees.length > 3 && (
                                  <div className="card-assignee-avatar card-assignee-more">
                                    +{cardData.assignees.length - 3}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          </div>
        )}
      </Droppable>

      {/* ===== ДОБАВИТЬ КАРТОЧКУ ===== */}
      {canEdit && (
        addingCard ? (
          <div className="add-card-section">
            <div className="add-card-form-new">
              <textarea
                ref={addCardRef}
                className="add-card-textarea"
                value={newCardTitle}
                onChange={e => setNewCardTitle(e.target.value)}
                placeholder={t('board.cardTitlePlaceholder')}
                autoFocus
                rows={2}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addCard(); }
                  if (e.key === 'Escape') cancelAddCard();
                }}
              />
              {showTemplates && (
                <div className="add-card-templates">
                  {CARD_TEMPLATES.map(tpl => (
                    <button
                      key={tpl.key}
                      type="button"
                      className="add-card-tpl-chip"
                      onClick={() => applyTemplate(tpl)}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="add-card-options">
                <div className="add-card-priority-picker">
                  {['none', 'low', 'medium', 'high', 'critical'].map(p => (
                    <button
                      key={p}
                      type="button"
                      className={`priority-dot-btn ${newCardPriority === p ? 'active' : ''}`}
                      onClick={() => setNewCardPriority(p)}
                      title={t(`card.priorities.${p}`)}
                    >
                      <div className={`priority-dot-color ${p}`} />
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`priority-tpl-btn ${showTemplates ? 'active' : ''}`}
                    onClick={() => setShowTemplates(prev => !prev)}
                    title={t('card.templates')}
                  >
                    <FiLayers size={13} />
                  </button>
                </div>
                <div className="add-card-buttons">
                  <button className="btn-primary btn-sm" onClick={addCard} disabled={!newCardTitle.trim()}>
                    {t('common.add')}
                  </button>
                  <button className="btn-ghost btn-sm" onClick={cancelAddCard}>
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <button className="add-card-btn" onClick={() => setAddingCard(true)}>
            <FiPlus /><span>{t('board.addCard')}</span>
          </button>
        )
      )}

      {/* Контекстное меню */}
      {contextMenu && (
        <CardContextMenu
          card={contextMenu.card}
          boardId={boardId}
          columns={allColumns}
          members={members}
          userRole={userRole}
          position={contextMenu.position}
          onClose={() => setContextMenu(null)}
          onUpdate={onUpdate}
          onOpenCard={onCardClick}
        />
      )}
    </div>
  );
}

export default Column;