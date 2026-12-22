import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTranslation } from '../../i18n';
import { useToast } from '../../context/ToastContext';
import { useHotkeys } from '../Hotkeys/HotkeyProvider';
import { renderAvatar } from '../../utils/avatar';
import api from '../../utils/api';
import ColumnComponent from './Column';
import CardModal from './CardModal';
import InviteModal from './InviteModal';
import MembersBar from './MembersBar';
import BoardSettingsModal from './BoardSettingsModal';
import ActivityDrawer from './ActivityDrawer';
import BoardStatsModal from './BoardStatsModal';
import CalendarView from './CalendarView';
import GraphView from './GraphView';
import {
  FiPlus, FiUserPlus, FiUsers, FiSettings, FiEyeOff, FiColumns,
  FiCalendar, FiShare2, FiSearch, FiFilter, FiX, FiActivity, FiBarChart2
} from 'react-icons/fi';
import './Board.css';
import './BoardExtras.css';

function Board() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { registerHotkey } = useHotkeys();

  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [filterLabel, setFilterLabel] = useState('all');
  const [filterOnlyMine, setFilterOnlyMine] = useState(false);
  const [filterOnlyOverdue, setFilterOnlyOverdue] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [addingColumn, setAddingColumn] = useState(false);
  const [quickAddColumnIndex, setQuickAddColumnIndex] = useState(null);
  const [viewMode, setViewMode] = useState('kanban');
  const [activeColumnIdx, setActiveColumnIdx] = useState(0);
  const columnsContainerRef = useRef(null);

  const [showDescPreview] = useState(() => {
    return localStorage.getItem('showDescPreview') !== 'false';
  });

  // ===== Роли =====
  const getUserRole = useCallback(() => {
    const member = board?.members?.find(m => m.user?._id === user._id);
    return member?.role || 'viewer';
  }, [board, user._id]);

  const isViewer = useCallback(() => getUserRole() === 'viewer', [getUserRole]);
  const canEdit = useCallback(() => ['member', 'admin', 'owner'].includes(getUserRole()), [getUserRole]);
  const isAdminOrOwner = useCallback(() => ['admin', 'owner'].includes(getUserRole()), [getUserRole]);

  // ===== Загрузка доски =====
  const fetchBoard = useCallback(async () => {
    try {
      const res = await api.get(`/boards/${id}`);
      setBoard(res.data);

      if (selectedCard) {
        for (const col of res.data.columns) {
          const updated = col.cards.find(c => c._id === selectedCard._id);
          if (updated) { setSelectedCard(updated); break; }
        }
      }
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) {
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchBoard(); }, [fetchBoard]);

  // ===== Deep-link ?card=<id> =====
  useEffect(() => {
    const cardParam = searchParams.get('card');
    if (!cardParam || !board?.columns) return;
    for (const col of board.columns) {
      const found = (col.cards || []).find(c => c._id === cardParam);
      if (found) {
        setSelectedCard(found);
        break;
      }
    }
  }, [searchParams, board]);

  const openCard = useCallback((card) => {
    setSelectedCard(card);
    if (card?._id) {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.set('card', card._id);
        return next;
      }, { replace: true });
    }
  }, [setSearchParams]);

  const closeCard = useCallback(() => {
    setSelectedCard(null);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('card');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const openCardById = useCallback((cardId) => {
    if (!board?.columns) return;
    for (const col of board.columns) {
      const found = (col.cards || []).find(c => c._id === cardId);
      if (found) {
        openCard(found);
        setShowActivity(false);
        return;
      }
    }
  }, [board, openCard]);

  // ===== Поиск и фильтры =====
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    filterPriority !== 'all' ||
    filterAssignee !== 'all' ||
    filterLabel !== 'all' ||
    filterOnlyMine ||
    filterOnlyOverdue
  );

  const resetFilters = () => {
    setSearchQuery('');
    setFilterPriority('all');
    setFilterAssignee('all');
    setFilterLabel('all');
    setFilterOnlyMine(false);
    setFilterOnlyOverdue(false);
  };

  const filteredColumns = useMemo(() => {
    if (!board?.columns) return [];
    if (!hasActiveFilters) return board.columns;
    const q = searchQuery.trim().toLowerCase();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    return board.columns.map(col => ({
      ...col,
      cards: (col.cards || []).filter(card => {
        if (q) {
          const hay = `${card.title || ''} ${card.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (filterPriority !== 'all' && (card.priority || 'none') !== filterPriority) return false;
        if (filterLabel !== 'all' && !(card.labels || []).includes(filterLabel)) return false;
        if (filterAssignee !== 'all' && !(card.assignees || []).some(a => (a._id || a) === filterAssignee)) return false;
        if (filterOnlyMine && !(card.assignees || []).some(a => (a._id || a) === user?._id)) return false;
        if (filterOnlyOverdue) {
          if (!card.dueDate || new Date(card.dueDate) >= todayStart) return false;
        }
        return true;
      })
    }));
  }, [board, hasActiveFilters, searchQuery, filterPriority, filterAssignee, filterLabel, filterOnlyMine, filterOnlyOverdue, user]);

  // ===== Горячие клавиши =====
  useEffect(() => {
    const unsubs = [];

    // H — на главную
    unsubs.push(registerHotkey('h', () => {
      if (!selectedCard && !showInvite && !showSettings) {
        navigate('/dashboard');
      }
    }));

    // P — профиль
    unsubs.push(registerHotkey('p', () => {
      if (!selectedCard && !showInvite && !showSettings) {
        navigate('/profile');
      }
    }));

    // N — новая карточка (в первом столбце)
    unsubs.push(registerHotkey('n', () => {
      if (!selectedCard && !showInvite && !showSettings && board?.columns?.length > 0) {
        setQuickAddColumnIndex(0);
      }
    }));

    // Shift+N — новый столбец
    unsubs.push(registerHotkey('Shift+N', () => {
      if (!selectedCard && !showInvite && !showSettings) {
        setAddingColumn(true);
        // Фокус на input через небольшую задержку
        setTimeout(() => {
          const input = document.querySelector('.add-column-form input');
          if (input) input.focus();
        }, 100);
      }
    }));

    // M — участники
    unsubs.push(registerHotkey('m', () => {
      if (!selectedCard && !showInvite && !showSettings) {
        setShowMembers(prev => !prev);
      }
    }));

    // I — пригласить
    unsubs.push(registerHotkey('i', () => {
      if (!selectedCard && !showSettings) {
        setShowInvite(prev => !prev);
      }
    }));

    // G — настройки доски (для admin/owner)
    unsubs.push(registerHotkey('g', () => {
      if (!selectedCard && !showInvite && board) {
        const role = board.members?.find(m => m.user?._id === user._id)?.role;
        if (role === 'admin' || role === 'owner') {
          setShowSettings(prev => !prev);
        }
      }
    }));

    // Escape — закрыть всё
    unsubs.push(registerHotkey('Escape', () => {
      if (selectedCard) { closeCard(); return; }
      if (showInvite) { setShowInvite(false); return; }
      if (showSettings) { setShowSettings(false); return; }
      if (showStats) { setShowStats(false); return; }
      if (showActivity) { setShowActivity(false); return; }
      if (showMembers) { setShowMembers(false); return; }
      if (addingColumn) { setAddingColumn(false); return; }
      if (quickAddColumnIndex !== null) { setQuickAddColumnIndex(null); return; }
    }));

    // 1, 2, 3 — переключение видов
    unsubs.push(registerHotkey('1', () => {
      if (!selectedCard && !showInvite && !showSettings) setViewMode('kanban');
    }));
    unsubs.push(registerHotkey('2', () => {
      if (!selectedCard && !showInvite && !showSettings) setViewMode('calendar');
    }));
    unsubs.push(registerHotkey('3', () => {
      if (!selectedCard && !showInvite && !showSettings) setViewMode('graph');
    }));

    return () => {
      unsubs.forEach(fn => fn && fn());
    };
  }, [
    registerHotkey, navigate, board, user._id,
    selectedCard, showInvite, showSettings, showMembers,
    addingColumn, quickAddColumnIndex
  ]);

  // ===== Socket =====
  useEffect(() => {
    if (!socket || !id || !connected) return;
    socket.emit('board:join', id);

    const handleRefresh = () => fetchBoard();
    const handleMemberRemoved = ({ userId }) => {
      if (userId === user._id) navigate('/dashboard');
      else fetchBoard();
    };
    const handleBoardDeleted = ({ boardId }) => {
      if (boardId === id) navigate('/dashboard');
    };

    socket.on('board:refresh', handleRefresh);
    socket.on('member:joined', handleRefresh);
    socket.on('member:removed', handleMemberRemoved);
    socket.on('board:deleted', handleBoardDeleted);

    return () => {
      socket.emit('board:leave', id);
      socket.off('board:refresh', handleRefresh);
      socket.off('member:joined', handleRefresh);
      socket.off('member:removed', handleMemberRemoved);
      socket.off('board:deleted', handleBoardDeleted);
    };
  }, [socket, id, connected, user._id, navigate, fetchBoard]);

  // ===== Drag & Drop =====
  const handleDragEnd = async (result) => {
    if (isViewer()) return;
    const { source, destination, type } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    if (type === 'column') {
      const newColumns = Array.from(board.columns);
      const [moved] = newColumns.splice(source.index, 1);
      newColumns.splice(destination.index, 0, moved);
      setBoard(prev => ({ ...prev, columns: newColumns }));
      try {
        await api.put(`/columns/reorder/${board._id}`, { columnOrder: newColumns.map(c => c._id) });
      } catch { fetchBoard(); }
      return;
    }

    const sourceColumn = board.columns.find(c => c._id === source.droppableId);
    const destColumn = board.columns.find(c => c._id === destination.droppableId);
    if (!sourceColumn || !destColumn) return;

    const sourceCards = Array.from(sourceColumn.cards);
    const [movedCard] = sourceCards.splice(source.index, 1);

    if (source.droppableId === destination.droppableId) {
      sourceCards.splice(destination.index, 0, movedCard);
      setBoard(prev => ({
        ...prev, columns: prev.columns.map(col =>
          col._id === source.droppableId ? { ...col, cards: sourceCards } : col)
      }));
    } else {
      const destCards = Array.from(destColumn.cards);
      destCards.splice(destination.index, 0, movedCard);
      setBoard(prev => ({
        ...prev, columns: prev.columns.map(col => {
          if (col._id === source.droppableId) return { ...col, cards: sourceCards };
          if (col._id === destination.droppableId) return { ...col, cards: destCards };
          return col;
        })
      }));
    }

    try {
      await api.put(`/cards/${movedCard._id}/move`, {
        sourceColumnId: source.droppableId,
        destColumnId: destination.droppableId,
        newOrder: destination.index
      });
    } catch { fetchBoard(); }
  };

  // ===== Мобильная навигация по колонкам =====
  const scrollToColumn = (idx) => {
    setActiveColumnIdx(idx);
    const container = columnsContainerRef.current;
    if (!container) return;
    const wrappers = container.querySelectorAll('.column-wrapper, .add-column-wrapper');
    const target = wrappers[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleColumnsScroll = () => {
    const container = columnsContainerRef.current;
    if (!container || !board?.columns?.length) return;
    const containerCenter = container.scrollLeft + container.clientWidth / 2;
    const wrappers = container.querySelectorAll('.column-wrapper');
    let closestIdx = 0;
    let closestDist = Infinity;
    wrappers.forEach((el, idx) => {
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(elCenter - containerCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setActiveColumnIdx(closestIdx);
  };

  // ===== Добавить столбец =====
  const addColumn = async () => {
    if (!newColumnTitle.trim() || isViewer()) return;
    try {
      await api.post('/columns', { title: newColumnTitle, boardId: board._id });
      setNewColumnTitle('');
      setAddingColumn(false);
      showToast(t('common.success'), 'success', 1800);
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  // ===== Фон доски =====
  const getBoardBackground = () => {
    const bg = board?.background;
    if (!bg || !bg.value) return {};
    switch (bg.type) {
      case 'color': return { background: bg.value };
      case 'gradient': return { background: bg.value };
      case 'image': return {
        backgroundImage: `url(${bg.value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
      default: return {};
    }
  };

  if (loading) {
    return <div className="loading-screen"><div className="loading-spinner" /><p>{t('board.loadingBoard')}</p></div>;
  }

  if (!board) {
    return <div className="loading-screen"><p>{t('board.boardNotFound')}</p></div>;
  }

  return (
    <div className="board-page">
      {!connected && <div className="reconnecting-bar">{t('common.reconnecting')}</div>}

      {isViewer() && (
        <div className="viewer-banner">
          <FiEyeOff size={14} /><span>{t('board.viewerCantEdit')}</span>
        </div>
      )}

      {/* ===== ШАПКА ===== */}
      <div className="board-header">
        <div className="board-header-left">
          <h2 className="board-title">{board.title}</h2>
          {board.description && <span className="board-desc">{board.description}</span>}
        </div>

        <div className="board-header-right">
          <div className="board-members-preview">
            {board.members?.slice(0, 5).map(member => (
              <div key={member.user?._id} className="header-member-avatar-wrap"
                title={`${member.user?.displayName || member.user?.username} — ${t(`members.roleNames.${member.role}`)}`}>
                {renderAvatar(member.user, 28, 'header-member-avatar')}
              </div>
            ))}
            {board.members?.length > 5 && (
              <div className="header-member-avatar more">+{board.members.length - 5}</div>
            )}
          </div>

          <div className="view-switcher-premium">
            <button className={`view-btn ${viewMode === 'kanban' ? 'active' : ''}`} 
              onClick={() => setViewMode('kanban')} title={t('board.kanban')}>
              <FiColumns />
              <span>{t('board.kanban')}</span>
            </button>
            <button className={`view-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')} title={t('board.calendar')}>
              <FiCalendar />
              <span>{t('board.calendar')}</span>
            </button>
            <button className={`view-btn ${viewMode === 'graph' ? 'active' : ''}`}
              onClick={() => setViewMode('graph')} title={t('board.graph')}>
              <FiShare2 />
              <span>{t('board.graph')}</span>
            </button>
          </div>

          <button className={`board-action-btn has-badge ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(prev => !prev)}
            title={t('filters.title')}>
            <FiFilter />
            {hasActiveFilters && <span className="filter-active-dot" />}
          </button>

          <button className="board-action-btn" onClick={() => setShowStats(true)}
            title={t('stats.title')}>
            <FiBarChart2 />
          </button>

          <button className={`board-action-btn ${showActivity ? 'active' : ''}`}
            onClick={() => { setShowActivity(prev => !prev); setShowMembers(false); }}
            title={t('activity.title')}>
            <FiActivity />
          </button>

          <button className="board-action-btn" onClick={() => { setShowMembers(!showMembers); setShowActivity(false); }}
            title="M">
            <FiUsers /><span>{t('board.members')}</span>
          </button>

          {isAdminOrOwner() && (
            <button className="board-action-btn" onClick={() => setShowSettings(true)}
              title="G">
              <FiSettings /><span>{t('nav.settings')}</span>
            </button>
          )}

          <button className="board-action-btn accent" onClick={() => setShowInvite(true)}
            title="I">
            <FiUserPlus /><span>{t('board.invite')}</span>
          </button>
        </div>
      </div>

      {/* ===== ПАНЕЛЬ ПОИСКА И ФИЛЬТРОВ ===== */}
      {showFilters && (
        <div className="board-filter-bar">
          <div className="filter-search-wrap">
            <FiSearch size={14} className="filter-search-icon" />
            <input
              type="text"
              className="filter-search-input"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('filters.searchPlaceholder')}
            />
            {searchQuery && (
              <button type="button" className="filter-clear-x" onClick={() => setSearchQuery('')}>
                <FiX size={13} />
              </button>
            )}
          </div>

          <select className="filter-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="all">{t('filters.allPriorities')}</option>
            {['critical', 'high', 'medium', 'low', 'none'].map(p => (
              <option key={p} value={p}>{t(`card.priorities.${p}`)}</option>
            ))}
          </select>

          <select className="filter-select" value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}>
            <option value="all">{t('filters.allMembers')}</option>
            {(board.members || []).map(m => (
              <option key={m.user?._id} value={m.user?._id}>
                {m.user?.displayName || m.user?.username}
              </option>
            ))}
          </select>

          {(board.savedLabels || []).length > 0 && (
            <select className="filter-select" value={filterLabel} onChange={e => setFilterLabel(e.target.value)}>
              <option value="all">{t('filters.allLabels')}</option>
              {board.savedLabels.map(l => (
                <option key={l._id} value={l._id}>{l.text}</option>
              ))}
            </select>
          )}

          <button
            type="button"
            className={`filter-chip ${filterOnlyMine ? 'active' : ''}`}
            onClick={() => setFilterOnlyMine(prev => !prev)}
          >
            {t('filters.onlyMine')}
          </button>

          <button
            type="button"
            className={`filter-chip overdue ${filterOnlyOverdue ? 'active' : ''}`}
            onClick={() => setFilterOnlyOverdue(prev => !prev)}
          >
            {t('filters.onlyOverdue')}
          </button>

          {hasActiveFilters && (
            <button type="button" className="filter-reset-btn" onClick={resetFilters}>
              <FiX size={12} /> {t('filters.reset')}
            </button>
          )}
        </div>
      )}

      {/* ===== МОБИЛЬНЫЕ ТАБЫ КОЛОНОК ===== */}
      {viewMode === 'kanban' && filteredColumns.length > 0 && (
        <div className="mobile-column-tabs">
          {filteredColumns.map((col, idx) => (
            <button
              key={col._id}
              type="button"
              className={`mobile-col-tab ${activeColumnIdx === idx ? 'active' : ''}`}
              onClick={() => scrollToColumn(idx)}
            >
              <span className="mobile-col-tab-dot" style={{ background: col.color || '#5865f2' }} />
              <span className="mobile-col-tab-title">{col.title}</span>
              <span className="mobile-col-tab-count">{col.cards?.length || 0}</span>
            </button>
          ))}
          {canEdit() && (
            <button
              type="button"
              className="mobile-col-tab mobile-col-tab-add"
              onClick={() => {
                setAddingColumn(true);
                setTimeout(() => scrollToColumn(board.columns.length), 60);
              }}
              aria-label={t('board.addColumn')}
            >
              <FiPlus size={14} />
            </button>
          )}
        </div>
      )}

      {/* ===== КОНТЕНТ ===== */}
      <div className="board-container" style={getBoardBackground()}>
        {viewMode === 'calendar' ? (
          <CalendarView 
            columns={filteredColumns} 
            onCardClick={openCard}
            savedLabels={board.savedLabels}
            boardId={board._id}
            members={board.members}
            userRole={getUserRole()}
            onUpdate={fetchBoard}
          />
        ) : viewMode === 'graph' ? (
          <GraphView 
            board={{ ...board, columns: filteredColumns }} 
            onCardClick={openCard}
            boardId={board._id}
            members={board.members}
            userRole={getUserRole()}
            onUpdate={fetchBoard}
          />
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="board" direction="horizontal" type="column">
              {(provided) => (
                <div
                  className="board-columns"
                  ref={(el) => {
                    provided.innerRef(el);
                    columnsContainerRef.current = el;
                  }}
                  onScroll={handleColumnsScroll}
                  {...provided.droppableProps}
                >
                  {filteredColumns.map((column, index) => (
                    <Draggable key={column._id} draggableId={column._id} index={index}
                      isDragDisabled={isViewer()}>
                      {(provided, snapshot) => (
                        <div ref={provided.innerRef} {...provided.draggableProps}
                          className={`column-wrapper ${snapshot.isDragging ? 'dragging' : ''}`}>
                          <ColumnComponent
                            column={column}
                            boardId={board._id}
                            dragHandleProps={provided.dragHandleProps}
                            onCardClick={openCard}
                            onUpdate={fetchBoard}
                            members={board.members}
                            userRole={getUserRole()}
                            allColumns={board.columns}
                            showDescPreview={showDescPreview}
                            savedLabels={board.savedLabels}
                            forceAddCard={quickAddColumnIndex === index}
                            onCancelQuickAdd={() => setQuickAddColumnIndex(null)}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}

                  {canEdit() && (
                    <div className="add-column-wrapper">
                      {addingColumn ? (
                        <div className="add-column-form">
                          <input type="text" value={newColumnTitle}
                            onChange={(e) => setNewColumnTitle(e.target.value)}
                            placeholder={t('board.columnTitle')} autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') addColumn();
                              if (e.key === 'Escape') setAddingColumn(false);
                            }}
                          />
                          <div className="add-column-actions">
                            <button className="btn-primary btn-sm" onClick={addColumn}>{t('common.add')}</button>
                            <button className="btn-ghost btn-sm" onClick={() => setAddingColumn(false)}>✕</button>
                          </div>
                        </div>
                      ) : (
                        <button className="add-column-btn" onClick={() => setAddingColumn(true)}>
                          <FiPlus /><span>{t('board.addColumn')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}

        {showMembers && (
          <MembersBar board={board} currentUser={user}
            onClose={() => setShowMembers(false)} onUpdate={fetchBoard} />
        )}

        {showActivity && (
          <ActivityDrawer boardId={board._id}
            onClose={() => setShowActivity(false)}
            onOpenCardById={openCardById} />
        )}
      </div>

      {selectedCard && (
        <CardModal
          card={selectedCard}
          boardId={board._id}
          members={board.members}
          allColumns={board.columns}
          userRole={getUserRole()}
          savedLabels={board.savedLabels}
          onClose={closeCard}
          onUpdate={fetchBoard}
        />
      )}
      {showInvite && (
        <InviteModal board={board} onClose={() => setShowInvite(false)} onUpdate={fetchBoard} />
      )}
      {showSettings && (
        <BoardSettingsModal board={board} onClose={() => setShowSettings(false)} onUpdate={fetchBoard} />
      )}
      {showStats && (
        <BoardStatsModal board={board} onClose={() => setShowStats(false)} />
      )}
    </div>
  );
}

export default Board;