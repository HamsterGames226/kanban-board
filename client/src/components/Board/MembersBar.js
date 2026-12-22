import React, { useState } from 'react';
import api from '../../utils/api';
import { useSocket } from '../../context/SocketContext';
import { useTranslation } from '../../i18n';
import { useToast } from '../../context/ToastContext';
import { renderAvatar } from '../../utils/avatar';
import UserProfileModal from './UserProfileModal';
import { FiX, FiUserMinus, FiChevronDown } from 'react-icons/fi';

function MembersBar({ board, currentUser, onClose, onUpdate }) {
  const { t } = useTranslation();
  const { showToast, confirmDialog } = useToast();
  const { onlineUsers } = useSocket();
  const [roleMenuFor, setRoleMenuFor] = useState(null);
  const [viewProfileId, setViewProfileId] = useState(null);

  const isUserOnline = (userId) => onlineUsers.some(u => u.userId === userId) || userId === currentUser._id;
  const currentRole = () => board.members.find(m => m.user?._id === currentUser._id)?.role;
  const canManageRoles = () => ['owner', 'admin'].includes(currentRole());
  const isOwner = () => currentRole() === 'owner';

  const removeMember = async (userId) => {
    const member = board.members.find(m => m.user?._id === userId);
    const ok = await confirmDialog({
      title: t('members.removeMember'),
      message: t('members.removeMemberConfirm', { name: member?.user?.username }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      danger: true
    });
    if (!ok) return;
    try {
      await api.delete(`/boards/${board._id}/members/${userId}`);
      showToast(t('common.success'), 'success');
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const changeRole = async (userId, newRole) => {
    try {
      await api.put(`/boards/${board._id}/members/${userId}`, { role: newRole });
      setRoleMenuFor(null);
      showToast(t('common.success'), 'success', 2000);
      onUpdate();
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const leaveBoard = async () => {
    const ok = await confirmDialog({
      title: t('members.leaveBoard'),
      message: t('members.leaveBoardConfirm'),
      confirmText: t('members.leaveBoard'),
      cancelText: t('common.cancel'),
      danger: true
    });
    if (!ok) return;
    try {
      await api.delete(`/boards/${board._id}/members/${currentUser._id}`);
      showToast(t('members.leaveBoard'), 'info');
    } catch (err) {
      showToast(err.response?.data?.message || t('common.error'), 'error');
    }
  };

  const getRoleColor = (role) => ({ owner: '#fee75c', admin: '#5865f2', member: 'var(--text-muted)', viewer: 'var(--text-muted)' })[role];

  const onlineMembers = board.members.filter(m => isUserOnline(m.user?._id));
  const offlineMembers = board.members.filter(m => !isUserOnline(m.user?._id));

  const renderMember = (member, isOnline) => {
    const u = member.user;
    const canKick = canManageRoles() && u?._id !== currentUser._id && member.role !== 'owner'
      && !(currentRole() === 'admin' && member.role === 'admin');

    return (
      <div key={u?._id} className={`member-item ${isOnline ? 'online' : 'offline'}`}>
        {/* Кликабельный аватар */}
        <div className="member-avatar-clickable" onClick={() => setViewProfileId(u?._id)}>
          {renderAvatar(u, 32, 'member-avatar')}
          {isOnline && <div className="member-online-dot" />}
        </div>

        <div className="member-info">
          <div className="member-name member-name-clickable"
            onClick={() => setViewProfileId(u?._id)}>
            {u?.displayName || u?.username}
            {u?._id === currentUser._id && ` ${t('members.you')}`}
          </div>
          <div className="member-role"
            style={{
              color: getRoleColor(member.role),
              cursor: canManageRoles() && u?._id !== currentUser._id && member.role !== 'owner' ? 'pointer' : 'default'
            }}
            onClick={() => {
              if (canManageRoles() && u?._id !== currentUser._id && member.role !== 'owner')
                setRoleMenuFor(roleMenuFor === u?._id ? null : u?._id);
            }}>
            {t(`members.roles.${member.role}`)}
            {canManageRoles() && u?._id !== currentUser._id && member.role !== 'owner' &&
              <FiChevronDown size={10} style={{ marginLeft: 4 }} />}
          </div>
          {roleMenuFor === u?._id && (
            <div className="role-dropdown">
              {isOwner() && <button className="role-option" onClick={() => changeRole(u?._id, 'admin')}>{t('members.roles.admin')}</button>}
              <button className="role-option" onClick={() => changeRole(u?._id, 'member')}>{t('members.roles.member')}</button>
              <button className="role-option" onClick={() => changeRole(u?._id, 'viewer')}>{t('members.roles.viewer')}</button>
            </div>
          )}
        </div>
        {canKick && (
          <button className="member-remove-btn" onClick={() => removeMember(u?._id)} title={t('members.removeMember')}>
            <FiUserMinus />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="members-backdrop" onClick={onClose} />
      <div className="members-bar">
        <div className="members-bar-header">
          <h3>{t('members.title')} — {board.members.length}</h3>
          <button className="members-bar-close" onClick={onClose}><FiX /></button>
        </div>
        <div className="members-list">
          {onlineMembers.length > 0 && (
            <>
              <div className="members-category">{t('members.online')} — {onlineMembers.length}</div>
              {onlineMembers.map(m => renderMember(m, true))}
            </>
          )}
          {offlineMembers.length > 0 && (
            <>
              <div className="members-category">{t('members.offline')} — {offlineMembers.length}</div>
              {offlineMembers.map(m => renderMember(m, false))}
            </>
          )}
        </div>
        {(board.owner?._id || board.owner)?.toString() !== currentUser._id && (
          <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border-subtle)' }}>
            <button className="sidebar-action-btn danger" onClick={leaveBoard}>{t('members.leaveBoard')}</button>
          </div>
        )}
      </div>

      {viewProfileId && (
        <UserProfileModal userId={viewProfileId} onClose={() => setViewProfileId(null)} />
      )}
    </>
  );
}

export default MembersBar;