import { useMemo, useState } from 'react';
import {
  Copy,
  FilePlus2,
  Globe,
  Link2,
  MapPin,
  Pin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SCRIPT_CATEGORY_LABELS, type ScriptDoc } from '../types';
import { SCRIPT_TEMPLATES, type ScriptTemplateDef } from '../lib/templates';
import { formatShortDate } from '../lib/utils';
import { getBindingsForScene, useAppStore } from '../store/useAppStore';

type LibraryFilter = 'all' | 'current-scene' | 'shared' | 'unbound' | 'by-scene';

function matchesSearch(script: ScriptDoc, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (script.title.toLowerCase().includes(q)) return true;
  if (script.summary.toLowerCase().includes(q)) return true;
  if (script.tags.some((t) => t.toLowerCase().includes(q))) return true;
  for (const sec of script.sections) {
    if (sec.title.toLowerCase().includes(q)) return true;
    if (sec.type === 'read-aloud') {
      if (sec.items.some((i) => i.cue.toLowerCase().includes(q) || i.text.toLowerCase().includes(q))) {
        return true;
      }
    } else if (sec.type === 'dialogue') {
      if (
        sec.groups.some(
          (g) =>
            g.speaker.toLowerCase().includes(q) ||
            g.lines.some((l) => l.topic.toLowerCase().includes(q) || l.text.toLowerCase().includes(q)),
        )
      ) {
        return true;
      }
    } else if (sec.type === 'event-logic') {
      if (
        sec.events.some(
          (e) => e.title.toLowerCase().includes(q) || e.trigger.toLowerCase().includes(q),
        )
      ) {
        return true;
      }
    } else if (sec.type === 'secrets-clues') {
      if (sec.items.some((i) => i.text.toLowerCase().includes(q))) return true;
    } else if (sec.type === 'encounter') {
      if (sec.roster.toLowerCase().includes(q) || sec.tactics.toLowerCase().includes(q)) return true;
    } else if (sec.type === 'free-notes') {
      if (sec.markdown.toLowerCase().includes(q)) return true;
    }
  }
  return false;
}

export function LibraryDrawer() {
  const open = useAppStore((s) => s.libraryOpen);
  const setOpen = useAppStore((s) => s.setLibraryOpen);
  const scripts = useAppStore((s) => s.scripts);
  const bindings = useAppStore((s) => s.bindings);
  const activeScriptId = useAppStore((s) => s.activeScriptId);
  const selectScript = useAppStore((s) => s.selectScript);
  const createScript = useAppStore((s) => s.createScript);
  const duplicateScript = useAppStore((s) => s.duplicateScript);
  const deleteScript = useAppStore((s) => s.deleteScript);
  const setBindingModalScriptId = useAppStore((s) => s.setBindingModalScriptId);

  const vttScenes = useAppStore((s) => s.vttScenes);
  const vttActiveSceneId = useAppStore((s) => s.vttActiveSceneId);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [showCreateBox, setShowCreateBox] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTemplate, setNewTemplate] = useState<ScriptTemplateDef['key']>('exploration');
  const [bindNewToCurrent, setBindNewToCurrent] = useState(true);

  const activeScene = vttScenes.find((sc) => sc.id === vttActiveSceneId) ?? null;

  const bindingsByScript = useMemo(() => {
    const map = new Map<string, typeof bindings>();
    for (const b of bindings) {
      const arr = map.get(b.scriptId) ?? [];
      arr.push(b);
      map.set(b.scriptId, arr);
    }
    return map;
  }, [bindings]);

  const currentSceneScriptIds = useMemo(
    () => new Set(getBindingsForScene(bindings, vttActiveSceneId).map((b) => b.scriptId)),
    [bindings, vttActiveSceneId],
  );

  const filteredScripts = useMemo(() => {
    return scripts.filter((sc) => {
      if (!matchesSearch(sc, query)) return false;
      const scBindings = bindingsByScript.get(sc.id) ?? [];
      if (filter === 'current-scene') return currentSceneScriptIds.has(sc.id);
      if (filter === 'shared') return scBindings.length > 1 || sc.category === 'shared';
      if (filter === 'unbound') return scBindings.length === 0;
      return true;
    });
  }, [scripts, query, filter, bindingsByScript, currentSceneScriptIds]);

  const handleCreate = async () => {
    const bindTarget =
      bindNewToCurrent && activeScene
        ? {
            campaignId: activeScene.campaignId,
            sceneId: activeScene.id,
            sceneName: activeScene.name,
          }
        : null;
    await createScript({
      templateKey: newTemplate,
      title: newTitle.trim() || (bindTarget ? `${bindTarget.sceneName} · 台本` : '未命名台本'),
      bindToScene: bindTarget,
      enterEditMode: true,
    });
    setNewTitle('');
    setShowCreateBox(false);
    // On narrow portrait screens, close drawer so user immediately sees editor
    if (window.innerWidth < 1280) {
      setOpen(false);
    }
  };

  if (!open) return null;

  const renderScriptItem = (sc: ScriptDoc) => {
    const isSelected = sc.id === activeScriptId;
    const scBindings = bindingsByScript.get(sc.id) ?? [];
    return (
      <div
        key={sc.id}
        className={`group rounded-xl border p-2.5 transition-all ${
          isSelected
            ? 'bg-amber-500/15 border-amber-500/50'
            : 'bg-[#121622] border-stone-800 hover:border-stone-700'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              selectScript(sc.id, { unfollowIfDifferentScene: true });
              if (window.innerWidth < 1280) setOpen(false);
            }}
            className="flex-1 min-w-0 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              {sc.pinned && <Pin className="w-3 h-3 text-amber-400 shrink-0" />}
              <span className="font-semibold text-sm text-stone-100 truncate">{sc.title}</span>
            </div>
            {sc.summary && (
              <p className="text-xs text-stone-400 line-clamp-2 mt-0.5 leading-relaxed">
                {sc.summary}
              </p>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2 pt-2 border-t border-stone-800/80">
          <div className="flex flex-wrap items-center gap-1">
            {scBindings.length > 1 ? (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                <Globe className="w-2.5 h-2.5" />
                跨 {scBindings.length} 场景共享
              </span>
            ) : scBindings.length === 1 ? (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 max-w-[140px] truncate">
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{scBindings[0].sceneNameSnapshot}</span>
              </span>
            ) : (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400 border border-stone-700/70">
                未绑定 · {SCRIPT_CATEGORY_LABELS[sc.category]}
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setBindingModalScriptId(sc.id)}
              className="p-1 rounded text-stone-400 hover:text-amber-300 hover:bg-stone-800 cursor-pointer"
              title="绑定 / 管理场景"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void duplicateScript(sc.id)}
              className="p-1 rounded text-stone-400 hover:text-sky-300 hover:bg-stone-800 cursor-pointer"
              title="复制台本"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`确定永久删除台本「${sc.title}」吗？`)) {
                  void deleteScript(sc.id);
                }
              }}
              className="p-1 rounded text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              title="删除台本"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-1 text-[10px] text-stone-500 flex items-center justify-between">
          <span>{sc.sections.length} 个板块</span>
          <span>更新 {formatShortDate(sc.updatedAt)}</span>
        </div>
      </div>
    );
  };

  // Group view by VTT scene (and unbound)
  const renderBySceneView = () => {
    const knownSceneIds = new Set<string>();
    const sceneBuckets: Array<{ id: string; name: string; isLive: boolean; items: ScriptDoc[] }> = [];

    for (const vsc of vttScenes) {
      knownSceneIds.add(vsc.id);
      const boundScripts = getBindingsForScene(bindings, vsc.id)
        .map((b) => scripts.find((s) => s.id === b.scriptId))
        .filter((s): s is ScriptDoc => Boolean(s))
        .filter((s) => matchesSearch(s, query));
      sceneBuckets.push({
        id: vsc.id,
        name: vsc.name,
        isLive: vsc.id === vttActiveSceneId,
        items: boundScripts,
      });
    }

    // Any bindings pointing to offline/other-campaign scenes
    for (const b of bindings) {
      if (knownSceneIds.has(b.sceneId)) continue;
      knownSceneIds.add(b.sceneId);
      const boundScripts = getBindingsForScene(bindings, b.sceneId)
        .map((x) => scripts.find((s) => s.id === x.scriptId))
        .filter((s): s is ScriptDoc => Boolean(s))
        .filter((s) => matchesSearch(s, query));
      if (boundScripts.length > 0) {
        sceneBuckets.push({
          id: b.sceneId,
          name: `${b.sceneNameSnapshot}（离线记录）`,
          isLive: false,
          items: boundScripts,
        });
      }
    }

    const unbound = scripts.filter(
      (sc) => (bindingsByScript.get(sc.id)?.length ?? 0) === 0 && matchesSearch(sc, query),
    );

    return (
      <div className="space-y-4">
        {sceneBuckets.map((bucket) => (
          <div key={bucket.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold px-1">
              <span className={bucket.isLive ? 'text-emerald-300' : 'text-stone-300'}>
                {bucket.isLive ? '● LIVE ' : ''}🗺️ {bucket.name}
              </span>
              <span className="text-[11px] text-stone-500">{bucket.items.length}</span>
            </div>
            {bucket.items.length === 0 ? (
              <p className="text-xs text-stone-500 italic px-2 py-1">暂无绑定台本</p>
            ) : (
              <div className="space-y-2">{bucket.items.map(renderScriptItem)}</div>
            )}
          </div>
        ))}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-400 px-1">
            <span>📝 未绑定场景的预备台本</span>
            <span className="text-[11px] text-stone-500">{unbound.length}</span>
          </div>
          {unbound.length === 0 ? (
            <p className="text-xs text-stone-500 italic px-2">无未绑定台本</p>
          ) : (
            <div className="space-y-2">{unbound.map(renderScriptItem)}</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Backdrop on portrait / narrow viewports */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-30 xl:hidden"
        onClick={() => setOpen(false)}
      />

      <aside className="fixed inset-y-0 left-0 z-40 w-[88vw] max-w-[340px] xl:static xl:w-80 shrink-0 flex flex-col bg-[#0e1119] border-r border-stone-800 shadow-2xl xl:shadow-none">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-stone-800">
          <h2 className="font-semibold text-sm text-amber-200">📚 台本库</h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCreateBox((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-medium cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>新建</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
              title="收起台本库"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline New Script Panel */}
        {showCreateBox && (
          <div className="p-3 bg-[#131826] border-b border-amber-500/30 space-y-2.5">
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate();
              }}
              placeholder="输入新台本标题（可留空自动命名）"
              className="w-full rounded-md bg-[#0a0d14] border border-stone-700 px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
            />

            <div className="space-y-1">
              <label className="text-[11px] text-stone-400">选择起步模板：</label>
              <div className="grid grid-cols-1 gap-1">
                {SCRIPT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setNewTemplate(tpl.key)}
                    className={`text-left px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      newTemplate === tpl.key
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-100'
                        : 'bg-[#0b0e16] border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    <div className="font-medium">{tpl.label}</div>
                    <div className="text-[10px] text-stone-400">{tpl.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {activeScene && (
              <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bindNewToCurrent}
                  onChange={(e) => setBindNewToCurrent(e.target.checked)}
                  className="accent-amber-500"
                />
                <span className="truncate">
                  自动绑定到当前场景「{activeScene.name}」
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateBox(false)}
                className="px-2.5 py-1 rounded text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void handleCreate()}
                className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs cursor-pointer"
              >
                创建并编辑
              </button>
            </div>
          </div>
        )}

        {/* Search + Filter Chips */}
        <div className="p-3 space-y-2 border-b border-stone-800/80">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜台本、NPC、台词、线索…"
              className="w-full rounded-lg bg-[#090c13] border border-stone-700/80 pl-8 pr-7 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                ['all', '全部'],
                ['current-scene', '当前场景'],
                ['shared', '跨场景共享'],
                ['unbound', '未绑定'],
                ['by-scene', '按场景'],
              ] as Array<[LibraryFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                    : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Script List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filter === 'by-scene' ? (
            renderBySceneView()
          ) : filteredScripts.length === 0 ? (
            <div className="text-center py-10 text-xs text-stone-500 space-y-2">
              <p>没有匹配的台本</p>
              <button
                type="button"
                onClick={() => setShowCreateBox(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                新建一份台本
              </button>
            </div>
          ) : (
            filteredScripts.map(renderScriptItem)
          )}
        </div>
      </aside>
    </>
  );
}
