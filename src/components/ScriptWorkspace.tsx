import { useEffect, useState } from 'react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  FilePlus2,
  Globe,
  Link2,
  MapPin,
  Pin,
  Plus,
  RotateCcw,
  Star,
  Tag,
  Undo2,
  X,
} from 'lucide-react';
import {
  SCRIPT_CATEGORY_LABELS,
  SECTION_CATALOG,
  type ScriptCategory,
  type ScriptSection,
  type SectionType,
} from '../types';
import { createEmptySection, SCRIPT_TEMPLATES } from '../lib/templates';
import { moveArrayItem } from '../lib/utils';
import { useAppStore } from '../store/useAppStore';
import { AutoTextarea } from './AutoTextarea';
import { ScratchpadDock } from './ScratchpadDock';
import {
  getSectionAccentText,
  getSectionIcon,
  SectionShell,
} from './sections/SectionShell';
import { ReadAloudSectionView } from './sections/ReadAloudSectionView';
import { DialogueSectionView } from './sections/DialogueSectionView';
import { EventLogicSectionView } from './sections/EventLogicSectionView';
import { SecretsCluesSectionView } from './sections/SecretsCluesSectionView';
import { EncounterSectionView } from './sections/EncounterSectionView';
import { FreeNotesSectionView } from './sections/FreeNotesSectionView';

function useViewportWidth() {
  const [width, setWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1080,
  );
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

export function ScriptWorkspace() {
  const scripts = useAppStore((s) => s.scripts);
  const bindings = useAppStore((s) => s.bindings);
  const runtime = useAppStore((s) => s.runtime);
  const settings = useAppStore((s) => s.settings);
  const activeScriptId = useAppStore((s) => s.activeScriptId);
  const lastViewedScriptId = useAppStore((s) => s.lastViewedScriptId);
  const mode = useAppStore((s) => s.mode);
  const collapsedSectionIds = useAppStore((s) => s.collapsedSectionIds);
  const toggleSectionCollapsed = useAppStore((s) => s.toggleSectionCollapsed);
  const setAllSectionsCollapsed = useAppStore((s) => s.setAllSectionsCollapsed);

  const updateScript = useAppStore((s) => s.updateScript);
  const createScript = useAppStore((s) => s.createScript);
  const selectScript = useAppStore((s) => s.selectScript);
  const setBindingModalScriptId = useAppStore((s) => s.setBindingModalScriptId);
  const bindExistingScriptToActiveScene = useAppStore((s) => s.bindExistingScriptToActiveScene);
  const resetScriptRuntime = useAppStore((s) => s.resetScriptRuntime);

  const vttScenes = useAppStore((s) => s.vttScenes);
  const vttActiveSceneId = useAppStore((s) => s.vttActiveSceneId);

  const [localEditSections, setLocalEditSections] = useState<Record<string, boolean>>({});
  const [tagDraft, setTagDraft] = useState('');
  const viewportWidth = useViewportWidth();

  // Reset inline per-section edits when switching scripts or entering global edit mode
  useEffect(() => {
    setLocalEditSections({});
  }, [activeScriptId, mode]);

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? null;
  const activeVttScene = vttScenes.find((sc) => sc.id === vttActiveSceneId) ?? null;

  // Determine actual layout: Portrait Single-Column by default; Dual-Column only in Read Mode on wide screens (or forced dual)
  const useDualColumn =
    mode === 'read' &&
    (settings.layoutMode === 'dual' ||
      (settings.layoutMode === 'auto' && viewportWidth >= 1320));

  const fontClass = `script-font-${settings.fontScale}`;

  // ==================== Empty State: Active VTT Scene Has No Bound Script ====================
  if (!activeScript) {
    const prevScript = lastViewedScriptId
      ? scripts.find((s) => s.id === lastViewedScriptId) ?? null
      : null;

    return (
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-2xl mx-auto mt-6 space-y-5">
          {activeVttScene ? (
            <div className="rounded-2xl border border-amber-500/30 bg-[#121622] p-5 space-y-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  <MapPin className="w-3.5 h-3.5" />
                  VTT 当前场景
                </div>
                <h2 className="text-lg font-bold text-stone-100">{activeVttScene.name}</h2>
                <p className="text-xs text-stone-400">
                  这个场景还没有绑定台本。你可以立刻套模板新建，或直接从提前写好的台本中绑定。
                </p>
              </div>

              {/* Quick Create from Template */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-amber-200">
                  方式 1：为此场景新建一份台本（自动绑定）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SCRIPT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() =>
                        void createScript({
                          templateKey: tpl.key,
                          title: `${activeVttScene.name} · 台本`,
                          bindToScene: {
                            campaignId: activeVttScene.campaignId,
                            sceneId: activeVttScene.id,
                            sceneName: activeVttScene.name,
                            isPrimary: true,
                          },
                          enterEditMode: true,
                        })
                      }
                      className="text-left rounded-xl bg-[#0b0f18] hover:bg-amber-500/10 border border-stone-800 hover:border-amber-500/45 p-3 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                        <FilePlus2 className="w-3.5 h-3.5" />
                        {tpl.label}
                      </div>
                      <div className="text-[11px] text-stone-400 mt-0.5">{tpl.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Bind Existing Pre-Created Scripts */}
              {scripts.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-stone-800">
                  <div className="text-xs font-medium text-sky-200">
                    方式 2：从已有台本中绑定到「{activeVttScene.name}」
                  </div>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {scripts.map((sc) => (
                      <div
                        key={sc.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e16] border border-stone-800 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-stone-100 truncate">
                            {sc.title}
                          </div>
                          {sc.summary && (
                            <div className="text-[11px] text-stone-500 truncate">{sc.summary}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void bindExistingScriptToActiveScene(sc.id)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 text-xs font-medium cursor-pointer"
                        >
                          <Link2 className="w-3 h-3" />
                          绑定并打开
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {prevScript && (
                <div className="pt-2 border-t border-stone-800">
                  <button
                    type="button"
                    onClick={() => selectScript(prevScript.id, { unfollowIfDifferentScene: true })}
                    className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-100 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    暂时不绑，继续查看上一份台本「{prevScript.title}」
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-800 bg-[#121622] p-8 text-center space-y-4">
              <h2 className="text-lg font-bold text-amber-200">欢迎使用 DM 台词本</h2>
              <p className="text-xs text-stone-400">
                点击下方任意模板立即创建你的第一份台本，随时可绑定到 TubaTable 的一个或多个场景。
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SCRIPT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() =>
                      void createScript({
                        templateKey: tpl.key,
                        title: tpl.label,
                        enterEditMode: true,
                      })
                    }
                    className="px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/40 text-xs font-medium cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== Active Script Helpers ====================
  const scriptBindings = bindings.filter((b) => b.scriptId === activeScript.id);

  const getSectionBadge = (sec: ScriptSection): string => {
    if (sec.type === 'read-aloud') {
      const done = sec.items.filter((i) => runtime.checkedItemIds[i.id]).length;
      return `${done}/${sec.items.length} 已读`;
    }
    if (sec.type === 'dialogue') {
      const total = sec.groups.reduce((acc, g) => acc + g.lines.length, 0);
      const done = sec.groups.reduce(
        (acc, g) => acc + g.lines.filter((l) => runtime.checkedItemIds[l.id]).length,
        0,
      );
      return `${sec.groups.length}角色 · ${done}/${total}`;
    }
    if (sec.type === 'event-logic') {
      const done = sec.events.filter((e) => runtime.eventStates[e.id] === 'done').length;
      return `${done}/${sec.events.length} 触发`;
    }
    if (sec.type === 'secrets-clues') {
      const done = sec.items.filter((i) => runtime.checkedItemIds[i.id]).length;
      return `${done}/${sec.items.length} 已给`;
    }
    if (sec.type === 'encounter') {
      return `${sec.dcs.length} DC`;
    }
    return '';
  };

  const updateSectionAt = (sectionId: string, nextSec: ScriptSection) => {
    updateScript(activeScript.id, (prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? nextSec : s)),
    }));
  };

  const moveSection = (fromIndex: number, toIndex: number) => {
    updateScript(activeScript.id, (prev) => ({
      ...prev,
      sections: moveArrayItem(prev.sections, fromIndex, toIndex),
    }));
  };

  const deleteSection = (sectionId: string) => {
    updateScript(activeScript.id, (prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== sectionId),
    }));
  };

  const appendSection = (type: SectionType) => {
    const newSec = createEmptySection(type);
    updateScript(activeScript.id, (prev) => ({
      ...prev,
      sections: [...prev.sections, newSec],
    }));
    // Smooth scroll to newly added section
    setTimeout(() => {
      document.getElementById(`section-${newSec.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const addScriptTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned || activeScript.tags.includes(cleaned)) return;
    updateScript(activeScript.id, (prev) => ({
      ...prev,
      tags: [...prev.tags, cleaned],
    }));
  };

  const renderSection = (sec: ScriptSection, idx: number, total: number) => {
    const isLocalEditing = Boolean(localEditSections[sec.id]);
    const isEditing = mode === 'edit' || isLocalEditing;

    return (
      <SectionShell
        key={sec.id}
        id={sec.id}
        type={sec.type}
        title={sec.title}
        badge={getSectionBadge(sec)}
        collapsed={Boolean(collapsedSectionIds[sec.id])}
        onToggleCollapsed={() => toggleSectionCollapsed(sec.id)}
        globalEditMode={mode === 'edit'}
        localEditMode={isLocalEditing}
        onToggleLocalEdit={() =>
          setLocalEditSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
        }
        onChangeTitle={(nextTitle) => updateSectionAt(sec.id, { ...sec, title: nextTitle })}
        canMoveUp={idx > 0}
        canMoveDown={idx < total - 1}
        onMoveUp={() => moveSection(idx, idx - 1)}
        onMoveDown={() => moveSection(idx, idx + 1)}
        onDelete={() => deleteSection(sec.id)}
      >
        {sec.type === 'read-aloud' && (
          <ReadAloudSectionView
            section={sec}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
        {sec.type === 'dialogue' && (
          <DialogueSectionView
            section={sec}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
        {sec.type === 'event-logic' && (
          <EventLogicSectionView
            section={sec}
            currentScriptId={activeScript.id}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
        {sec.type === 'secrets-clues' && (
          <SecretsCluesSectionView
            section={sec}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
        {sec.type === 'encounter' && (
          <EncounterSectionView
            section={sec}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
        {sec.type === 'free-notes' && (
          <FreeNotesSectionView
            section={sec}
            isEditing={isEditing}
            onChange={(next) => updateSectionAt(sec.id, next)}
          />
        )}
      </SectionShell>
    );
  };

  const leftSections = activeScript.sections
    .map((sec, idx) => ({ sec, idx }))
    .filter(({ sec }) => sec.type === 'read-aloud' || sec.type === 'dialogue');
  const rightSections = activeScript.sections
    .map((sec, idx) => ({ sec, idx }))
    .filter(({ sec }) => sec.type !== 'read-aloud' && sec.type !== 'dialogue');

  const allCollapsed =
    activeScript.sections.length > 0 &&
    activeScript.sections.every((s) => Boolean(collapsedSectionIds[s.id]));

  const renderAddSectionStrip = () => (
    <div className="rounded-xl border border-dashed border-stone-700/80 bg-[#10141f]/70 p-3 space-y-2">
      <div className="text-xs font-medium text-stone-400 flex items-center gap-1.5">
        <Plus className="w-3.5 h-3.5 text-amber-400" />
        添加新板块到此台本：
      </div>
      <div className="flex flex-wrap gap-2">
        {SECTION_CATALOG.map((meta) => {
          const Icon = getSectionIcon(meta.type);
          const accent = getSectionAccentText(meta.type);
          return (
            <button
              key={meta.type}
              type="button"
              onClick={() => appendSection(meta.type)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151a28] hover:bg-[#1b2234] border border-stone-700/80 hover:border-amber-500/45 text-xs font-medium text-stone-200 transition-colors cursor-pointer"
              title={meta.description}
            >
              <Icon className={`w-3.5 h-3.5 ${accent}`} />
              <span>+ {meta.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Sticky Quick-Jump Bar for Portrait Long Scrolling */}
      <div className="shrink-0 bg-[#0d1018]/95 border-b border-stone-800/80 px-3 py-1.5">
        <div
          className={`${useDualColumn ? 'max-w-[1600px]' : 'max-w-4xl'} mx-auto flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 min-w-0">
            {activeScript.sections.map((sec) => {
              const Icon = getSectionIcon(sec.type);
              const accent = getSectionAccentText(sec.type);
              const badge = getSectionBadge(sec);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    if (collapsedSectionIds[sec.id]) toggleSectionCollapsed(sec.id);
                    document
                      .getElementById(`section-${sec.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#141926] hover:bg-[#1c2336] border border-stone-800 hover:border-stone-600 text-xs text-stone-200 transition-colors cursor-pointer"
                >
                  <Icon className={`w-3 h-3 ${accent}`} />
                  <span className="max-w-[110px] truncate">{sec.title}</span>
                  {badge && <span className="text-[10px] text-stone-400">{badge}</span>}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAllSectionsCollapsed(!allCollapsed)}
              className="p-1.5 rounded text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
              title={allCollapsed ? '展开全部板块' : '折叠全部板块'}
            >
              {allCollapsed ? (
                <ChevronsUpDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronsDownUp className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('重置本台本的「已读 / 已说 / 事件触发 / 已给线索」勾选状态？不会修改正文。')) {
                  resetScriptRuntime(activeScript.id);
                }
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-stone-400 hover:text-amber-200 hover:bg-stone-800 cursor-pointer"
              title="重置本台本本次跑团勾选进度"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">重置进度</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Scrollable Content */}
      <main className={`flex-1 overflow-y-auto px-3 sm:px-5 py-4 ${fontClass}`}>
        <div className={`${useDualColumn ? 'max-w-[1600px]' : 'max-w-4xl'} mx-auto space-y-4 pb-8`}>
          {/* Script Metadata Header Card */}
          <div className="rounded-xl border border-stone-800/90 bg-[#121622]/90 p-4 space-y-3">
            {mode === 'edit' ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeScript.title}
                    onChange={(e) =>
                      updateScript(activeScript.id, (prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="台本标题"
                    className="flex-1 min-w-[200px] rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-base font-bold text-amber-200 focus:outline-none focus:border-amber-500/70"
                  />
                  <select
                    value={activeScript.category}
                    onChange={(e) =>
                      updateScript(activeScript.id, (prev) => ({
                        ...prev,
                        category: e.target.value as ScriptCategory,
                      }))
                    }
                    className="rounded-lg bg-[#0a0d14] border border-stone-700 px-2.5 py-2 text-xs text-stone-200 focus:outline-none focus:border-amber-500/70"
                  >
                    {(Object.entries(SCRIPT_CATEGORY_LABELS) as Array<[ScriptCategory, string]>).map(
                      ([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateScript(activeScript.id, (prev) => ({ ...prev, pinned: !prev.pinned }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs border cursor-pointer ${
                      activeScript.pinned
                        ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                        : 'bg-[#0a0d14] text-stone-400 border-stone-700 hover:text-stone-200'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    {activeScript.pinned ? '已置顶' : '置顶'}
                  </button>
                </div>

                <AutoTextarea
                  minRows={2}
                  value={activeScript.summary}
                  onChange={(e) =>
                    updateScript(activeScript.id, (prev) => ({ ...prev, summary: e.target.value }))
                  }
                  placeholder="一句话概述本台本定位、适用阶段或核心冲突（可选）……"
                  className="text-sm"
                />

                {/* Tags Editor */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-stone-500" />
                  {activeScript.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-stone-800 text-stone-300 border border-stone-700"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() =>
                          updateScript(activeScript.id, (prev) => ({
                            ...prev,
                            tags: prev.tags.filter((x) => x !== t),
                          }))
                        }
                        className="hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addScriptTag(tagDraft);
                        setTagDraft('');
                      }
                    }}
                    placeholder="+ 标签（回车添加）"
                    className="w-36 rounded-full bg-[#0a0d14] border border-stone-700/80 px-2.5 py-0.5 text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/60"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold text-amber-100 tracking-tight">
                    {activeScript.title}
                  </h1>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-800 text-stone-300 border border-stone-700">
                    {SCRIPT_CATEGORY_LABELS[activeScript.category]}
                  </span>
                  {scriptBindings.length > 1 && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/35">
                      <Globe className="w-3 h-3" />
                      跨 {scriptBindings.length} 场景共享
                    </span>
                  )}
                </div>
                {activeScript.summary && (
                  <p className="text-sm text-stone-400 leading-relaxed">{activeScript.summary}</p>
                )}
              </div>
            )}

            {/* Bound Scenes Strip (Many-to-Many) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-800/80 text-xs">
              <span className="text-stone-500 flex items-center gap-1 mr-0.5">
                <MapPin className="w-3.5 h-3.5" />
                绑定场景:
              </span>
              {scriptBindings.map((b) => {
                const isLive = b.sceneId === vttActiveSceneId;
                return (
                  <span
                    key={b.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                      isLive
                        ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                        : 'bg-stone-800/80 text-stone-300 border-stone-700/80'
                    }`}
                  >
                    {b.isPrimary && <Star className="w-3 h-3 text-amber-400 fill-amber-400/70" />}
                    <span>{b.sceneNameSnapshot}</span>
                  </span>
                );
              })}
              {scriptBindings.length === 0 && (
                <span className="text-stone-500 italic">尚未绑定任何 VTT 场景</span>
              )}
              <button
                type="button"
                onClick={() => setBindingModalScriptId(activeScript.id)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-amber-300 hover:bg-amber-500/15 border border-dashed border-amber-500/40 cursor-pointer"
              >
                <Link2 className="w-3 h-3" />
                管理绑定
              </button>
            </div>
          </div>

          {/* Sections Layout: Portrait Single Column vs Landscape Dual Column */}
          {useDualColumn ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
              <div className="space-y-4">
                {leftSections.map(({ sec, idx }) =>
                  renderSection(sec, idx, activeScript.sections.length),
                )}
                {leftSections.length === 0 && (
                  <div className="rounded-xl border border-dashed border-stone-800 p-6 text-center text-xs text-stone-500">
                    本台本暂无「场景描写」或「角色台词」板块
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {rightSections.map(({ sec, idx }) =>
                  renderSection(sec, idx, activeScript.sections.length),
                )}
                <ScratchpadDock inline />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {activeScript.sections.map((sec, idx) =>
                renderSection(sec, idx, activeScript.sections.length),
              )}
            </div>
          )}

          {/* Add Section Bar (Always visible in edit mode, or when script has no sections) */}
          {(mode === 'edit' || activeScript.sections.length === 0) && renderAddSectionStrip()}
        </div>
      </main>

      {/* Bottom Scratchpad Dock in Portrait / Single-Column Mode */}
      {!useDualColumn && <ScratchpadDock />}
    </div>
  );
}
