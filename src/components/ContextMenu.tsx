import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface ContextMenuItem {
  id: string;
  label?: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  separator?: boolean;
  onClick?: () => void;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ menu, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const pad = 8;
    const left = Math.min(menu.x, window.innerWidth - rect.width - pad);
    const top = Math.min(menu.y, window.innerHeight - rect.height - pad);
    setPos({
      left: Math.max(pad, left),
      top: Math.max(pad, top),
    });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClose = () => onClose();

    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleClose);
    window.addEventListener('scroll', handleClose, true);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleClose);
      window.removeEventListener('scroll', handleClose, true);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  return (
    <div
      className="fixed inset-0 z-[100]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="menu"
        className="fixed min-w-[196px] rounded-lg p-1.5 shadow-2xl select-none"
        style={{
          left: pos.left,
          top: pos.top,
          backgroundColor: 'var(--hd-elevated)',
          border: '1px solid var(--hd-border)',
        }}
      >
        {menu.items.map((item) => {
          if (item.separator) {
            return (
              <div
                key={item.id}
                className="my-1 h-[1px]"
                style={{ backgroundColor: 'var(--hd-border)' }}
              />
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                item.onClick?.();
                onClose();
              }}
              className={`w-full px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center justify-between gap-3 transition-colors text-left ${
                item.disabled
                  ? 'opacity-40 cursor-not-allowed'
                  : item.danger
                  ? 'text-[#F87171] hover:bg-[#F87171] hover:text-white cursor-pointer'
                  : 'text-[var(--hd-text-primary)] hover:bg-[#6366F1] hover:text-white cursor-pointer'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.icon && <span className="shrink-0 opacity-85">{item.icon}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export function useContextMenu() {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  const openMenu = useCallback((e: React.MouseEvent, items: ContextMenuItem[]) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, items });
  }, []);

  const closeMenu = useCallback(() => setMenu(null), []);

  return { menu, openMenu, closeMenu };
}

export function copyText(value: string) {
  navigator.clipboard?.writeText(value).catch(() => {});
}
