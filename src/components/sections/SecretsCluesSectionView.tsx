import { ArrowDown, ArrowUp, Check, Copy, MapPin, Plus, Trash2 } from 'lucide-react';
import type { SecretClueItem, SecretsCluesSection } from '../../types';
import { createSecretClueItem } from '../../lib/templates';
import { copyToClipboard, moveArrayItem } from '../../lib/utils';
import { useAppStore } from '../../store/useAppStore';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

interface Props {
  section: SecretsCluesSection;
  isEditing: boolean;
  onChange: (next: SecretsCluesSection) => void;
}

export function SecretsCluesSectionView({ section, isEditing, onChange }: Props) {
  const checkedItemIds = useAppStore((s) => s.runtime.checkedItemIds);
  const toggleItemChecked = useAppStore((s) => s.toggleItemChecked);
  const showToast = useAppStore((s) => s.showToast);

  const updateItem = (itemId: string, patch: Partial<SecretClueItem>) => {
    onChange({
      ...section,
      items: section.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    });
  };

  if (!isEditing) {
    if (section.items.length === 0) {
      return <p className="text-sm text-stone-500 italic">暂无秘密与线索，点击右上角「微调」或进入编辑模式添加。</p>;
    }

    return (
      <div className="space-y-2">
        {section.items.map((item) => {
          const revealed = Boolean(checkedItemIds[item.id]);
          return (
            <div
              key={item.id}
              className={`group flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-all ${
                revealed
                  ? 'border-stone-800/80 bg-[#0c1016]/70 opacity-55'
                  : 'border-emerald-500/25 bg-[#101820] hover:border-emerald-500/45'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItemChecked(item.id)}
                className={`mt-0.5 w-5 h-5 shrink-0 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                  revealed
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                    : 'bg-[#0b0e14] border-stone-600 hover:border-emerald-400'
                }`}
                title={revealed ? '标记为未揭露' : '标记为已给出'}
              >
                {revealed && <Check className="w-3.5 h-3.5" />}
              </button>

              <div className="flex-1 min-w-0 space-y-1">
                <div className={revealed ? 'line-through decoration-stone-500' : ''}>
                  <RichText text={item.text} placeholder="（空白线索）" className="text-stone-100" />
                </div>
                {item.sourceHint && (
                  <div className="inline-flex items-center gap-1 text-xs text-emerald-300/85 bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>投放建议：{item.sourceHint}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(item.text);
                  showToast(ok ? '已复制线索内容' : '复制失败', ok ? 'success' : 'warn');
                }}
                className="p-1 rounded text-stone-500 hover:text-stone-100 hover:bg-stone-800 cursor-pointer opacity-70 group-hover:opacity-100"
                title="复制线索"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {section.items.map((item, idx) => (
        <div
          key={item.id}
          className="rounded-lg border border-emerald-500/25 bg-[#0d141c] p-2.5 space-y-2"
        >
          <div className="flex items-start gap-2">
            <AutoTextarea
              minRows={2}
              value={item.text}
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              placeholder="一条关键秘密或线索（不限地点，合适时机即可抛给玩家）……"
            />
            <div className="flex flex-col gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  onChange({ ...section, items: moveArrayItem(section.items, idx, idx - 1) })
                }
                className="p-1 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === section.items.length - 1}
                onClick={() =>
                  onChange({ ...section, items: moveArrayItem(section.items, idx, idx + 1) })
                }
                className="p-1 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...section, items: section.items.filter((x) => x.id !== item.id) })
                }
                className="p-1 rounded text-stone-500 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <input
            type="text"
            value={item.sourceHint ?? ''}
            onChange={(e) => updateItem(item.id, { sourceHint: e.target.value })}
            placeholder="📍 投放建议（可选：谁知道、藏在何处、或什么检定可获得）"
            className="w-full rounded bg-[#080c12] border border-stone-800 px-2.5 py-1 text-xs text-emerald-200/90 placeholder:text-stone-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          onChange({ ...section, items: [...section.items, createSecretClueItem()] })
        }
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-emerald-500/40 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        添加一条秘密 / 线索
      </button>
    </div>
  );
}
