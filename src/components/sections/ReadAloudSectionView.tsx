import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Plus, Sparkles, StickyNote, Trash2, X } from 'lucide-react';
import type { ReadAloudItem, ReadAloudSection } from '../../types';
import { ATMOSPHERE_PRESETS, createReadAloudItem } from '../../lib/templates';
import { copyToClipboard, moveArrayItem } from '../../lib/utils';
import { useAppStore } from '../../store/useAppStore';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

interface Props {
  section: ReadAloudSection;
  isEditing: boolean;
  onChange: (next: ReadAloudSection) => void;
}

export function ReadAloudSectionView({ section, isEditing, onChange }: Props) {
  const checkedItemIds = useAppStore((s) => s.runtime.checkedItemIds);
  const toggleItemChecked = useAppStore((s) => s.toggleItemChecked);
  const showToast = useAppStore((s) => s.showToast);
  const [customTagDrafts, setCustomTagDrafts] = useState<Record<string, string>>({});

  const updateItem = (itemId: string, patch: Partial<ReadAloudItem>) => {
    onChange({
      ...section,
      items: section.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    });
  };

  const addTag = (item: ReadAloudItem, tag: string) => {
    const cleaned = tag.trim();
    if (!cleaned || item.atmosphere.includes(cleaned)) return;
    updateItem(item.id, { atmosphere: [...item.atmosphere, cleaned] });
  };

  const removeTag = (item: ReadAloudItem, tag: string) => {
    updateItem(item.id, { atmosphere: item.atmosphere.filter((t) => t !== tag) });
  };

  if (!isEditing) {
    if (section.items.length === 0) {
      return <p className="text-sm text-stone-500 italic">暂无场景描写，点击右上角「微调」或进入编辑模式添加。</p>;
    }
    return (
      <div className="space-y-3">
        {section.items.map((item) => {
          const isRead = Boolean(checkedItemIds[item.id]);
          return (
            <div
              key={item.id}
              className={`rounded-lg border-l-4 transition-all ${
                isRead
                  ? 'border-l-stone-600 bg-[#0d1017]/60 border border-stone-800/70 opacity-60'
                  : 'border-l-amber-400 bg-gradient-to-br from-amber-950/20 via-[#151926] to-[#121622] border border-amber-500/25'
              } p-3.5`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30">
                    <Sparkles className="w-3 h-3" />
                    {item.cue || '场景朗读'}
                  </span>
                  {isRead && <span className="text-[11px] text-stone-400">已朗读</span>}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(item.text);
                      showToast(ok ? '已复制朗读文本' : '复制失败', ok ? 'success' : 'warn');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
                    title="复制朗读文本"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>复制</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleItemChecked(item.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      isRead
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-stone-800/90 text-stone-300 hover:bg-stone-700 border border-stone-700'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isRead ? '已读' : '标记已读'}</span>
                  </button>
                </div>
              </div>

              <RichText
                text={item.text}
                placeholder="（空白朗读段）"
                className="text-stone-100"
              />

              {item.atmosphere.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-stone-800/70">
                  {item.atmosphere.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-0.5 rounded-full bg-stone-800/90 text-stone-300 border border-stone-700/70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {item.dmNote && item.dmNote.trim() && (
                <div className="mt-2.5 flex items-start gap-2 rounded-md bg-[#0b0e16]/80 border border-stone-800 px-2.5 py-2 text-xs text-stone-400 leading-relaxed">
                  <StickyNote className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400/70" />
                  <span>{item.dmNote}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Edit Mode
  return (
    <div className="space-y-3">
      {section.items.map((item, idx) => (
        <div
          key={item.id}
          className="rounded-lg border border-stone-700/80 bg-[#0f131d] p-3 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={item.cue}
              onChange={(e) => updateItem(item.id, { cue: e.target.value })}
              placeholder="触发时机 / 阶段标题（如：初入酒馆、钟声响起）"
              className="flex-1 rounded-md bg-[#0b0e15] border border-stone-700 px-2.5 py-1.5 text-sm font-medium text-amber-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70"
            />
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onChange({ ...section, items: moveArrayItem(section.items, idx, idx - 1) })}
              className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
              title="上移"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === section.items.length - 1}
              onClick={() => onChange({ ...section, items: moveArrayItem(section.items, idx, idx + 1) })}
              className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
              title="下移"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...section, items: section.items.filter((x) => x.id !== item.id) })
              }
              className="p-1.5 rounded text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              title="删除描写段"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <AutoTextarea
              minRows={3}
              value={item.text}
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              placeholder="直接念给玩家听的场景描写…… 支持 **加粗强调**、==高亮==、*斜体*"
            />
          </div>

          {/* Atmosphere Tags */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {item.atmosphere.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-500/30"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(item, tag)}
                    className="hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={customTagDrafts[item.id] ?? ''}
                onChange={(e) =>
                  setCustomTagDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(item, customTagDrafts[item.id] ?? '');
                    setCustomTagDrafts((prev) => ({ ...prev, [item.id]: '' }));
                  }
                }}
                placeholder="+ 氛围/BGM提醒（回车添加）"
                className="w-48 rounded-full bg-[#0b0e15] border border-stone-700/80 px-2.5 py-0.5 text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/60"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {ATMOSPHERE_PRESETS.filter((p) => !item.atmosphere.includes(p)).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addTag(item, preset)}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-stone-800/70 text-stone-400 hover:text-stone-100 hover:bg-stone-700 cursor-pointer"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={item.dmNote ?? ''}
            onChange={(e) => updateItem(item.id, { dmNote: e.target.value })}
            placeholder="仅 DM 内部备注（不念给玩家听，例如：提醒检查被动察觉、藏着什么机关）"
            className="w-full rounded-md bg-[#0b0e15] border border-stone-800 px-2.5 py-1.5 text-xs text-stone-300 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange({ ...section, items: [...section.items, createReadAloudItem()] })}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-amber-500/40 text-xs font-medium text-amber-300 hover:bg-amber-500/10 transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        添加一段场景描写 / 朗读框
      </button>
    </div>
  );
}
