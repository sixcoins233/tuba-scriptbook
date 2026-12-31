import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Columns2,
  Eye,
  LayoutList,
  Library,
  Link2,
  Link2Off,
  Loader2,
  MapPin,
  Pencil,
  Pin,
  Plus,
  Settings,
  Star,
  Globe,
  X,
} from 'lucide-react';
import type { FontScale, LayoutMode } from '../types';
import { getBindingsForScene, useAppStore } from '../store/useAppStore';

const FONT_ORDER: FontScale[] = ['sm', 'md', 'lg', 'xl'];
const FONT_LABELS: Record<FontScale, string> = {
  sm: '紧凑',
  md: '标准',
  lg: '大字',
  xl: '超大',
};

const LAYOUT_NEXT: Record<LayoutMode, LayoutMode> = {
  auto: 'single',
  single: 'dual',
  dual: 'auto',
};

const LAYOUT_LABELS: Record<LayoutMode, string> = {
  auto: '自适应',
  single: '单栏竖屏',
  dual: '双栏横屏',
};

export function TopBar() {
  const scripts = useAppStore((s) => s.scripts);
  const bindings = useAppStore((s) => s.bindings);
  const activeScriptId = useAppStore((s) => s.activeScriptId);
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const saveState = useAppStore((s) => s.saveState);
  const followVtt = useAppStore((s) => s.followVtt);
  const toggleFollowVtt = useAppStore((s) => s.toggleFollowVtt);
  const pendingSceneSwitch = useAppStore((s) => s.pendingSceneSwitch);
  const jumpToVttActiveScene = useAppStore((s) => s.jumpToVttActiveScene);
  const dismissPendingSceneSwitch = useAppStore((s) => s.dismissPendingSceneSwitch);

  const libraryOpen = useAppStore((s) => s.libraryOpen);
  const setLibraryOpen = useAppStore((s) => s.setLibraryOpen);
  const setConnectionModalOpen = useAppStore((s) => s.setConnectionModalOpen);
  const setBindingModalScriptId = useAppStore((s) => s.setBindingModalScriptId);
  const selectScript = useAppStore((s) => s.selectScript);

  const vttStatus = useAppStore((s) => s.vttStatus);
  const vttScenes = useAppStore((s) => s.vttScenes);
  const vttActiveSceneId = useAppStore((s) => s.vttActiveSceneId);
  const vttPartyPassives = useAppStore((s) => s.vttPartyPassives);

  const settings = useAppStore((s) => s.settings);
  const setFontScale = useAppStore((s) => s.setFontScale);
  const setLayoutMode = useAppStore((s) => s.setLayoutMode);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const activeScene = vttScenes.find((sc) => sc.id === vttActiveSceneId) ?? null;
  const activeSceneBindings = getBindingsForScene(bindings, vttActiveSceneId)
    .map((b) => ({
      binding: b,
      script: scripts.find((sc) => sc.id === b.scriptId) ?? null,
    }))
    .filter((x): x is { binding: typeof x.binding; script: NonNullable<typeof x.script> } =>
      Boolean(x.script),
    );

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? null;
  const isViewingCurrentSceneScript = activeSceneBindings.some(
    (item) => item.script.id === activeScriptId,
  );

  // Count how many scenes each script is bound to (for shared 🌐 badge)
  const bindingCountByScript = new Map<string, number>();
  for (const b of bindings) {
    bindingCountByScript.set(b.scriptId, (bindingCountByScript.get(b.scriptId) ?? 0) + 1);
  }

  const stepFont = (delta: number) => {
    const idx = FONT_ORDER.indexOf(settings.fontScale);
    const nextIdx = Math.max(0, Math.min(FONT_ORDER.length - 1, idx + delta));
    setFontScale(FONT_ORDER[nextIdx]);
  };

  return (
    <header className="shrink-0 bg-[#10131c]/95 border-b border-stone-800/90 backdrop-blur-md z-30">
      {/* Row 1: Primary Navigation, VTT Scene Status & Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setLibraryOpen(!libraryOpen)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              libraryOpen
                ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                : 'bg-stone-800/80 text-stone-200 border-stone-700/80 hover:bg-stone-700/80'
            }`}
            title="打开/收起台本库 (Ctrl+K)"
          >
            <Library className="w-3.5 h-3.5" />
            <span>台本库</span>
            <span className="text-[11px] opacity-70">({scripts.length})</span>
          </button>

          {/* VTT Live Scene Pill */}
          <button
            type="button"
            onClick={() => setConnectionModalOpen(true)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0b0e16] border border-stone-700/80 hover:border-amber-500/50 text-xs transition-colors min-w-0 max-w-[260px] sm:max-w-[360px] cursor-pointer"
            title="点击配置 TubaTable VTT 连接"
          >
            {vttStatus === 'connected' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 live-dot shrink-0" />
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate font-medium text-stone-100">
                  {activeScene ? activeScene.name : 'VTT 已连接'}
                </span>
              </>
            ) : vttStatus === 'connecting' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                <span className="truncate text-amber-200">正在连接 VTT…</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-stone-500 shrink-0" />
                <span className="truncate text-stone-400">离线备团 · 点击连接 VTT</span>
              </>
            )}
          </button>

          {/* Follow / Pin Lock Toggle */}
          {vttStatus === 'connected' && (
            <button
              type="button"
              onClick={toggleFollowVtt}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                followVtt
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 text-amber-200 border-amber-500/40 hover:bg-amber-500/25'
              }`}
              title={
                followVtt
                  ? '当前自动跟随 VTT 场景切换，点击锁定当前台本'
                  : '当前已锁定台本，点击恢复跟随 VTT 场景'
              }
            >
              {followVtt ? <Link2 className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{followVtt ? '跟随中' : '已锁定'}</span>
            </button>
          )}
        </div>

        {/* Right: Save Status + Read/Edit Mode + Settings */}
        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-stone-400 px-1.5">
            {saveState === 'saving' || saveState === 'dirty' ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
                <span>保存中…</span>
              </>
            ) : saveState === 'error' ? (
              <span className="text-rose-400">保存失败</span>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-400/80" />
                <span>已自动保存</span>
              </>
            )}
          </span>

          {/* Mode Segmented Switch */}
          <div className="inline-flex rounded-lg bg-[#0b0e15] p-0.5 border border-stone-700/80">
            <button
              type="button"
              onClick={() => setMode('read')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'read'
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-500/40'
                  : 'text-stone-400 hover:text-stone-200 border border-transparent'
              }`}
              title="演播阅读模式 (Ctrl+E)"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>演播</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'edit'
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-500/40'
                  : 'text-stone-400 hover:text-stone-200 border border-transparent'
              }`}
              title="备团编辑模式 (Ctrl+E)"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>编辑</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConnectionModalOpen(true)}
            className="p-1.5 rounded-lg bg-stone-800/80 text-stone-300 hover:text-white hover:bg-stone-700 border border-stone-700/80 cursor-pointer"
            title="VTT 连接与备份设置"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Row 2: Active Scene Script Tabs + Portrait/Landscape Display Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#0c0f17]/90 border-t border-stone-800/70">
        {/* Scene-bound script tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 py-0.5">
          {vttStatus === 'connected' && activeScene ? (
            <>
              <span className="shrink-0 text-[11px] text-stone-500 mr-0.5">本场景台本:</span>
              {activeSceneBindings.map(({ binding, script }) => {
                const isSelected = script.id === activeScriptId;
                const sharedCount = bindingCountByScript.get(script.id) ?? 0;
                return (
                  <button
                    key={binding.id}
                    type="button"
                    onClick={() => selectScript(script.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-100 border-amber-500/50'
                        : 'bg-stone-900/90 text-stone-300 border-stone-700/70 hover:bg-stone-800 hover:text-white'
                    }`}
                  >
                    {binding.isPrimary && (
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400/70" />
                    )}
                    {sharedCount > 1 && (
                      <span title={`跨 ${sharedCount} 个场景共享`}>
                        <Globe className="w-3 h-3 text-sky-400" />
                      </span>
                    )}
                    <span className="max-w-[180px] truncate">{script.title}</span>
                  </button>
                );
              })}

              {activeSceneBindings.length === 0 && (
                <span className="shrink-0 text-xs text-stone-500 italic">（当前场景未绑定台本）</span>
              )}

              {!isViewingCurrentSceneScript && activeScript && (
                <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs bg-violet-500/15 text-violet-200 border border-violet-500/35">
                  <Link2Off className="w-3 h-3" />
                  <span className="max-w-[150px] truncate">正在看：{activeScript.title}</span>
                </span>
              )}

              {activeScript && (
                <button
                  type="button"
                  onClick={() => setBindingModalScriptId(activeScript.id)}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-stone-400 hover:text-amber-200 hover:bg-stone-800 border border-dashed border-stone-700 cursor-pointer"
                  title="管理当前台本的场景绑定"
                >
                  <Plus className="w-3 h-3" />
                  <span>绑定场景</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              {activeScript ? (
                <>
                  <span className="text-xs font-medium text-amber-200 truncate max-w-[260px]">
                    {activeScript.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBindingModalScriptId(activeScript.id)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-stone-400 hover:text-amber-200 hover:bg-stone-800 border border-stone-700/80 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>场景绑定 ({bindingCountByScript.get(activeScript.id) ?? 0})</span>
                  </button>
                </>
              ) : (
                <span className="text-xs text-stone-500">未选择台本</span>
              )}
            </div>
          )}
        </div>

        {/* Display Controls: Font Size + Layout + Passive Strip */}
        <div className="flex items-center gap-1.5 shrink-0">
          {vttPartyPassives.length > 0 && (
            <button
              type="button"
              onClick={() => updateSettings({ showPassiveBar: !settings.showPassiveBar })}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border transition-colors cursor-pointer ${
                settings.showPassiveBar
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-stone-900 text-stone-400 border-stone-700/80 hover:text-stone-200'
              }`}
              title="显隐 PC 被动察觉/调查/洞悉速查条"
            >
              <Eye className="w-3 h-3" />
              <span className="hidden sm:inline">被动</span>
            </button>
          )}

          {/* Layout Toggle (Auto / Portrait Single / Landscape Dual) */}
          <button
            type="button"
            onClick={() => setLayoutMode(LAYOUT_NEXT[settings.layoutMode])}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-stone-900 text-stone-300 hover:text-white border border-stone-700/80 text-[11px] cursor-pointer"
            title="切换排版：自适应（竖屏单栏/宽屏双栏）→ 强制单栏竖屏 → 强制双栏横屏"
          >
            {settings.layoutMode === 'dual' ? (
              <Columns2 className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <LayoutList className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{LAYOUT_LABELS[settings.layoutMode]}</span>
          </button>

          {/* Font Scale Control */}
          <div className="inline-flex items-center rounded bg-stone-900 border border-stone-700/80 text-[11px]">
            <button
              type="button"
              onClick={() => stepFont(-1)}
              disabled={settings.fontScale === 'sm'}
              className="px-1.5 py-1 text-stone-300 hover:text-white disabled:opacity-35 cursor-pointer"
              title="缩小字号"
            >
              A-
            </button>
            <span className="px-1.5 text-stone-400 border-x border-stone-800 select-none">
              {FONT_LABELS[settings.fontScale]}
            </span>
            <button
              type="button"
              onClick={() => stepFont(1)}
              disabled={settings.fontScale === 'xl'}
              className="px-1.5 py-1 text-stone-300 hover:text-white disabled:opacity-35 cursor-pointer"
              title="放大字号"
            >
              A+
            </button>
          </div>
        </div>
      </div>

      {/* Non-intrusive Pending Scene Switch Banner (when editing or locked) */}
      {pendingSceneSwitch && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-amber-500/15 border-t border-amber-500/40 text-xs text-amber-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              VTT 主屏已切换至场景「<strong>{pendingSceneSwitch.sceneName}</strong>」
              {mode === 'edit' ? '（编辑中未打断）' : '（当前已锁定阅读）'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={jumpToVttActiveScene}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/30 hover:bg-amber-500/45 text-amber-50 font-medium border border-amber-400/50 cursor-pointer"
            >
              <span>跳转该场景台本</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={dismissPendingSceneSwitch}
              className="p-1 rounded text-amber-200/80 hover:text-white hover:bg-amber-500/20 cursor-pointer"
              title="忽略"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
