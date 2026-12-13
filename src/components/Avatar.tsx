import React, { useState } from 'react';
import { User, UserStatus } from '../types/huddle';

interface AvatarProps {
  user: User;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  statusBorderColor?: string;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-10 h-10 text-sm',
  xl: 'w-16 h-16 text-xl',
};

const DOT_SIZE_MAP: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-2 h-2 -bottom-0.5 -right-0.5 border-[1.5px]',
  sm: 'w-2.5 h-2.5 -bottom-0.5 -right-0.5 border-2',
  md: 'w-3 h-3 -bottom-0.5 -right-0.5 border-2',
  lg: 'w-3 h-3 -bottom-0.5 -right-0.5 border-2',
  xl: 'w-4 h-4 bottom-0 right-0 border-[3px]',
};

export const STATUS_COLORS: Record<UserStatus, string> = {
  online: '#34D399',
  idle: '#F5A524',
  dnd: '#F87171',
  offline: '#63667E',
};

export const STATUS_LABELS: Record<UserStatus, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  offline: 'Offline',
};

export const Avatar: React.FC<AvatarProps> = ({
  user,
  size = 'md',
  showStatus = false,
  statusBorderColor = 'var(--hd-sidebar)',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}>
      <div
        className={`${SIZE_MAP[size]} rounded-full overflow-hidden flex items-center justify-center font-semibold text-white`}
        style={{ backgroundColor: user.avatarColor }}
      >
        {user.avatarUrl && !imgFailed ? (
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{user.initials}</span>
        )}
      </div>
      {showStatus && (
        <span
          title={STATUS_LABELS[user.status]}
          className={`absolute rounded-full ${DOT_SIZE_MAP[size]}`}
          style={{
            backgroundColor: STATUS_COLORS[user.status],
            borderColor: statusBorderColor,
          }}
        />
      )}
    </div>
  );
};
