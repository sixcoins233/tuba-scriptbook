import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Dice5,
  ExternalLink,
  GitBranch,
  Plus,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import type { EventBranch, EventLogicItem, EventLogicSection, EventStatus } from '../../types';
import { createEventLogicItem } from '../../lib/templates';
import { makeId, moveArrayItem } from '../../lib/utils';
import { useAppStore } from '../../store/useAppStore';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

const STATUS_META: Record<EventStatus, { label: string; className: string }> = {
  idle: {
    label: '未触发',
    className: 'bg-stone-800 text-stone-300 border-stone-700 hover:bg-stone-700',
  },
  active: {
    label: '进行中',
    className: 'bg-amber-500/20 text-amber-200 border-amber-400/50 hover:bg-amber-500/30',
  },
  done: {
    label: '已触发',
    className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45 hover:bg-emerald-500/30',
  },
  skipped: {
    label: '已跳过',
    className: 'bg-stone-900 text-stone-500 border-stone-700/70 hover:bg-stone-800',
  },
};

interface Props {
  section: EventLogicSection;
  currentScriptId: string;
  isEditing: boolean;
  onChange: (next: EventLogicSection) => void;
}

export function EventLogicSectionView({ section, currentScriptId, isEditing, onChange }: Props) {
  const eventStates = useAppStore((s) => s.runtime.eventStates);
  const cycleEventState = useAppStore((s) => s.cycleEventState);
  const scripts = useAppStore((s) => s.scripts);
  const selectScript = useAppStore((s) => s.selectScript);

  const updateEvent = (evId: string, patch: Partial<EventLogicItem>) => {
    onChange({
      ...section,
      events: section.events.map((ev) => (ev.id === evId ? { ...ev, ...patch } : ev)),
    });
  };

  const updateBranch = (ev: EventLogicItem, branchId: string, patch: Partial<EventBranch>) => {
    updateEvent(ev.id, {
      extraBranches: ev.extraBranches.map((b) => (b.id === branchId ? { ...b, ...patch } : b)),
    });
  };

  if (!isEditing) {
    if (section.events.length === 0) {
      return <p className="text-sm text-stone-500 italic">暂无事件逻辑节点，点击右上角「微调」或进入编辑模式添加。</p>;
    }

    return (
      <div className="space-y-3">
        {section.events.map((ev) => {
          const status: EventStatus = eventStates[ev.id] ?? 'idle';
          const stMeta = STATUS_META[status];
          const linkedScript = ev.linkedScriptId
            ? scripts.find((s) => s.id === ev.linkedScriptId)
            : null;
          const isMuted = status === 'done' || status === 'skipped';

          return (
            <div
              key={ev.id}
              className={`rounded-xl border transition-all p-3.5 space-y-2.5 ${
                status === 'active'
                  ? 'border-amber-400/50 bg-amber-950/15 shadow-md shadow-amber-950/20'
                  : isMuted
                    ? 'border-stone-800 bg-[#0d1018]/70 opacity-60'
                    : 'border-violet-500/30 bg-[#121524]'
              }`}
            >
              {/* Title + Check Badge + Status Cycle Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 font-semibold text-violet-200 text-[1.02em]">
                    <Zap className="w-4 h-4 text-violet-400 shrink-0" />
                    {ev.title || '事件节点'}
                  </span>
                  {ev.check && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/40">
                      <Dice5 className="w-3.5 h-3.5" />
                      {ev.check}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => cycleEventState(ev.id)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${stMeta.className}`}
                  title="点击切换状态（未触发 → 进行中 → 已触发 → 已跳过）"
                >
                  {stMeta.label}
                </button>
              </div>

              {/* Trigger */}
              {ev.trigger && (
                <div className="rounded-lg bg-[#0b0e17] border border-stone-800/90 px-3 py-2 text-sm">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-violet-300 bg-violet-500/15 px-1.5 py-0.5 rounded mr-2">
                    WHEN / 触发
                  </span>
                  <span className="text-stone-200">{ev.trigger}</span>
                </div>
              )}

              {/* Outcomes */}
              <div className="space-y-2">
                {ev.onSuccess && (
                  <div className="flex items-start gap-2 rounded-lg bg-emerald-950/25 border border-emerald-500/25 px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 mt-1 shrink-0 text-emerald-400" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-emerald-300 mb-0.5">
                        成功 / 达成结果
                      </div>
                      <RichText text={ev.onSuccess} className="text-stone-100" />
                    </div>
                  </div>
                )}

                {ev.onFailure && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-950/20 border border-rose-500/25 px-3 py-2">
                    <XCircle className="w-4 h-4 mt-1 shrink-0 text-rose-400" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-rose-300 mb-0.5">
                        失败 / 备选推进
                      </div>
                      <RichText text={ev.onFailure} className="text-stone-200" />
                    </div>
                  </div>
                )}

                {ev.extraBranches.map((br) => (
                  <div
                    key={br.id}
                    className="flex items-start gap-2 rounded-lg bg-sky-950/20 border border-sky-500/25 px-3 py-2"
                  >
                    <GitBranch className="w-4 h-4 mt-1 shrink-0 text-sky-400" />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      {br.condition && (
                        <div className="text-xs font-semibold text-sky-300">IF：{br.condition}</div>
                      )}
                      <RichText text={br.outcome} className="text-stone-100" />
                    </div>
                  </div>
                ))}
              </div>

              {linkedScript && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => selectScript(linkedScript.id, { unfollowIfDifferentScene: true })}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-violet-500/15 text-violet-200 border border-violet-400/35 hover:bg-violet-500/25 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    跳转关联台本：{linkedScript.title}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Edit Mode
  const otherScripts = scripts.filter((s) => s.id !== currentScriptId);

  return (
    <div className="space-y-3">
      {section.events.map((ev, idx) => (
        <div
          key={ev.id}
          className="rounded-xl border border-violet-500/30 bg-[#0f121e] p-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={ev.title}
              onChange={(e) => updateEvent(ev.id, { title: e.target.value })}
              placeholder="事件标题（如：搜查暗影卡座）"
              className="flex-1 min-w-[160px] rounded-md bg-[#0a0d14] border border-stone-700 px-2.5 py-1.5 text-sm font-semibold text-violet-200 focus:outline-none focus:border-violet-500/70"
            />
            <input
              type="text"
              value={ev.check ?? ''}
              onChange={(e) => updateEvent(ev.id, { check: e.target.value })}
              placeholder="检定 / DC（如：调查 DC 12）"
              className="w-44 rounded-md bg-[#0a0d14] border border-amber-500/35 px-2.5 py-1.5 text-xs text-amber-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70"
            />
            <button
              type="button"
              disabled={idx === 0}
              onClick={() =>
                onChange({ ...section, events: moveArrayItem(section.events, idx, idx - 1) })
              }
              className="p-1.5 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === section.events.length - 1}
              onClick={() =>
                onChange({ ...section, events: moveArrayItem(section.events, idx, idx + 1) })
              }
              className="p-1.5 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...section, events: section.events.filter((x) => x.id !== ev.id) })
              }
              className="p-1.5 rounded text-stone-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            type="text"
            value={ev.trigger}
            onChange={(e) => updateEvent(ev.id, { trigger: e.target.value })}
            placeholder="WHEN / 触发条件（玩家做了什么、时间到了第几轮、满足什么被动检定）"
            className="w-full rounded-md bg-[#0a0d14] border border-stone-700/80 px-2.5 py-1.5 text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none focus:border-violet-500/60"
          />

          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="block text-[11px] text-emerald-300 mb-1">✅ 成功 / 触发后结果</label>
              <AutoTextarea
                minRows={2}
                value={ev.onSuccess ?? ''}
                onChange={(e) => updateEvent(ev.id, { onSuccess: e.target.value })}
                placeholder="检定通过或条件达成时发生什么……"
              />
            </div>

            <div>
              <label className="block text-[11px] text-rose-300 mb-1">❌ 失败 / 备选推进（可选）</label>
              <AutoTextarea
                minRows={2}
                value={ev.onFailure ?? ''}
                onChange={(e) => updateEvent(ev.id, { onFailure: e.target.value })}
                placeholder="失败时的后果或替代线索……"
              />
            </div>
          </div>

          {/* Extra IF -> THEN Branches */}
          {ev.extraBranches.length > 0 && (
            <div className="space-y-2 pt-1">
              {ev.extraBranches.map((br) => (
                <div
                  key={br.id}
                  className="rounded-lg bg-[#0b0f1a] border border-sky-500/25 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={br.condition}
                      onChange={(e) => updateBranch(ev, br.id, { condition: e.target.value })}
                      placeholder="🔀 额外分支条件（IF：如果玩家……）"
                      className="flex-1 rounded bg-[#080b11] border border-stone-700 px-2 py-1 text-xs text-sky-200 focus:outline-none focus:border-sky-500/70"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateEvent(ev.id, {
                          extraBranches: ev.extraBranches.filter((x) => x.id !== br.id),
                        })
                      }
                      className="p-1 text-stone-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <AutoTextarea
                    minRows={2}
                    value={br.outcome}
                    onChange={(e) => updateBranch(ev, br.id, { outcome: e.target.value })}
                    placeholder="该分支的结果（THEN）……"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                updateEvent(ev.id, {
                  extraBranches: [
                    ...ev.extraBranches,
                    { id: makeId('br'), condition: '', outcome: '' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs text-sky-300 border border-dashed border-sky-500/40 hover:bg-sky-500/15 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              添加额外分支 (IF → THEN)
            </button>

            <select
              value={ev.linkedScriptId ?? ''}
              onChange={(e) => updateEvent(ev.id, { linkedScriptId: e.target.value || null })}
              className="rounded-md bg-[#0a0d14] border border-stone-700/80 px-2.5 py-1 text-xs text-stone-300 focus:outline-none focus:border-violet-500/60"
            >
              <option value="">不关联跳转台本</option>
              {otherScripts.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  ↗ 关联台本：{sc.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange({ ...section, events: [...section.events, createEventLogicItem()] })}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-violet-500/40 text-xs font-medium text-violet-300 hover:bg-violet-500/10 transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        添加事件逻辑节点
      </button>
    </div>
  );
}
