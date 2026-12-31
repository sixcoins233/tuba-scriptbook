import { create } from 'zustand';
import type {
  AppSettings,
  EventStatus,
  FontScale,
  LayoutMode,
  RuntimeState,
  SceneBinding,
  ScriptDoc,
  VttCampaignSummary,
  VttConnectionStatus,
  VttNpcSummary,
  VttPartyPassive,
  VttSceneSummary,
} from '../types';
import { localApi } from '../lib/api';
import { fetchVttCampaigns, vttAdapter } from '../lib/vttAdapter';
import { createScriptFromTemplate, type ScriptTemplateDef } from '../lib/templates';
import { makeId } from '../lib/utils';

type SaveState = 'saved' | 'saving' | 'dirty' | 'error';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'warn';
}

interface PendingSceneSwitch {
  sceneId: string;
  sceneName: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  vttUrl: 'http://localhost:3001',
  campaignId: '',
  dmPasscode: 'dm2024',
  nickname: 'DM台本副屏',
  autoConnect: true,
  fontScale: 'md',
  layoutMode: 'auto',
  showPassiveBar: true,
};

const DEFAULT_RUNTIME: RuntimeState = {
  checkedItemIds: {},
  eventStates: {},
  scratchpad: [],
  updatedAt: new Date().toISOString(),
};

let scriptSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingScriptToSave: ScriptDoc | null = null;
let runtimeSaveTimer: ReturnType<typeof setTimeout> | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

export function getBindingsForScene(
  bindings: SceneBinding[],
  sceneId: string | null | undefined,
): SceneBinding[] {
  if (!sceneId) return [];
  return bindings
    .filter((b) => b.sceneId === sceneId)
    .sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
}

interface AppStore {
  hydrated: boolean;
  saveState: SaveState;
  scripts: ScriptDoc[];
  bindings: SceneBinding[];
  runtime: RuntimeState;
  settings: AppSettings;

  activeScriptId: string | null;
  lastViewedScriptId: string | null;
  mode: 'read' | 'edit';
  followVtt: boolean;
  pendingSceneSwitch: PendingSceneSwitch | null;
  collapsedSectionIds: Record<string, boolean>;

  // UI Overlays
  libraryOpen: boolean;
  bindingModalScriptId: string | null;
  connectionModalOpen: boolean;
  scratchpadOpen: boolean;
  toast: ToastMessage | null;

  // Read-only VTT live state
  vttStatus: VttConnectionStatus;
  vttError: string | null;
  vttCampaign: VttCampaignSummary | null;
  vttScenes: VttSceneSummary[];
  vttActiveSceneId: string | null;
  vttNpcs: VttNpcSummary[];
  vttPartyPassives: VttPartyPassive[];

  // Lifecycle & Persistence
  bootstrap: () => Promise<void>;
  flushPendingSave: () => Promise<void>;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;

  // Navigation & Modes
  selectScript: (scriptId: string | null, opts?: { unfollowIfDifferentScene?: boolean }) => void;
  setMode: (mode: 'read' | 'edit') => void;
  toggleFollowVtt: () => void;
  jumpToVttActiveScene: () => void;
  dismissPendingSceneSwitch: () => void;
  toggleSectionCollapsed: (sectionId: string) => void;
  setAllSectionsCollapsed: (collapsed: boolean) => void;

  // UI Modals / Drawers
  setLibraryOpen: (open: boolean) => void;
  setBindingModalScriptId: (scriptId: string | null) => void;
  setConnectionModalOpen: (open: boolean) => void;
  setScratchpadOpen: (open: boolean) => void;

  // Script CRUD
  createScript: (opts: {
    templateKey: ScriptTemplateDef['key'];
    title?: string;
    bindToScene?: { campaignId: string; sceneId: string; sceneName: string; isPrimary?: boolean } | null;
    enterEditMode?: boolean;
  }) => Promise<ScriptDoc>;
  duplicateScript: (scriptId: string) => Promise<ScriptDoc | null>;
  updateScript: (scriptId: string, updater: (prev: ScriptDoc) => ScriptDoc) => void;
  deleteScript: (scriptId: string) => Promise<void>;

  // Bindings (Many-to-Many)
  toggleSceneBinding: (params: {
    scriptId: string;
    campaignId: string;
    sceneId: string;
    sceneNameSnapshot: string;
    isPrimary?: boolean;
  }) => Promise<void>;
  setPrimaryBinding: (sceneId: string, scriptId: string) => Promise<void>;
  removeBindingById: (bindingId: string) => Promise<void>;
  bindExistingScriptToActiveScene: (scriptId: string) => Promise<void>;

  // Runtime Progress & Scratchpad
  toggleItemChecked: (itemId: string) => void;
  cycleEventState: (eventId: string, explicit?: EventStatus) => void;
  resetScriptRuntime: (scriptId: string) => void;
  addScratchpadNote: (text: string) => void;
  deleteScratchpadNote: (noteId: string) => void;
  clearScratchpad: () => void;

  // Settings & VTT Connection
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setFontScale: (scale: FontScale) => void;
  setLayoutMode: (layout: LayoutMode) => void;
  connectToVtt: (override?: Partial<Pick<AppSettings, 'vttUrl' | 'campaignId' | 'dmPasscode' | 'nickname'>>) => Promise<void>;
  disconnectVtt: () => void;
  importBackupData: (bundle: unknown) => Promise<number>;
}

function scheduleRuntimePersist(get: () => AppStore) {
  if (runtimeSaveTimer) clearTimeout(runtimeSaveTimer);
  runtimeSaveTimer = setTimeout(() => {
    runtimeSaveTimer = null;
    void localApi.saveRuntime(get().runtime).catch((err) => {
      console.error('Failed to save runtime state:', err);
    });
  }, 350);
}

export const useAppStore = create<AppStore>((set, get) => ({
  hydrated: false,
  saveState: 'saved',
  scripts: [],
  bindings: [],
  runtime: DEFAULT_RUNTIME,
  settings: DEFAULT_SETTINGS,

  activeScriptId: null,
  lastViewedScriptId: null,
  mode: 'read',
  followVtt: true,
  pendingSceneSwitch: null,
  collapsedSectionIds: {},

  libraryOpen: false,
  bindingModalScriptId: null,
  connectionModalOpen: false,
  scratchpadOpen: false,
  toast: null,

  vttStatus: 'disconnected',
  vttError: null,
  vttCampaign: null,
  vttScenes: [],
  vttActiveSceneId: null,
  vttNpcs: [],
  vttPartyPassives: [],

  showToast: (text, tone = 'info') => {
    if (toastTimer) clearTimeout(toastTimer);
    const id = makeId('t');
    set({ toast: { id, text, tone } });
    toastTimer = setTimeout(() => {
      set((s) => (s.toast?.id === id ? { toast: null } : s));
    }, 2600);
  },

  clearToast: () => set({ toast: null }),

  bootstrap: async () => {
    try {
      const data = await localApi.bootstrap();
      const firstScriptId = data.scripts[0]?.id ?? null;
      set({
        hydrated: true,
        scripts: data.scripts,
        bindings: data.bindings,
        runtime: data.runtime,
        settings: data.settings,
        activeScriptId: firstScriptId,
        lastViewedScriptId: firstScriptId,
      });

      if (data.settings.autoConnect && data.settings.vttUrl) {
        void get().connectToVtt();
      }
    } catch (err) {
      console.error('Bootstrap failed:', err);
      set({ hydrated: true });
      get().showToast('读取本地数据失败，请检查服务是否正常运行', 'warn');
    }
  },

  flushPendingSave: async () => {
    if (scriptSaveTimer) {
      clearTimeout(scriptSaveTimer);
      scriptSaveTimer = null;
    }
    const target = pendingScriptToSave;
    if (!target) return;
    pendingScriptToSave = null;
    set({ saveState: 'saving' });
    try {
      const res = await localApi.saveScript(target);
      set((s) => ({
        saveState: pendingScriptToSave ? 'dirty' : 'saved',
        scripts: s.scripts.map((item) =>
          item.id === res.script.id ? { ...item, updatedAt: res.script.updatedAt } : item,
        ),
      }));
    } catch (err) {
      console.error('Save script failed:', err);
      set({ saveState: 'error' });
      get().showToast('保存台本失败，请稍后重试', 'warn');
    }
  },

  selectScript: (scriptId, opts) => {
    void get().flushPendingSave();
    const state = get();
    const prevId = state.activeScriptId;
    let nextFollow = state.followVtt;
    if (opts?.unfollowIfDifferentScene && scriptId && state.vttActiveSceneId) {
      const activeSceneIds = new Set(
        state.bindings.filter((b) => b.sceneId === state.vttActiveSceneId).map((b) => b.scriptId),
      );
      if (!activeSceneIds.has(scriptId)) {
        nextFollow = false;
      }
    }
    set({
      activeScriptId: scriptId,
      lastViewedScriptId: scriptId ?? prevId ?? state.lastViewedScriptId,
      followVtt: nextFollow,
      pendingSceneSwitch: null,
    });
  },

  setMode: (mode) => {
    if (mode === 'read') {
      void get().flushPendingSave();
    }
    set({ mode });
  },

  toggleFollowVtt: () => {
    const next = !get().followVtt;
    set({ followVtt: next });
    if (next) {
      get().jumpToVttActiveScene();
      get().showToast('已开启自动跟随 VTT 场景', 'success');
    } else {
      get().showToast('已锁定当前阅读视图（不再随 VTT 切场景跳转）', 'info');
    }
  },

  jumpToVttActiveScene: () => {
    void get().flushPendingSave();
    const state = get();
    const sceneId = state.vttActiveSceneId;
    if (!sceneId) return;
    const bound = getBindingsForScene(state.bindings, sceneId).filter((b) =>
      state.scripts.some((s) => s.id === b.scriptId),
    );
    const nextScriptId = bound[0]?.scriptId ?? null;
    set({
      activeScriptId: nextScriptId,
      lastViewedScriptId: nextScriptId ?? state.activeScriptId ?? state.lastViewedScriptId,
      followVtt: true,
      pendingSceneSwitch: null,
      mode: 'read',
    });
  },

  dismissPendingSceneSwitch: () => set({ pendingSceneSwitch: null }),

  toggleSectionCollapsed: (sectionId) =>
    set((s) => ({
      collapsedSectionIds: {
        ...s.collapsedSectionIds,
        [sectionId]: !s.collapsedSectionIds[sectionId],
      },
    })),

  setAllSectionsCollapsed: (collapsed) => {
    const active = get().scripts.find((s) => s.id === get().activeScriptId);
    if (!active) return;
    const next: Record<string, boolean> = { ...get().collapsedSectionIds };
    for (const sec of active.sections) {
      next[sec.id] = collapsed;
    }
    set({ collapsedSectionIds: next });
  },

  setLibraryOpen: (open) => set({ libraryOpen: open }),
  setBindingModalScriptId: (scriptId) => set({ bindingModalScriptId: scriptId }),
  setConnectionModalOpen: (open) => set({ connectionModalOpen: open }),
  setScratchpadOpen: (open) => set({ scratchpadOpen: open }),

  createScript: async ({ templateKey, title, bindToScene, enterEditMode = true }) => {
    await get().flushPendingSave();
    const draft = createScriptFromTemplate(templateKey, title);
    const { script } = await localApi.createScript(draft);

    let nextBindings = get().bindings;
    if (bindToScene) {
      const existingForScene = getBindingsForScene(nextBindings, bindToScene.sceneId);
      const isPrimary = bindToScene.isPrimary ?? existingForScene.length === 0;
      const newBinding: SceneBinding = {
        id: makeId('bind'),
        scriptId: script.id,
        campaignId: bindToScene.campaignId,
        sceneId: bindToScene.sceneId,
        sceneNameSnapshot: bindToScene.sceneName,
        isPrimary,
        sortOrder: existingForScene.length,
        createdAt: new Date().toISOString(),
      };
      nextBindings = nextBindings.map((b) =>
        isPrimary && b.sceneId === bindToScene.sceneId ? { ...b, isPrimary: false } : b,
      );
      nextBindings = [...nextBindings, newBinding];
      await localApi.saveBindings(nextBindings);
    }

    set((s) => ({
      scripts: [script, ...s.scripts],
      bindings: nextBindings,
      activeScriptId: script.id,
      lastViewedScriptId: script.id,
      mode: enterEditMode ? 'edit' : s.mode,
      pendingSceneSwitch: null,
    }));
    get().showToast(
      bindToScene ? `已新建台本并绑定到「${bindToScene.sceneName}」` : `已新建台本「${script.title}」`,
      'success',
    );
    return script;
  },

  duplicateScript: async (scriptId) => {
    await get().flushPendingSave();
    const src = get().scripts.find((s) => s.id === scriptId);
    if (!src) return null;
    const now = new Date().toISOString();
    const copy: ScriptDoc = {
      ...structuredClone(src),
      id: makeId('scr'),
      title: `${src.title} (副本)`,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    const { script } = await localApi.createScript(copy);
    set((s) => ({
      scripts: [script, ...s.scripts],
      activeScriptId: script.id,
      lastViewedScriptId: script.id,
    }));
    get().showToast(`已复制台本「${script.title}」`, 'success');
    return script;
  },

  updateScript: (scriptId, updater) => {
    const prev = get().scripts.find((s) => s.id === scriptId);
    if (!prev) return;
    const updated = {
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    };
    set((s) => ({
      saveState: 'dirty',
      scripts: s.scripts.map((item) => (item.id === scriptId ? updated : item)),
    }));
    pendingScriptToSave = updated;
    if (scriptSaveTimer) clearTimeout(scriptSaveTimer);
    scriptSaveTimer = setTimeout(() => {
      void get().flushPendingSave();
    }, 550);
  },

  deleteScript: async (scriptId) => {
    if (pendingScriptToSave?.id === scriptId) {
      pendingScriptToSave = null;
      if (scriptSaveTimer) {
        clearTimeout(scriptSaveTimer);
        scriptSaveTimer = null;
      }
    }
    const res = await localApi.deleteScript(scriptId);
    set((s) => {
      const remaining = s.scripts.filter((item) => item.id !== scriptId);
      const nextActive =
        s.activeScriptId === scriptId ? (remaining[0]?.id ?? null) : s.activeScriptId;
      return {
        scripts: remaining,
        bindings: res.bindings,
        activeScriptId: nextActive,
        lastViewedScriptId: nextActive,
      };
    });
    get().showToast('已删除台本', 'info');
  },

  toggleSceneBinding: async ({ scriptId, campaignId, sceneId, sceneNameSnapshot, isPrimary }) => {
    const current = get().bindings;
    const exists = current.find((b) => b.scriptId === scriptId && b.sceneId === sceneId);
    let next: SceneBinding[];
    if (exists) {
      next = current.filter((b) => b.id !== exists.id);
      // If we removed the primary binding, promote the next binding on that scene
      if (exists.isPrimary) {
        const firstRemaining = getBindingsForScene(next, sceneId)[0];
        if (firstRemaining) {
          next = next.map((b) => (b.id === firstRemaining.id ? { ...b, isPrimary: true } : b));
        }
      }
    } else {
      const sceneList = getBindingsForScene(current, sceneId);
      const shouldBePrimary = isPrimary ?? sceneList.length === 0;
      next = current.map((b) =>
        shouldBePrimary && b.sceneId === sceneId ? { ...b, isPrimary: false } : b,
      );
      next.push({
        id: makeId('bind'),
        scriptId,
        campaignId,
        sceneId,
        sceneNameSnapshot,
        isPrimary: shouldBePrimary,
        sortOrder: sceneList.length,
        createdAt: new Date().toISOString(),
      });
    }
    set({ bindings: next });
    await localApi.saveBindings(next);
  },

  setPrimaryBinding: async (sceneId, scriptId) => {
    const next = get().bindings.map((b) =>
      b.sceneId === sceneId ? { ...b, isPrimary: b.scriptId === scriptId } : b,
    );
    set({ bindings: next });
    await localApi.saveBindings(next);
  },

  removeBindingById: async (bindingId) => {
    const current = get().bindings;
    const target = current.find((b) => b.id === bindingId);
    let next = current.filter((b) => b.id !== bindingId);
    if (target?.isPrimary) {
      const firstRemaining = getBindingsForScene(next, target.sceneId)[0];
      if (firstRemaining) {
        next = next.map((b) => (b.id === firstRemaining.id ? { ...b, isPrimary: true } : b));
      }
    }
    set({ bindings: next });
    await localApi.saveBindings(next);
  },

  bindExistingScriptToActiveScene: async (scriptId) => {
    const state = get();
    const scene = state.vttScenes.find((sc) => sc.id === state.vttActiveSceneId);
    if (!scene) return;
    await get().toggleSceneBinding({
      scriptId,
      campaignId: scene.campaignId,
      sceneId: scene.id,
      sceneNameSnapshot: scene.name,
      isPrimary: getBindingsForScene(state.bindings, scene.id).length === 0,
    });
    set({ activeScriptId: scriptId, lastViewedScriptId: scriptId });
    get().showToast(`已绑定并打开当前场景台本`, 'success');
  },

  toggleItemChecked: (itemId) => {
    set((s) => {
      const checked = { ...s.runtime.checkedItemIds };
      if (checked[itemId]) {
        delete checked[itemId];
      } else {
        checked[itemId] = true;
      }
      return {
        runtime: { ...s.runtime, checkedItemIds: checked },
      };
    });
    scheduleRuntimePersist(get);
  },

  cycleEventState: (eventId, explicit) => {
    const order: EventStatus[] = ['idle', 'active', 'done', 'skipped'];
    set((s) => {
      const cur = s.runtime.eventStates[eventId] ?? 'idle';
      const nextStatus = explicit ?? order[(order.indexOf(cur) + 1) % order.length];
      const nextStates = { ...s.runtime.eventStates };
      if (nextStatus === 'idle') {
        delete nextStates[eventId];
      } else {
        nextStates[eventId] = nextStatus;
      }
      return {
        runtime: { ...s.runtime, eventStates: nextStates },
      };
    });
    scheduleRuntimePersist(get);
  },

  resetScriptRuntime: (scriptId) => {
    const script = get().scripts.find((s) => s.id === scriptId);
    if (!script) return;
    const itemIds = new Set<string>();
    const eventIds = new Set<string>();
    for (const sec of script.sections) {
      if (sec.type === 'read-aloud') sec.items.forEach((i) => itemIds.add(i.id));
      if (sec.type === 'dialogue') sec.groups.forEach((g) => g.lines.forEach((l) => itemIds.add(l.id)));
      if (sec.type === 'secrets-clues') sec.items.forEach((i) => itemIds.add(i.id));
      if (sec.type === 'event-logic') sec.events.forEach((e) => eventIds.add(e.id));
    }
    set((s) => {
      const checked = { ...s.runtime.checkedItemIds };
      const events = { ...s.runtime.eventStates };
      itemIds.forEach((id) => delete checked[id]);
      eventIds.forEach((id) => delete events[id]);
      return {
        runtime: { ...s.runtime, checkedItemIds: checked, eventStates: events },
      };
    });
    scheduleRuntimePersist(get);
    get().showToast('已重置本台本的「已读 / 触发」勾选进度', 'info');
  },

  addScratchpadNote: (text) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    const state = get();
    const activeScene = state.vttScenes.find((sc) => sc.id === state.vttActiveSceneId);
    const note = {
      id: makeId('note'),
      text: cleaned,
      sceneName: activeScene?.name,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({
      runtime: {
        ...s.runtime,
        scratchpad: [note, ...s.runtime.scratchpad],
      },
    }));
    scheduleRuntimePersist(get);
  },

  deleteScratchpadNote: (noteId) => {
    set((s) => ({
      runtime: {
        ...s.runtime,
        scratchpad: s.runtime.scratchpad.filter((n) => n.id !== noteId),
      },
    }));
    scheduleRuntimePersist(get);
  },

  clearScratchpad: () => {
    set((s) => ({
      runtime: { ...s.runtime, scratchpad: [] },
    }));
    scheduleRuntimePersist(get);
    get().showToast('已清空临场速记', 'info');
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    try {
      await localApi.saveSettings(patch);
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  },

  setFontScale: (fontScale) => {
    void get().updateSettings({ fontScale });
  },

  setLayoutMode: (layoutMode) => {
    void get().updateSettings({ layoutMode });
  },

  connectToVtt: async (override) => {
    const merged = { ...get().settings, ...(override ?? {}) };
    if (override) {
      await get().updateSettings(override);
    }

    let campaignId = merged.campaignId;
    if (!campaignId) {
      // Auto-pick first available campaign if none saved yet
      try {
        set({ vttStatus: 'connecting', vttError: null });
        const list = await fetchVttCampaigns(merged.vttUrl);
        if (list.length === 0) {
          set({ vttStatus: 'error', vttError: 'VTT 中暂无战役' });
          return;
        }
        campaignId = list[0].id;
        await get().updateSettings({ campaignId });
      } catch (err) {
        set({
          vttStatus: 'disconnected',
          vttError: err instanceof Error ? err.message : 'VTT 未运行（当前为离线备团模式）',
        });
        return;
      }
    }

    vttAdapter.connect(
      {
        vttUrl: merged.vttUrl,
        campaignId,
        dmPasscode: merged.dmPasscode,
        nickname: merged.nickname,
      },
      {
        onStatusChange: (status, error) => {
          set({ vttStatus: status, vttError: error ?? null });
        },
        onSnapshot: ({ campaign, scenes, activeSceneId, npcs, partyPassives }) => {
          // Keep binding sceneNameSnapshot synced with latest VTT scene names
          const sceneMap = new Map(scenes.map((sc) => [sc.id, sc.name]));
          let bindingsChanged = false;
          const syncedBindings = get().bindings.map((b) => {
            const liveName = sceneMap.get(b.sceneId);
            if (liveName && liveName !== b.sceneNameSnapshot) {
              bindingsChanged = true;
              return { ...b, sceneNameSnapshot: liveName };
            }
            return b;
          });
          if (bindingsChanged) {
            void localApi.saveBindings(syncedBindings);
          }

          set({
            vttCampaign: campaign,
            vttScenes: scenes,
            vttActiveSceneId: activeSceneId,
            vttNpcs: npcs,
            vttPartyPassives: partyPassives,
            bindings: syncedBindings,
          });

          // Initial auto-follow onto live scene if in read mode
          const st = get();
          if (st.followVtt && st.mode === 'read' && activeSceneId) {
            const bound = getBindingsForScene(syncedBindings, activeSceneId).filter((b) =>
              st.scripts.some((sc) => sc.id === b.scriptId),
            );
            if (bound.length > 0) {
              set({ activeScriptId: bound[0].scriptId, lastViewedScriptId: bound[0].scriptId });
            }
          }
        },
        onActiveSceneChanged: (sceneId) => {
          const st = get();
          const sceneName = st.vttScenes.find((sc) => sc.id === sceneId)?.name || sceneId;
          set({ vttActiveSceneId: sceneId });

          // If editing or locked (unfollowed), show non-intrusive banner instead of interrupting DM!
          if (!st.followVtt || st.mode === 'edit') {
            set({ pendingSceneSwitch: { sceneId, sceneName } });
            return;
          }

          const bound = getBindingsForScene(st.bindings, sceneId).filter((b) =>
            st.scripts.some((sc) => sc.id === b.scriptId),
          );
          const nextScriptId = bound[0]?.scriptId ?? null;
          set({
            activeScriptId: nextScriptId,
            lastViewedScriptId: nextScriptId ?? st.activeScriptId ?? st.lastViewedScriptId,
            pendingSceneSwitch: null,
          });
          get().showToast(`已跟随场景：${sceneName}`, 'info');
        },
        onSceneUpserted: (scene) => {
          set((s) => {
            const exists = s.vttScenes.some((sc) => sc.id === scene.id);
            const nextScenes = exists
              ? s.vttScenes.map((sc) => (sc.id === scene.id ? scene : sc))
              : [...s.vttScenes, scene];
            // Sync binding snapshot name if renamed
            let changed = false;
            const nextBindings = s.bindings.map((b) => {
              if (b.sceneId === scene.id && b.sceneNameSnapshot !== scene.name) {
                changed = true;
                return { ...b, sceneNameSnapshot: scene.name };
              }
              return b;
            });
            if (changed) void localApi.saveBindings(nextBindings);
            return { vttScenes: nextScenes, bindings: nextBindings };
          });
        },
        onNpcUpserted: (npc) => {
          set((s) => {
            const exists = s.vttNpcs.some((n) => n.id === npc.id);
            return {
              vttNpcs: exists
                ? s.vttNpcs.map((n) => (n.id === npc.id ? npc : n))
                : [...s.vttNpcs, npc],
            };
          });
        },
        onNpcDeleted: (npcId) => {
          set((s) => ({ vttNpcs: s.vttNpcs.filter((n) => n.id !== npcId) }));
        },
        onActorUpserted: (passive) => {
          set((s) => {
            const exists = s.vttPartyPassives.some((p) => p.id === passive.id);
            return {
              vttPartyPassives: exists
                ? s.vttPartyPassives.map((p) => (p.id === passive.id ? passive : p))
                : [...s.vttPartyPassives, passive],
            };
          });
        },
        onActorDeleted: (actorId) => {
          set((s) => ({
            vttPartyPassives: s.vttPartyPassives.filter((p) => p.id !== actorId),
          }));
        },
      },
    );
  },

  disconnectVtt: () => {
    vttAdapter.disconnect();
    set({
      vttStatus: 'disconnected',
      vttError: null,
      vttCampaign: null,
      vttScenes: [],
      vttActiveSceneId: null,
      vttNpcs: [],
      vttPartyPassives: [],
      pendingSceneSwitch: null,
    });
  },

  importBackupData: async (bundle) => {
    const res = await localApi.importBackup(bundle);
    set((s) => ({
      scripts: res.scripts,
      bindings: res.bindings,
      activeScriptId: s.activeScriptId ?? res.scripts[0]?.id ?? null,
    }));
    get().showToast(`已导入 ${res.importedCount} 份台本`, 'success');
    return res.importedCount;
  },
}));
