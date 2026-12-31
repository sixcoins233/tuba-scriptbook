import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  GitBranch,
  KeyRound,
  MessageSquareQuote,
  Pencil,
  Swords,
  Trash2,
} from 'lucide-react';
import type { SectionType } from '../../types';

const SECTION_STYLE: Record<
  SectionType,
  {
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    accentBorder: string;
    accentBg: string;
  }
> = {
  'read-aloud': {
    icon: BookOpenText,
    accentText: 'text-amber-300',
    accentBorder: 'border-amber-500/35',
    accentBg: 'bg-amber-500/10',
  },
  dialogue: {
    icon: MessageSquareQuote,
    accentText: 'text-sky-300',
    accentBorder: 'border-sky-500/35',
    accentBg: 'bg-sky-500/10',
  },
  'event-logic': {
    icon: GitBranch,
    accentText: 'text-violet-300',
    accentBorder: 'border-violet-500/35',
    accentBg: 'bg-violet-500/10',
  },
  'secrets-clues': {
    icon: KeyRound,
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-500/35',
    accentBg: 'bg-emerald-500/10',
  },
  encounter: {
    icon: Swords,
    accentText: 'text-rose-300',
    accentBorder: 'border-rose-500/35',
    accentBg: 'bg-rose-500/10',
  },
  'free-notes': {
    icon: FileText,
    accentText: 'text-stone-300',
    accentBorder: 'border-stone-600/50',
    accentBg: 'bg-stone-500/10',
  },
};

export function getSectionIcon(type: SectionType) {
  return SECTION_STYLE[type].icon;
}

export function getSectionAccentText(type: SectionType) {
  return SECTION_STYLE[type].accentText;
}

interface SectionShellProps {
  id: string;
  type: SectionType;
  title: string;
  badge?: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  globalEditMode: boolean;
  localEditMode: boolean;
  onToggleLocalEdit: () => void;
  onChangeTitle: (nextTitle: string) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function SectionShell({
  id,
  type,
  title,
  badge,
  collapsed,
  onToggleCollapsed,
  globalEditMode,
  localEditMode,
  onToggleLocalEdit,
  onChangeTitle,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onDelete,
  headerExtra,
  children,
}: SectionShellProps) {
  const style = SECTION_STYLE[type];
  const Icon = style.icon;
  const isEditing = globalEditMode || localEditMode;

  return (
    <section
      id={`section-${id}`}
      className={`rounded-xl border ${style.accentBorder} bg-[#131722]/90 shadow-lg shadow-black/25 scroll-mt-28 transition-colors`}
    >
      <header className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 border-b border-stone-800/80">
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="p-1 -ml-1 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800/80 cursor-pointer"
          title={collapsed ? '展开板块' : '折叠板块'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md ${style.accentBg} ${style.accentText}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>

        {isEditing ? (
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="板块标题"
            className="flex-1 min-w-[140px] rounded-md bg-[#0b0e15] border border-stone-700/80 px-2.5 py-1 text-sm font-semibold text-stone-100 focus:outline-none focus:border-amber-500/70"
          />
        ) : (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex-1 min-w-0 text-left flex items-center gap-2 cursor-pointer group"
          >
            <h2 className={`font-semibold text-[15px] tracking-wide truncate ${style.accentText} group-hover:brightness-110`}>
              {title}
            </h2>
            {badge && (
              <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-stone-800/90 text-stone-300 border border-stone-700/60">
                {badge}
              </span>
            )}
          </button>
        )}

        <div className="flex items-center gap-1 ml-auto">
          {headerExtra}

          {!globalEditMode && (
            <button
              type="button"
              onClick={onToggleLocalEdit}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                localEditMode
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800'
              }`}
              title={localEditMode ? '完成本板块编辑' : '就地编辑本板块'}
            >
              {localEditMode ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{localEditMode ? '完成' : '微调'}</span>
            </button>
          )}

          {isEditing && (
            <>
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                title="上移板块"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                title="下移板块"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`确定删除「${title}」板块吗？`)) {
                    onDelete();
                  }
                }}
                className="p-1.5 rounded text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                title="删除板块"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </header>

      {!collapsed && <div className="p-3.5 space-y-3">{children}</div>}
    </section>
  );
}
