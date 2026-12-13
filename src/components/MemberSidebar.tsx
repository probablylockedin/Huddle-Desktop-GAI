import React from 'react';
import { Server, User } from '../types/huddle';
import { Avatar } from './Avatar';

interface MemberSidebarProps {
  server: Server;
  users: Record<string, User>;
  onSelectUser: (user: User) => void;
  onMemberContextMenu?: (e: React.MouseEvent, user: User) => void;
}

export const MemberSidebar: React.FC<MemberSidebarProps> = ({
  server,
  users,
  onSelectUser,
  onMemberContextMenu,
}) => {
  const members = server.memberIds.map((id) => users[id]).filter(Boolean);
  const onlineMembers = members.filter((m) => m.status !== 'offline');
  const offlineMembers = members.filter((m) => m.status === 'offline');

  const sortedRoles = [...server.roles].sort((a, b) => a.order - b.order);

  return (
    <aside
      aria-label="Members"
      className="w-[240px] shrink-0 h-full overflow-y-auto hd-scroll px-3 py-4 space-y-5 hidden lg:block select-none"
      style={{
        backgroundColor: 'var(--hd-sidebar)',
        borderLeft: '1px solid var(--hd-border)',
      }}
    >
      {sortedRoles.map((role) => {
        const group = onlineMembers.filter((m) => m.roleId === role.id);
        if (group.length === 0) return null;
        return (
          <div key={role.id} className="space-y-1">
            <div
              className="px-2 text-[11px] font-semibold tracking-wide tabular-nums"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              {role.name} — {group.length}
            </div>
            {group.map((member) => (
              <button
                key={member.id}
                onClick={() => onSelectUser(member)}
                onContextMenu={(e) => onMemberContextMenu?.(e, member)}
                className="w-full px-2 py-1.5 rounded-md flex items-center gap-2.5 text-left hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
              >
                <Avatar user={member} size="sm" showStatus />
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[13.5px] font-medium truncate"
                    style={{ color: role.color }}
                  >
                    {member.displayName}
                  </div>
                  {member.customStatus && (
                    <div
                      className="text-[11px] truncate"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      {member.customStatus}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        );
      })}

      {/* Any online members without a matched role */}
      {(() => {
        const roleIds = new Set(server.roles.map((r) => r.id));
        const unassigned = onlineMembers.filter((m) => !m.roleId || !roleIds.has(m.roleId));
        if (unassigned.length === 0) return null;
        return (
          <div className="space-y-1">
            <div
              className="px-2 text-[11px] font-semibold tracking-wide tabular-nums"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              Online — {unassigned.length}
            </div>
            {unassigned.map((member) => (
              <button
                key={member.id}
                onClick={() => onSelectUser(member)}
                onContextMenu={(e) => onMemberContextMenu?.(e, member)}
                className="w-full px-2 py-1.5 rounded-md flex items-center gap-2.5 text-left hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
              >
                <Avatar user={member} size="sm" showStatus />
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[13.5px] font-medium truncate"
                    style={{ color: 'var(--hd-text-primary)' }}
                  >
                    {member.displayName}
                  </div>
                </div>
              </button>
            ))}
          </div>
        );
      })()}

      {/* Offline group */}
      {offlineMembers.length > 0 && (
        <div className="space-y-1">
          <div
            className="px-2 text-[11px] font-semibold tracking-wide tabular-nums"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            Offline — {offlineMembers.length}
          </div>
          {offlineMembers.map((member) => (
            <button
              key={member.id}
              onClick={() => onSelectUser(member)}
              className="w-full px-2 py-1.5 rounded-md flex items-center gap-2.5 text-left opacity-55 hover:opacity-100 hover:bg-[var(--hd-surface-hover)] transition-all cursor-pointer"
            >
              <Avatar user={member} size="sm" showStatus />
              <span
                className="text-[13.5px] font-medium truncate"
                style={{ color: 'var(--hd-text-secondary)' }}
              >
                {member.displayName}
              </span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
};
