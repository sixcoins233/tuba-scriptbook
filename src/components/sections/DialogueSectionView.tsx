import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Drama,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { DialogueGroup, DialogueLine, DialogueSection } from '../../types';
import { createDialogueGroup, createDialogueLine, EMOTION_PRESETS } from '../../lib/templates';
import { copyToClipboard, moveArrayItem } from '../../lib/utils';
import { useAppStore } from '../../store/useAppStore';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

const EMOTION_BADGE_CLASS: Record<string, string> = {
  平静: 'bg-stone-700/70 text-stone-200 border-stone-600/60',
  警惕: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
  慌张: 'bg-orange-500/15 text-orange-200 border-orange-500/35',
  热情: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35',
  嘲讽: 'bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-500/35',
  愤怒: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
  悲伤: 'bg-blue-500/15 text-blue-200 border-blue-500/35',
  神秘: 'bg-violet-500/15 text-violet-200 border-violet-500/35',
  虚弱: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
};

interface Props {
  section: DialogueSection;
  isEditing: boolean;
  onChange: (next: DialogueSection) => void;
}

export function DialogueSectionView({ section, isEditing, onChange }: Props) {
  const checkedItemIds = useAppStore((s) => s.runtime.checkedItemIds);
  const toggleItemChecked = useAppStore((s) => s.toggleItemChecked);
  const showToast = useAppStore((s) => s.showToast);
  const vttNpcs = useAppStore((s) => s.vttNpcs);

  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');

  const updateGroup = (groupId: string, updater: (g: DialogueGroup) => DialogueGroup) => {
    onChange({
      ...section,
      groups: section.groups.map((g) => (g.id === groupId ? updater(g) : g)),
    });
  };

  const updateLine = (groupId: string, lineId: string, patch: Partial<DialogueLine>) => {
    updateGroup(groupId, (g) => ({
      ...g,
      lines: g.lines.map((ln) => (ln.id === lineId ? { ...ln, ...patch } : ln)),
    }));
  };

  if (!isEditing) {
    if (section.groups.length === 0) {
      return <p className="text-sm text-stone-500 italic">暂无角色台词，点击右上角「微调」或进入编辑模式添加。</p>;
    }

    const activeFilter =
      selectedGroupId === 'all' || section.groups.some((g) => g.id === selectedGroupId)
        ? selectedGroupId
        : 'all';
    const visibleGroups =
      activeFilter === 'all'
        ? section.groups
        : section.groups.filter((g) => g.id === activeFilter);

    return (
      <div className="space-y-3">
        {/* NPC Quick Filter Strip */}
        {section.groups.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-stone-400 mr-1">
              <Users className="w-3.5 h-3.5" />
              角色筛选:
            </span>
            <button
              type="button"
              onClick={() => setSelectedGroupId('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                  : 'bg-stone-800/80 text-stone-400 hover:text-stone-200 border border-stone-700/70'
              }`}
            >
              全部 ({section.groups.length})
            </button>
            {section.groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroupId(g.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  activeFilter === g.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                    : 'bg-stone-800/80 text-stone-300 hover:text-white border border-stone-700/70'
                }`}
              >
                {g.speaker || '未命名角色'}
                <span className="ml-1 opacity-70">({g.lines.length})</span>
              </button>
            ))}
          </div>
        )}

        {visibleGroups.map((group) => (
          <div
            key={group.id}
            className="rounded-xl border border-sky-500/25 bg-[#111623] overflow-hidden"
          >
            {/* Speaker Header & Voice Cue */}
            <div className="px-3.5 py-2.5 bg-sky-950/25 border-b border-sky-500/15 space-y-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="font-bold text-sky-200 text-[1.05em]">
                  {group.speaker || '未命名角色'}
                </h3>
                {group.role && <span className="text-xs text-stone-400">{group.role}</span>}
              </div>
              {group.voiceCue && (
                <div className="flex items-start gap-1.5 text-xs text-amber-200/90">
                  <Drama className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
                  <span>{group.voiceCue}</span>
                </div>
              )}
            </div>

            {/* Dialogue Lines */}
            <div className="divide-y divide-stone-800/70">
              {group.lines.map((line) => {
                const said = Boolean(checkedItemIds[line.id]);
                const emotionClass =
                  (line.emotion && EMOTION_BADGE_CLASS[line.emotion]) ||
                  'bg-stone-800 text-stone-300 border-stone-700';

                return (
                  <div
                    key={line.id}
                    className={`p-3.5 transition-opacity ${said ? 'opacity-50 bg-[#0c0f17]' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-sky-500/15 text-sky-200 border border-sky-500/30">
                          {line.topic || '台词'}
                        </span>
                        {line.emotion && (
                          <span className={`text-[11px] px-2 py-0.5 rounded-full border ${emotionClass}`}>
                            {line.emotion}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyToClipboard(line.text);
                            showToast(ok ? '已复制台词' : '复制失败', ok ? 'success' : 'warn');
                          }}
                          className="p-1 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
                          title="复制台词"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleItemChecked(line.id)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs cursor-pointer transition-colors ${
                            said
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-stone-800 text-stone-300 hover:bg-stone-700 border border-stone-700'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{said ? '已说' : '标记已说'}</span>
                        </button>
                      </div>
                    </div>

                    <RichText text={line.text} placeholder="（空白台词）" className="text-stone-100" />

                    {line.note && line.note.trim() && (
                      <p className="mt-2 text-xs text-stone-400 bg-[#0b0e16]/80 border border-stone-800/80 rounded px-2.5 py-1.5">
                        💡 {line.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Edit Mode
  const vttNpcListId = `vtt-npcs-${section.id}`;

  return (
    <div className="space-y-4">
      {vttNpcs.length > 0 && (
        <datalist id={vttNpcListId}>
          {vttNpcs.map((npc) => (
            <option key={npc.id} value={npc.name}>
              {npc.title || npc.faction}
            </option>
          ))}
        </datalist>
      )}

      {section.groups.map((group, gIdx) => (
        <div
          key={group.id}
          className="rounded-xl border border-sky-500/30 bg-[#0e131f] p-3 space-y-3"
        >
          {/* Speaker Meta Inputs */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                list={vttNpcs.length > 0 ? vttNpcListId : undefined}
                value={group.speaker}
                onChange={(e) => {
                  const val = e.target.value;
                  const matchedNpc = vttNpcs.find((n) => n.name === val);
                  updateGroup(group.id, (g) => ({
                    ...g,
                    speaker: val,
                    role:
                      !g.role && matchedNpc
                        ? [matchedNpc.title, matchedNpc.faction].filter(Boolean).join(' · ')
                        : g.role,
                  }));
                }}
                placeholder="角色 / NPC 名称"
                className="flex-1 min-w-[140px] rounded-md bg-[#0a0d14] border border-stone-700 px-2.5 py-1.5 text-sm font-bold text-sky-200 focus:outline-none focus:border-sky-500/70"
              />
              <input
                type="text"
                value={group.role ?? ''}
                onChange={(e) => updateGroup(group.id, (g) => ({ ...g, role: e.target.value }))}
                placeholder="身份 / 派系（可选）"
                className="flex-1 min-w-[150px] rounded-md bg-[#0a0d14] border border-stone-700/80 px-2.5 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-sky-500/70"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={gIdx === 0}
                  onClick={() =>
                    onChange({ ...section, groups: moveArrayItem(section.groups, gIdx, gIdx - 1) })
                  }
                  className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                  title="上移角色"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={gIdx === section.groups.length - 1}
                  onClick={() =>
                    onChange({ ...section, groups: moveArrayItem(section.groups, gIdx, gIdx + 1) })
                  }
                  className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                  title="下移角色"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      groups: section.groups.filter((x) => x.id !== group.id),
                    })
                  }
                  className="p-1.5 rounded text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  title="删除角色分组"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <input
              type="text"
              value={group.voiceCue ?? ''}
              onChange={(e) => updateGroup(group.id, (g) => ({ ...g, voiceCue: e.target.value }))}
              placeholder="🎭 演绎提示：声线、口癖、肢体习惯、当下动机（如：沙哑低沉 · 心虚时擦杯子）"
              className="w-full rounded-md bg-[#0a0d14] border border-amber-500/25 px-2.5 py-1.5 text-xs text-amber-200/90 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          {/* Lines Editor */}
          <div className="space-y-2.5 pl-2 border-l-2 border-sky-500/25">
            {group.lines.map((line, lIdx) => (
              <div
                key={line.id}
                className="rounded-lg bg-[#0b0f19] border border-stone-800 p-2.5 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={line.topic}
                    onChange={(e) => updateLine(group.id, line.id, { topic: e.target.value })}
                    placeholder="触发话题 / 语境（如：开场白、被质问时）"
                    className="flex-1 min-w-[140px] rounded bg-[#080b11] border border-stone-700/80 px-2 py-1 text-xs font-medium text-sky-200 focus:outline-none focus:border-sky-500/70"
                  />
                  <select
                    value={line.emotion ?? ''}
                    onChange={(e) => updateLine(group.id, line.id, { emotion: e.target.value })}
                    className="rounded bg-[#080b11] border border-stone-700/80 px-2 py-1 text-xs text-stone-200 focus:outline-none focus:border-sky-500/70"
                  >
                    <option value="">无情绪标签</option>
                    {EMOTION_PRESETS.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={lIdx === 0}
                    onClick={() =>
                      updateGroup(group.id, (g) => ({
                        ...g,
                        lines: moveArrayItem(g.lines, lIdx, lIdx - 1),
                      }))
                    }
                    className="p-1 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={lIdx === group.lines.length - 1}
                    onClick={() =>
                      updateGroup(group.id, (g) => ({
                        ...g,
                        lines: moveArrayItem(g.lines, lIdx, lIdx + 1),
                      }))
                    }
                    className="p-1 rounded text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGroup(group.id, (g) => ({
                        ...g,
                        lines: g.lines.filter((x) => x.id !== line.id),
                      }))
                    }
                    className="p-1 rounded text-stone-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <AutoTextarea
                  minRows={2}
                  value={line.text}
                  onChange={(e) => updateLine(group.id, line.id, { text: e.target.value })}
                  placeholder="角色台词正文…… 支持 **重读强调**、==关键词高亮=="
                />

                <input
                  type="text"
                  value={line.note ?? ''}
                  onChange={(e) => updateLine(group.id, line.id, { note: e.target.value })}
                  placeholder="附加 DM 提示（可选，例如：此时可做洞悉 DC 14）"
                  className="w-full rounded bg-[#080b11] border border-stone-800 px-2 py-1 text-xs text-stone-300 placeholder:text-stone-500 focus:outline-none focus:border-sky-500/60"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                updateGroup(group.id, (g) => ({ ...g, lines: [...g.lines, createDialogueLine()] }))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-sky-300 hover:bg-sky-500/15 border border-dashed border-sky-500/40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              为「{group.speaker || '该角色'}」加一条台词
            </button>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            onChange({ ...section, groups: [...section.groups, createDialogueGroup('新角色')] })
          }
          className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-sky-500/40 text-xs font-medium text-sky-300 hover:bg-sky-500/10 transition-colors cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          添加新角色台词组
        </button>

        {vttNpcs.length > 0 && (
          <select
            defaultValue=""
            onChange={(e) => {
              const npc = vttNpcs.find((n) => n.id === e.target.value);
              if (!npc) return;
              const grp = createDialogueGroup(npc.name);
              grp.role = [npc.title, npc.faction].filter(Boolean).join(' · ');
              onChange({ ...section, groups: [...section.groups, grp] });
              e.target.value = '';
            }}
            className="rounded-lg bg-[#0f1522] border border-sky-500/35 px-3 py-2 text-xs text-sky-200 cursor-pointer focus:outline-none"
          >
            <option value="">+ 从 VTT 人物志快速引入 NPC…</option>
            {vttNpcs.map((npc) => (
              <option key={npc.id} value={npc.id}>
                {npc.name}
                {npc.title ? ` · ${npc.title}` : ''}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
