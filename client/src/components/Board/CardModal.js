import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { useToast } from '../../context/ToastContext';
import { renderAvatar } from '../../utils/avatar';
import { getFileUrl, isImageFile, formatFileSize } from '../../utils/attachments';
import api from '../../utils/api';
import MarkdownEditor from './MarkdownEditor';
import MarkdownRenderer from './MarkdownRenderer';
import {
  FiX, FiTrash2, FiCheck, FiTag,
  FiMessageSquare, FiCheckSquare, FiEyeOff, FiEdit2,
  FiCalendar, FiPlus, FiPaperclip, FiImage, FiDownload,
  FiFile, FiLink2, FiArrowRight
} from 'react-icons/fi';

function CardModal({ card, boardId, members, allColumns = [], userRole, savedLabels = [], onClose, onUpdate }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast, confirmDialog } = useToast();
  const fileInputRef = useRef(null);

  const canEdit = ['member', 'admin', 'owner'].includes(userRole);
  const isViewer = userRole === 'viewer';

  const [title, setTitle] = useState(card.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [description, setDescription] = useState(card.description || '');
  const [priority, setPriority] = useState(card.priority);
  const [dueDate, setDueDate] = useState(card.dueDate ? card.dueDate.slice(0, 10) : '');
  const [labels, setLabels] = useState(card.labels || []);
  const [assignees, setAssignees] = useState(card.assignees || []);
  const [checklist, setChecklist] = useState(card.checklist || []);
  const [comments, setComments] = useState(card.comments || []);
  const [attachments, setAttachments] = useState(card.attachments || []);
  const [coverImage, setCoverImage] = useState(card.coverImage || '');
  const [uploading, setUploading] = useState(false);
  const [previewImg, setPreviewImg] = useState(null);
  const [currentColumnId, setCurrentColumnId] = useState(card.column);

  const [newComment, setNewComment] = useState('');
  const [newLabelText, setNewLabelText] = useState('');
  const [newLabelColor, setNewLabelColor] = useState('#5865f2');
  const [showLabelPanel, setShowLabelPanel] = useState(false);
  const [showAssigneePanel, setShowAssigneePanel] = useState(false);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [showAddCheck, setShowAddCheck] = useState(false);
  const [activeSection, setActiveSection] = useState(null); // 'labels' | 'assignees' | 'checklist'

  const labelColors = [
    '#5865f2', '#7c8af8', '#00a8fc', '#57f287', '#23a559',
    '#fee75c', '#f0b232', '#eb459e', '#ed4245', '#e74c8a',
    '#9b59b6', '#4e5058'
  ];
  const descTimeout = useRef(null);

  React.useEffect(() => {
    setLabels(card.labels || []);
  }, [card.labels]);

  React.useEffect(() => {
    setChecklist(card.checklist || []);
  }, [card.checklist]);

  React.useEffect(() => {
    setComments(card.comments || []);
  }, [card.comments]);

  React.useEffect(() => {
    setAttachments(card.attachments || []);
    setCoverImage(card.coverImage || '');
    setCurrentColumnId(card.column);
  }, [card.attachments, card.coverImage, card.column]);

  // ===== Сохранение =====
  const saveTitle = async () => {
    if (!title.trim() || !canEdit) return;
    try { await api.put(`/cards/${card._id}`, { title: title.trim() }); setEditingTitle(false); }
    catch (err) { console.error(err); }
  };

  const handleDescChange = (v) => {
    if (!canEdit) return;
    setDescription(v);
    if (descTimeout.current) clearTimeout(descTimeout.current);
    descTimeout.current = setTimeout(async () => {
      try { await api.put(`/cards/${card._id}`, { description: v }); }
      catch (err) { console.error(err); }
    }, 800);
  };

  const handlePriorityChange = async (v) => {
    if (!canEdit) return;
    setPriority(v);
    try { await api.put(`/cards/${card._id}`, { priority: v }); }
    catch (err) { console.error(err); }
  };

  const handleDueDateChange = async (v) => {
    if (!canEdit) return;
    setDueDate(v);
    try { await api.put(`/cards/${card._id}`, { dueDate: v || null }); }
    catch (err) { console.error(err); }
  };

  // ===== Теги (Labels) =====
  const toggleQuickLabel = async (labelId) => {
    if (!canEdit) return;
    const isAdded = labels.includes(labelId);
    let nl;
    if (isAdded) {
      nl = labels.filter(id => id !== labelId);
    } else {
      nl = [...labels, labelId];
    }
    setLabels(nl);
    try { await api.put(`/cards/${card._id}`, { labels: nl }); }
    catch (err) { console.error(err); }
  };

  const addOrUpdateBoardLabel = async (labelData) => {
    if (!labelData.text.trim() || !canEdit) return;
    try {
      let res;
      if (labelData._id) {
        // Update existing label
        res = await api.put(`/boards/${boardId}/labels/${labelData._id}`, {
          text: labelData.text,
          color: labelData.color
        });
        onUpdate();
      } else {
        // Create new label
        res = await api.post(`/boards/${boardId}/labels`, {
          text: labelData.text,
          color: labelData.color
        });
        
        const { newLabel } = res.data;
        if (newLabel) {
           // Auto-assign new label to card
           const nl = [...labels, newLabel._id];
           setLabels(nl);
           await api.put(`/cards/${card._id}`, { labels: nl });
        }
        onUpdate();
      }
    } catch (err) { console.error(err); }
  };

  const deleteBoardLabel = async (labelId) => {
    if (!canEdit) return;
    try {
      await api.delete(`/boards/${boardId}/labels/${labelId}`);
      onUpdate();
    } catch (err) { console.error(err); }
  };

  // ===== Исполнители =====
  const toggleAssignee = async (member) => {
    if (!canEdit) return;
    const mid = member.user?._id || member._id;
    const isAssigned = assignees.some(a => a._id === mid);
    const na = isAssigned
      ? assignees.filter(a => a._id !== mid)
      : [...assignees, { _id: mid, username: member.user?.username || member.username, avatar: member.user?.avatar || member.avatar }];
    setAssignees(na);
    try { await api.put(`/cards/${card._id}`, { assignees: na.map(a => a._id) }); }
    catch (err) { console.error(err); }
  };

  // ===== Комментарии =====
  const addComment = async () => {
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/cards/${card._id}/comments`, { text: newComment });
      setComments(res.data.comments);
      setNewComment('');
    } catch (err) { console.error(err); }
  };

  // ===== Чеклист =====
  const addCheckItem = async () => {
    if (!newCheckItem.trim() || !canEdit) return;
    const nc = [...checklist, { text: newCheckItem, completed: false }];
    setChecklist(nc);
    setNewCheckItem('');
    try { await api.put(`/cards/${card._id}`, { checklist: nc }); }
    catch (err) { console.error(err); }
  };

  const toggleCheckItem = async (i) => {
    if (!canEdit) return;
    const nc = checklist.map((item, idx) => idx === i ? { ...item, completed: !item.completed } : item);
    setChecklist(nc);
    try { await api.put(`/cards/${card._id}`, { checklist: nc }); }
    catch (err) { console.error(err); }
  };

  const removeCheckItem = async (i) => {
    if (!canEdit) return;
    const nc = checklist.filter((_, idx) => idx !== i);
    setChecklist(nc);
    try { await api.put(`/cards/${card._id}`, { checklist: nc }); }
    catch (err) { console.error(err); }
  };

  // ===== Вложения и обложка =====
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast(t('card.fileTooLarge'), 'error');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const res = await api.post(`/cards/${card._id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAttachments(res.data.attachments || []);
      setCoverImage(res.data.coverImage || '');
      showToast(t('card.fileUploaded'), 'success');
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteAttachment = async (attId) => {
    const ok = await confirmDialog({
      title: t('common.delete'),
      message: t('card.deleteAttachmentConfirm'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      danger: true
    });
    if (!ok) return;
    try {
      const res = await api.delete(`/cards/${card._id}/attachments/${attId}`);
      setAttachments(res.data.attachments || []);
      setCoverImage(res.data.coverImage || '');
      showToast(t('common.success'), 'success');
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const setAsCover = async (url) => {
    try {
      const next = coverImage === url ? '' : url;
      const res = await api.put(`/cards/${card._id}/cover`, { coverImage: next });
      setCoverImage(res.data.coverImage || '');
      showToast(next ? t('card.coverSet') : t('card.coverRemoved'), 'success', 2000);
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const handleMoveColumn = async (destColumnId) => {
    if (!canEdit || destColumnId === currentColumnId) return;
    const destCol = allColumns.find(c => c._id === destColumnId);
    try {
      await api.put(`/cards/${card._id}/move`, {
        sourceColumnId: currentColumnId,
        destColumnId,
        newOrder: destCol?.cards?.length || 0
      });
      setCurrentColumnId(destColumnId);
      showToast(`→ ${destCol?.title || ''}`, 'success', 2000);
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const copyCardLink = () => {
    const url = `${window.location.origin}/board/${boardId}?card=${card._id}`;
    navigator.clipboard.writeText(url);
    showToast(t('common.copied'), 'success', 2000);
  };

  const deleteCard = async () => {
    if (!canEdit) return;
    const ok = await confirmDialog({
      title: t('card.deleteCard'),
      message: t('card.deleteCardConfirm'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      danger: true
    });
    if (!ok) return;
    try {
      await api.delete(`/cards/${card._id}`);
      showToast(t('common.success'), 'success');
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const checkDone = checklist.filter(c => c.completed).length;
  const checkTotal = checklist.length;
  const checkProgress = checkTotal > 0 ? (checkDone / checkTotal) * 100 : 0;

  const formatTime = (date) => {
    const mins = Math.floor((Date.now() - new Date(date)) / 60000);
    if (mins < 1) return t('card.justNow');
    if (mins < 60) return t('card.minutesAgo', { count: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('card.hoursAgo', { count: hours });
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="card-modal-overlay" onClick={onClose}>
      <div className="card-modal-new" onClick={e => e.stopPropagation()}>

        {/* Cover image banner */}
        {coverImage && (
          <div className="cm-cover-banner">
            <img src={getFileUrl(coverImage)} alt="" onClick={() => setPreviewImg(getFileUrl(coverImage))} />
            {canEdit && (
              <button type="button" className="cm-cover-remove" onClick={() => setAsCover(coverImage)} title={t('card.removeCover')}>
                <FiX size={14} /><span>{t('card.removeCover')}</span>
              </button>
            )}
          </div>
        )}

        {/* Priority color strip */}
        <div className="cm-priority-strip" style={{
          background: priority === 'critical' ? 'linear-gradient(90deg, #ed4245, #ff6b6b)'
            : priority === 'high' ? 'linear-gradient(90deg, #f0b232, #ffd06a)'
            : priority === 'medium' ? 'linear-gradient(90deg, #fee75c, #fff1a0)'
            : priority === 'low' ? 'linear-gradient(90deg, #5865f2, #7c8af8)'
            : 'linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))'
        }} />

        {/* ===== HEADER ===== */}
        <div className="cm-header">
          <div className="cm-header-left">
            {editingTitle && canEdit ? (
              <input type="text" className="cm-title-input" value={title}
                onChange={e => setTitle(e.target.value)} autoFocus
                onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setTitle(card.title); setEditingTitle(false); } }}
                onBlur={saveTitle} />
            ) : (
              <div className="cm-title-row" onClick={() => canEdit && setEditingTitle(true)}>
                <h2 className="cm-title">{title}</h2>
                {canEdit && <FiEdit2 className="cm-title-edit-icon" />}
              </div>
            )}

            {/* Priority + Due inline */}
            <div className="cm-meta-row">
              {priority !== 'none' && (
                <span className={`priority-badge ${priority}`}>
                  {t(`card.priorityLabels.${priority}`)}
                </span>
              )}
              {dueDate && (
                <span className="cm-due-badge">
                  <FiCalendar size={11} />
                  {new Date(dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
          <div className="cm-header-actions">
            <button className="cm-close" onClick={copyCardLink} title={t('contextMenu.copyLink')}>
              <FiLink2 size={16} />
            </button>
            <button className="cm-close" onClick={onClose}><FiX /></button>
          </div>
        </div>

        {isViewer && (
          <div className="viewer-banner" style={{ margin: '0 20px', borderRadius: 8 }}>
            <FiEyeOff size={14} /><span>{t('board.viewerCantEdit')}</span>
          </div>
        )}

        {/* ===== BODY ===== */}
        <div className="cm-body">
          <div className="cm-main">

            {/* Текущие метки */}
            {labels.length > 0 && (
              <div className="cm-section">
                <div className="cm-section-title"><FiTag size={13} />{t('card.labels')}</div>
                <div className="cm-labels-row">
                  {labels.map((labelId, i) => {
                    const label = savedLabels.find(l => l._id === labelId);
                    if (!label) return null;
                    return (
                      <div key={i} className="cm-label" style={{ background: label.color }}>
                        <span>{label.text}</span>
                        {canEdit && <button className="cm-label-x" onClick={() => toggleQuickLabel(labelId)}>×</button>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Исполнители */}
            {assignees.length > 0 && (
              <div className="cm-section">
                <div className="cm-section-title">{t('card.assignees')}</div>
                <div className="cm-assignees-row">
                  {assignees.map(a => (
                    <div key={a._id} className="cm-assignee">
                      {renderAvatar(a, 24)}
                      <span>{a.username}</span>
                      {canEdit && <button className="cm-assignee-x" onClick={() => toggleAssignee(a)}>×</button>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Описание */}
            <div className="cm-section">
              <div className="cm-section-title">{t('card.description')}</div>
              {canEdit ? (
                <MarkdownEditor value={description} onChange={handleDescChange}
                  placeholder={t('card.descriptionPlaceholder')} />
              ) : (
                <div className="cm-desc-view">
                  {description ? <MarkdownRenderer content={description} /> :
                    <p className="cm-placeholder">{t('card.descriptionPlaceholder')}</p>}
                </div>
              )}
            </div>

            {/* Чеклист */}
            {(checklist.length > 0 || showAddCheck) && (
              <div className="cm-section">
                <div className="cm-section-title">
                  <FiCheckSquare size={14} />
                  {t('card.checklist')} ({checkDone}/{checkTotal})
                </div>
                {checkTotal > 0 && (
                  <div className="cm-progress">
                    <div className={`cm-progress-bar ${checkProgress === 100 ? 'done' : ''}`}
                      style={{ width: `${checkProgress}%` }} />
                  </div>
                )}
                <div className="cm-checklist">
                  {checklist.map((item, i) => (
                    <div key={i} className="cm-check-item">
                      <div className={`cm-checkbox ${item.completed ? 'checked' : ''}`}
                        onClick={() => toggleCheckItem(i)}
                        style={{ cursor: canEdit ? 'pointer' : 'default' }}>
                        {item.completed && <FiCheck size={11} color="white" />}
                      </div>
                      <span className={item.completed ? 'completed' : ''}>{item.text}</span>
                      {canEdit && <button className="cm-check-x" onClick={() => removeCheckItem(i)}>×</button>}
                    </div>
                  ))}
                </div>
                {showAddCheck && canEdit && (
                  <div className="cm-check-add">
                    <input type="text" value={newCheckItem} onChange={e => setNewCheckItem(e.target.value)}
                      placeholder={t('card.checklistItem')} autoFocus
                      onKeyDown={e => { if (e.key === 'Enter') addCheckItem(); if (e.key === 'Escape') setShowAddCheck(false); }} />
                    <button className="btn-primary btn-sm" onClick={addCheckItem}>{t('common.add')}</button>
                  </div>
                )}
              </div>
            )}

            {/* Вложения */}
            <div className="cm-section">
              <div className="cm-section-title cm-section-title-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <FiPaperclip size={13} />
                  {t('card.attachments')} ({attachments.length})
                </span>
                {canEdit && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      className="cm-attach-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                    >
                      <FiPlus size={12} />
                      {uploading ? t('card.uploading') : t('card.addAttachment')}
                    </button>
                  </>
                )}
              </div>

              {attachments.length === 0 ? (
                <div className="cm-attach-empty">{t('card.noAttachments')}</div>
              ) : (
                <div className="cm-attachments-grid">
                  {attachments.map(att => {
                    const url = getFileUrl(att.url);
                    const isImg = isImageFile(att.mimeType, att.url);
                    const isCover = coverImage === att.url;
                    return (
                      <div key={att._id} className="cm-att-card">
                        {isImg ? (
                          <div className="cm-att-thumb" onClick={() => setPreviewImg(url)}>
                            <img src={url} alt={att.name} loading="lazy" />
                            {isCover && <span className="cm-att-cover-badge">{t('card.cover')}</span>}
                          </div>
                        ) : (
                          <a href={url} target="_blank" rel="noreferrer" className="cm-att-file-icon">
                            <FiFile size={24} />
                          </a>
                        )}
                        <div className="cm-att-info">
                          <a href={url} target="_blank" rel="noreferrer" className="cm-att-name" title={att.name}>
                            {att.name}
                          </a>
                          <span className="cm-att-size">{formatFileSize(att.size)}</span>
                        </div>
                        <div className="cm-att-actions">
                          {isImg && canEdit && (
                            <button
                              type="button"
                              className={`cm-att-btn ${isCover ? 'active' : ''}`}
                              onClick={() => setAsCover(att.url)}
                              title={isCover ? t('card.removeCover') : t('card.makeCover')}
                            >
                              <FiImage size={13} />
                            </button>
                          )}
                          <a href={url} download={att.name} target="_blank" rel="noreferrer" className="cm-att-btn" title={t('card.download')}>
                            <FiDownload size={13} />
                          </a>
                          {canEdit && (
                            <button type="button" className="cm-att-btn danger" onClick={() => deleteAttachment(att._id)} title={t('common.delete')}>
                              <FiTrash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Комментарии */}
            <div className="cm-section">
              <div className="cm-section-title">
                <FiMessageSquare size={14} />
                {t('card.comments')} ({comments.length})
              </div>
              <div className="cm-comment-input-row">
                {renderAvatar(user, 28)}
                <input type="text" className="cm-comment-input" value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  placeholder={t('card.commentPlaceholder')}
                  onKeyDown={e => { if (e.key === 'Enter') addComment(); }} />
              </div>
              <div className="cm-comments-list">
                {comments.map((c, i) => (
                  <div key={i} className="cm-comment">
                    {renderAvatar(c.user, 28)}
                    <div className="cm-comment-body">
                      <div className="cm-comment-header">
                        <span className="cm-comment-author">{c.user?.username}</span>
                        <span className="cm-comment-time">{formatTime(c.createdAt)}</span>
                      </div>
                      <p className="cm-comment-text">{c.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ===== SIDEBAR ===== */}
          <div className="cm-sidebar">
            {canEdit && (
              <>
                {/* Переместить в столбец */}
                {allColumns.length > 1 && (
                  <div className="cm-sb-section">
                    <div className="cm-sb-title"><FiArrowRight size={11} style={{ marginRight: 4 }} />{t('contextMenu.moveTo')}</div>
                    <select
                      className="priority-select"
                      value={currentColumnId || ''}
                      onChange={e => handleMoveColumn(e.target.value)}
                    >
                      {allColumns.map(col => (
                        <option key={col._id} value={col._id}>{col.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Приоритет */}
                <div className="cm-sb-section">
                  <div className="cm-sb-title">{t('card.priority')}</div>
                  <div className="cm-priority-grid">
                    {['none', 'low', 'medium', 'high', 'critical'].map(p => (
                      <button key={p} className={`cm-priority-btn ${priority === p ? 'active' : ''} ${p}`}
                        onClick={() => handlePriorityChange(p)}>
                        <div className={`priority-dot-color ${p}`} />
                        <span>{t(`card.priorities.${p}`)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Срок */}
                <div className="cm-sb-section">
                  <div className="cm-sb-title">{t('card.dueDate')}</div>
                  <input type="date" className="cm-date-input" value={dueDate}
                    onChange={e => handleDueDateChange(e.target.value)} />
                  {dueDate && (
                    <button className="cm-clear-date" onClick={() => handleDueDateChange('')}>
                      {t('common.delete')}
                    </button>
                  )}
                </div>

                {/* Теги */}
                <div className="cm-sb-section">
                  <div className="cm-sb-title"><FiTag size={11} style={{marginRight: 4}} />{t('card.labels')}</div>

                  {/* Выбор из существующих или управление */}
                    {/* Выбор из существующих — то, что просили "за 1 кнопку" */}
                    {(savedLabels || []).length > 0 && (
                      <div className="cm-quick-labels-grid">
                        {savedLabels.map((sl) => {
                          const added = (labels || []).includes(sl._id);
                          return (
                            <button key={sl._id}
                              className={`cm-quick-label-btn ${added ? 'added' : ''}`}
                              style={{ '--label-color': sl.color }}
                              onClick={() => toggleQuickLabel(sl._id)}
                              title={sl.text}>
                              {added && <FiCheck size={10} className="cm-label-check-icon" />}
                              <span className="cm-label-btn-text">{sl.text}</span>
                              <div className="cm-label-btn-edit" onClick={(e) => {
                                e.stopPropagation();
                                setNewLabelText(sl.text);
                                setNewLabelColor(sl.color);
                                setActiveSection(sl._id);
                                setShowLabelPanel(true);
                              }}><FiEdit2 size={10} /></div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                  {/* Добавление нового или редактирование */}
                  {showLabelPanel ? (
                    <div className="cm-add-label-premium">
                      <div className="cm-label-preview-container">
                        <div className="cm-label-preview-bubble" style={{ background: newLabelColor }}>
                          {newLabelText || t('card.labelText')}
                        </div>
                      </div>
                      
                      <div className="cm-add-label-form-group">
                         <input type="text" value={newLabelText} onChange={e => setNewLabelText(e.target.value)}
                           placeholder={t('card.labelText')} autoFocus className="cm-label-input-field"
                           onKeyDown={e => {
                             if (e.key === 'Enter') {
                               addOrUpdateBoardLabel({ _id: activeSection, text: newLabelText, color: newLabelColor });
                               setShowLabelPanel(false);
                               setNewLabelText('');
                               setActiveSection(null);
                             }
                             if (e.key === 'Escape') { setShowLabelPanel(false); setActiveSection(null); setNewLabelText(''); }
                           }} />
                         
                         <div className="cm-label-color-selector">
                           {labelColors.map(c => (
                             <div key={c} className={`cm-color-bubble ${newLabelColor === c ? 'active' : ''}`}
                               style={{ background: c }} onClick={() => setNewLabelColor(c)} />
                           ))}
                         </div>

                         <div className="cm-label-form-actions">
                           <button className="btn-primary btn-sm cm-label-save-btn" onClick={() => {
                              addOrUpdateBoardLabel({ _id: activeSection, text: newLabelText, color: newLabelColor });
                              setShowLabelPanel(false);
                              setNewLabelText('');
                              setActiveSection(null);
                           }}
                             disabled={!newLabelText.trim()}>{activeSection ? t('common.save') : t('common.add')}</button>
                           
                           <button className="btn-ghost btn-sm" onClick={() => {
                             setShowLabelPanel(false);
                             setActiveSection(null);
                             setNewLabelText('');
                           }}>{t('common.cancel')}</button>

                           {activeSection && (
                             <button className="cm-label-delete-tiny" onClick={async () => {
                               const ok = await confirmDialog({
                                 title: t('common.delete'),
                                 message: `${t('common.delete')}?`,
                                 confirmText: t('common.delete'),
                                 cancelText: t('common.cancel'),
                                 danger: true
                               });
                               if (ok) {
                                 deleteBoardLabel(activeSection);
                                 setShowLabelPanel(false);
                                 setActiveSection(null);
                                 setNewLabelText('');
                               }
                             }}><FiTrash2 size={13} /></button>
                           )}
                         </div>
                      </div>
                    </div>
                  ) : (
                    <button className="cm-sb-btn cm-add-tag-btn" onClick={() => {
                      setShowLabelPanel(true);
                      setNewLabelText('');
                      setNewLabelColor(labelColors[0]);
                      setActiveSection(null);
                    }}>
                      <FiPlus size={13} />{t('card.addLabel')}
                    </button>
                  )}
                </div>

                {/* Исполнители */}
                <div className="cm-sb-section">
                  <div className="cm-sb-title">{t('card.assignees')}</div>
                  <div className="cm-assignee-list">
                    {members?.map(member => {
                      const u = member.user;
                      const isAssigned = assignees.some(a => a._id === u?._id);
                      return (
                        <button key={u?._id} className={`cm-assignee-option ${isAssigned ? 'active' : ''}`}
                          onClick={() => toggleAssignee(member)}>
                          {renderAvatar(u, 22)}
                          <span>{u?.displayName || u?.username}</span>
                          {isAssigned && <FiCheck size={13} className="cm-assignee-check" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Чеклист */}
                <button className="cm-sb-btn" onClick={() => setShowAddCheck(!showAddCheck)}>
                  <FiCheckSquare size={13} />{t('card.checklist')}
                </button>

                {/* Удалить */}
                <div className="cm-sb-danger">
                  <button className="cm-sb-btn danger" onClick={deleteCard}>
                    <FiTrash2 size={13} />{t('card.deleteCard')}
                  </button>
                </div>
              </>
            )}

            {isViewer && (
              <div className="cm-sb-viewer">
                <p><strong>{t('card.priority')}:</strong> {t(`card.priorities.${priority}`)}</p>
                {dueDate && <p><strong>{t('card.dueDate')}:</strong> {new Date(dueDate).toLocaleDateString()}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox preview for image attachments */}
      {previewImg && (
        <div className="cm-lightbox" onClick={() => setPreviewImg(null)}>
          <button type="button" className="cm-lightbox-close" onClick={() => setPreviewImg(null)}>
            <FiX size={24} />
          </button>
          <img src={previewImg} alt="" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

export default CardModal;