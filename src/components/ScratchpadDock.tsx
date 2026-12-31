import { useState } from 'react';
import { ChevronDown, ChevronUp, Copy, NotebookPen, Send, Trash2 } from 'lucide-react';
import { copyToClipboard, formatClockTime } from '../lib/utils';
import { useAppStore } from '../store/useAppStore';

interface ScratchpadDockProps {
  /** When true, renders inline as a card (used in landscape dual-column mode) */
  inline?: boolean;
}

export function ScratchpadDock({ inline = false }: ScratchpadDockProps) {
  const scratchpad = useAppStore((s) => s.runtime.scratchpad);
  const addNote = useAppStore((s) => s.addScratchpadNote);
  const deleteNote = useAppStore((s) => s.deleteScratchpadNote);
  const clearAll = useAppStore((s) => s.clearScratchpad);
  const open = useAppStore((s) => s.scratchpadOpen);
  const setOpen = useAppStore((s) => s.setScratchpadOpen);
  const showToast = useAppStore((s) => s.showToast);

  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    if (!draft.trim()) return;
    addNote(draft);
    setDraft('');
  };

  const handleCopyAll = async () => {
    if (scratchpad.length === 0) return;
    const text = [...scratchpad]
      .reverse()
      .map(
        (n) =>
          `- [${formatClockTime(n.createdAt)}${n.sceneName ? ` · ${n.sceneName}` : ''}] ${n.text}`,
      )
      .join('\n');
    const ok = await copyToClipboard(text);
    showToast(ok ? '已复制全部临场速记（可直接贴入复盘/提要）' : '复制失败', ok ? 'success' : 'warn');
  };

  const bodyContent = (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="随手记一条临场伏笔、NPC 临时名字、玩家承诺……（回车记录）"
          className="flex-1 rounded-lg bg-[#090c13] border border-stone-700/90 px-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim()}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-medium disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          记一条
        </button>
      </div>

      {scratchpad.length === 0 ? (
        <p className="text-xs text-stone-500 italic py-1">暂无临场速记。</p>
      ) : (
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          {scratchpad.map((note) => (
            <div
              key={note.id}
              className="group flex items-start justify-between gap-2 rounded-lg bg-[#0c1018] border border-stone-800/90 px-2.5 py-1.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <span className="text-[10px] text-amber-300/80 mr-1.5">
                  {formatClockTime(note.createdAt)}
                </span>
                {note.sceneName && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400 mr-1.5">
                    {note.sceneName}
                  </span>
                )}
                <span className="text-stone-200 break-words">{note.text}</span>
              </div>
              <button
                type="button"
                onClick={() => deleteNote(note.id)}
                className="p-0.5 text-stone-600 hover:text-rose-400 opacity-70 group-hover:opacity-100 cursor-pointer"
                title="删除"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (inline) {
    return (
      <section className="rounded-xl border border-amber-500/30 bg-[#131722]/90 shadow-lg">
        <header className="flex items-center justify-between px-3.5 py-2.5 border-b border-stone-800/80">
          <div className="flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-amber-300" />
            <h2 className="font-semibold text-sm text-amber-200">临场速记</h2>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-800 text-stone-300">
              {scratchpad.length}
            </span>
          </div>
          {scratchpad.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyAll()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                复制全部
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('确定清空所有临场速记吗？')) clearAll();
                }}
                className="text-[11px] text-stone-500 hover:text-rose-400 px-1.5 py-0.5 rounded cursor-pointer"
              >
                清空
              </button>
            </div>
          )}
        </header>
        <div className="p-3.5">{bodyContent}</div>
      </section>
    );
  }

  // Portrait / Single-column collapsible bottom dock
  return (
    <div className="shrink-0 bg-[#10141f] border-t border-stone-800 z-20">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 text-xs font-medium text-amber-200 hover:text-amber-100 cursor-pointer min-w-0"
          >
            <NotebookPen className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span className="shrink-0">临场速记 ({scratchpad.length})</span>
            {!open && scratchpad[0] && (
              <span className="truncate text-stone-400 font-normal">
                — {scratchpad[0].text}
              </span>
            )}
            {open ? (
              <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            )}
          </button>

          {scratchpad.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyAll()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>复制速记</span>
              </button>
              {open && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('确定清空所有临场速记吗？')) clearAll();
                  }}
                  className="text-[11px] text-stone-500 hover:text-rose-400 px-1.5 py-0.5 cursor-pointer"
                >
                  清空
                </button>
              )}
            </div>
          )}
        </div>

        {open && <div className="px-3 pb-3">{bodyContent}</div>}
      </div>
    </div>
  );
}
