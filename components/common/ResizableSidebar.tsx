/**
 * Author: Antigravity Team
 * Date: 2026-12-03
 * Task: Customizable & Persistent Sidebar Width Hook and Resize Handle
 */

'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'cb_sidebar_width';
const WIDTH_EVENT = 'cb-sidebar-width-change';
const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 200;
const MAX_WIDTH = 420;
const COLLAPSED_WIDTH = 72;

function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));
}

export function useResizableSidebar(sidebarOpen: boolean) {
  const [width, setWidth] = useState<number>(DEFAULT_WIDTH);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(DEFAULT_WIDTH);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed > 0) {
          setWidth(clampWidth(parsed));
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const onWidthSync = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === 'number') {
        setWidth(clampWidth(custom.detail));
      }
    };
    window.addEventListener(WIDTH_EVENT, onWidthSync);
    return () => window.removeEventListener(WIDTH_EVENT, onWidthSync);
  }, []);

  const persistWidth = useCallback((next: number) => {
    const clamped = clampWidth(next);
    setWidth(clamped);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(WIDTH_EVENT, { detail: clamped }));
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!sidebarOpen) return;
      e.preventDefault();
      startXRef.current = e.clientX;
      startWidthRef.current = width;
      setIsDragging(true);
    },
    [sidebarOpen, width]
  );

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - startXRef.current;
      setWidth(clampWidth(startWidthRef.current + delta));
    };

    const onMouseUp = (e: MouseEvent) => {
      const delta = e.clientX - startXRef.current;
      persistWidth(startWidthRef.current + delta);
      setIsDragging(false);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging, persistWidth]);

  const resetWidth = useCallback(() => {
    if (!sidebarOpen) return;
    persistWidth(DEFAULT_WIDTH);
  }, [sidebarOpen, persistWidth]);

  const sidebarStyle: React.CSSProperties = {
    width: sidebarOpen ? `${width}px` : `${COLLAPSED_WIDTH}px`,
  };

  return {
    width,
    isDragging,
    sidebarStyle,
    handleMouseDown,
    resetWidth,
  };
}

interface SidebarResizeHandleProps {
  sidebarOpen: boolean;
  isDragging: boolean;
  onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
}

export function SidebarResizeHandle({
  sidebarOpen,
  isDragging,
  onMouseDown,
  onDoubleClick,
}: SidebarResizeHandleProps) {
  if (!sidebarOpen) return null;

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      title="Drag to resize sidebar (double-click to reset)"
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      className={`absolute top-0 right-0 h-full w-1.5 cursor-col-resize z-30 group transition-colors ${
        isDragging ? 'bg-brand/60' : 'hover:bg-brand/40'
      }`}
    >
      <div
        className={`absolute top-1/2 -translate-y-1/2 right-0 w-0.5 h-8 rounded-full transition-opacity ${
          isDragging ? 'bg-brand opacity-100' : 'bg-brand/70 opacity-0 group-hover:opacity-100'
        }`}
      />
    </div>
  );
}
