import React, { useEffect, useRef, useState } from 'react';

export interface MenuItemDef {
  label?: string;
  shortcut?: string;
  separator?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export interface MenuDef {
  label: string;
  items: MenuItemDef[];
}

interface Win98WindowProps {
  id: string;
  title: string;
  icon?: React.ReactNode;
  x: number;
  y: number;
  width: number;
  height?: number | 'auto';
  minWidth?: number;
  minHeight?: number;
  zIndex: number;
  active: boolean;
  flashing?: boolean;
  minimized?: boolean;
  canMinimize?: boolean;
  canClose?: boolean;
  menus?: MenuDef[];
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize?: () => void;
  onClose?: () => void;
  children: React.ReactNode;
}

export function Win98Window({
  title,
  icon,
  x,
  y,
  width,
  height = 'auto',
  minWidth = 200,
  minHeight = 100,
  zIndex,
  active,
  flashing,
  minimized,
  canMinimize = true,
  canClose = true,
  menus,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  children,
}: Win98WindowProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const menuBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const handleTitleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    onFocus();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: x,
      origY: y,
    };

    const handleMouseMove = (moveEvt: MouseEvent) => {
      if (!dragRef.current) return;
      const dx = moveEvt.clientX - dragRef.current.startX;
      const dy = moveEvt.clientY - dragRef.current.startY;
      const maxX = Math.max(0, window.innerWidth - 80);
      const maxY = Math.max(0, window.innerHeight - 60);
      const nextX = Math.max(-width + 100, Math.min(maxX, dragRef.current.origX + dx));
      const nextY = Math.max(0, Math.min(maxY, dragRef.current.origY + dy));
      onMove(nextX, nextY);
    };

    const handleMouseUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  if (minimized) return null;

  return (
    <div
      className={`win98-window ${active ? 'active' : 'inactive'}`}
      style={{
        left: x,
        top: y,
        width,
        height: height === 'auto' ? 'auto' : height,
        minWidth,
        minHeight,
        zIndex,
      }}
      onMouseDown={onFocus}
    >
      <div
        className={`win98-titlebar ${flashing ? 'flashing' : ''}`}
        onMouseDown={handleTitleMouseDown}
      >
        <div className="win98-titlebar-left">
          {icon}
          <span className="win98-title-text">{title}</span>
        </div>
        <div className="win98-title-controls">
          {canMinimize && onMinimize && (
            <button
              type="button"
              className="win98-ctrl-btn"
              title="Minimize"
              onClick={(e) => {
                e.stopPropagation();
                onMinimize();
              }}
            >
              _
            </button>
          )}
          {canClose && onClose && (
            <button
              type="button"
              className="win98-ctrl-btn"
              title="Close"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {menus && menus.length > 0 && (
        <div className="win98-menubar" ref={menuBarRef}>
          {menus.map((menu) => (
            <div key={menu.label} style={{ position: 'relative' }}>
              <button
                type="button"
                className={`win98-menu-trigger ${openMenu === menu.label ? 'open' : ''}`}
                onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
                onMouseEnter={() => {
                  if (openMenu) setOpenMenu(menu.label);
                }}
              >
                {menu.label}
              </button>
              {openMenu === menu.label && (
                <div className="win98-menu-dropdown">
                  {menu.items.map((item, idx) =>
                    item.separator ? (
                      <div key={idx} className="win98-menu-sep" />
                    ) : (
                      <button
                        key={idx}
                        type="button"
                        className="win98-menu-item"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenu(null);
                          item.onClick?.();
                        }}
                      >
                        <span>{item.label}</span>
                        {item.shortcut && <span style={{ opacity: 0.7 }}>{item.shortcut}</span>}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: '3px' }}>
        {children}
      </div>
    </div>
  );
}
