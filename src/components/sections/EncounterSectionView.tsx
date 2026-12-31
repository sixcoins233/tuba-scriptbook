import { Brain, Crosshair, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type { EncounterDcItem, EncounterSection } from '../../types';
import { makeId } from '../../lib/utils';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

interface Props {
  section: EncounterSection;
  isEditing: boolean;
  onChange: (next: EncounterSection) => void;
}

export function EncounterSectionView({ section, isEditing, onChange }: Props) {
  const updateDc = (id: string, patch: Partial<EncounterDcItem>) => {
    onChange({
      ...section,
      dcs: section.dcs.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    });
  };

  if (!isEditing) {
    const empty = !section.roster.trim() && !section.tactics.trim() && section.dcs.length === 0;
    if (empty) {
      return <p className="text-sm text-stone-500 italic">暂无遭遇速查，点击右上角「微调」或进入编辑模式填写。</p>;
    }

    return (
      <div className="space-y-3">
        {section.roster.trim() && (
          <div className="rounded-lg border border-rose-500/25 bg-rose-950/15 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300 mb-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              敌方配置 / 伏兵提醒
            </div>
            <RichText text={section.roster} className="text-stone-100" />
          </div>
        )}

        {section.tactics.trim() && (
          <div className="rounded-lg border border-amber-500/25 bg-[#16141e] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 mb-1">
              <Brain className="w-3.5 h-3.5" />
              战术意图 · 撤退 / 投降条件
            </div>
            <RichText text={section.tactics} className="text-stone-100" />
          </div>
        )}

        {section.dcs.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-300">
              <Crosshair className="w-3.5 h-3.5 text-rose-300" />
              场景机关与常用 DC 便签
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {section.dcs.map((dc) => (
                <div
                  key={dc.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#0d1018] border border-stone-800 px-3 py-2 text-sm"
                >
                  <span className="text-stone-200">{dc.label || '未命名检定'}</span>
                  <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/15 text-rose-200 border border-rose-500/35">
                    {dc.value || 'DC ?'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-rose-300 mb-1">
          敌方配置 / 伏兵提醒
        </label>
        <AutoTextarea
          minRows={2}
          value={section.roster}
          onChange={(e) => onChange({ ...section, roster: e.target.value })}
          placeholder="例如：屋顶 2 斥候（开局隐藏）、门口 3 混混、第 2 轮增援 1 头目……"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-amber-300 mb-1">
          战术意图 · 撤退 / 投降 / 阶段切换条件
        </label>
        <AutoTextarea
          minRows={2}
          value={section.tactics}
          onChange={(e) => onChange({ ...section, tactics: e.target.value })}
          placeholder="例如：优先集火后排施法者；半血或头目倒地后立刻丢烟雾弹撤退……"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-medium text-stone-300">场景机关与常用 DC 便签</label>
        {section.dcs.map((dc) => (
          <div key={dc.id} className="flex items-center gap-2">
            <input
              type="text"
              value={dc.label}
              onChange={(e) => updateDc(dc.id, { label: e.target.value })}
              placeholder="对象 / 动作（如：撬开侧门锁）"
              className="flex-1 rounded-md bg-[#0a0d14] border border-stone-700 px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none focus:border-rose-500/60"
            />
            <input
              type="text"
              value={dc.value}
              onChange={(e) => updateDc(dc.id, { value: e.target.value })}
              placeholder="如：巧手 DC 14"
              className="w-36 rounded-md bg-[#0a0d14] border border-rose-500/35 px-2.5 py-1.5 text-xs text-rose-200 focus:outline-none focus:border-rose-500/70"
            />
            <button
              type="button"
              onClick={() =>
                onChange({ ...section, dcs: section.dcs.filter((x) => x.id !== dc.id) })
              }
              className="p-1.5 rounded text-stone-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...section,
              dcs: [...section.dcs, { id: makeId('dc'), label: '', value: 'DC 12' }],
            })
          }
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs text-rose-300 border border-dashed border-rose-500/40 hover:bg-rose-500/10 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          添加 DC 便签
        </button>
      </div>
    </div>
  );
}
