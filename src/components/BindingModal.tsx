import { Check, Globe, Link2, MapPin, Star, Trash2, WifiOff, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function BindingModal() {
  const scriptId = useAppStore((s) => s.bindingModalScriptId);
  const setBindingModalScriptId = useAppStore((s) => s.setBindingModalScriptId);
  const scripts = useAppStore((s) => s.scripts);
  const bindings = useAppStore((s) => s.bindings);
  const toggleSceneBinding = useAppStore((s) => s.toggleSceneBinding);
  const setPrimaryBinding = useAppStore((s) => s.setPrimaryBinding);
  const removeBindingById = useAppStore((s) => s.removeBindingById);
  const setConnectionModalOpen = useAppStore((s) => s.setConnectionModalOpen);

  const vttStatus = useAppStore((s) => s.vttStatus);
  const vttCampaign = useAppStore((s) => s.vttCampaign);
  const vttScenes = useAppStore((s) => s.vttScenes);
  const vttActiveSceneId = useAppStore((s) => s.vttActiveSceneId);

  if (!scriptId) return null;
  const script = scripts.find((s) => s.id === scriptId);
  if (!script) return null;

  const myBindings = bindings.filter((b) => b.scriptId === script.id);
  const liveSceneIds = new Set(vttScenes.map((sc) => sc.id));
  const extraOrStaleBindings = myBindings.filter((b) => !liveSceneIds.has(b.sceneId));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onClick={() => setBindingModalScriptId(null)}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#121622] border border-stone-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-amber-200 flex items-center gap-1.5">
              <Link2 className="w-4 h-4" />
              场景绑定管理（支持跨多场景共享）
            </h3>
            <p className="text-xs text-stone-400 truncate mt-0.5">当前台本：{script.title}</p>
          </div>
          <button
            type="button"
            onClick={() => setBindingModalScriptId(null)}
            className="p-1 rounded text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {vttStatus === 'connected' && vttScenes.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-stone-400">
                <span>
                  VTT 战役「<strong className="text-stone-200">{vttCampaign?.name}</strong>」的全部场景：
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Globe className="w-3 h-3" />
                  可多选共享
                </span>
              </div>

              <div className="space-y-1.5">
                {vttScenes.map((scene) => {
                  const binding = myBindings.find((b) => b.sceneId === scene.id);
                  const isBound = Boolean(binding);
                  const isLive = scene.id === vttActiveSceneId;

                  return (
                    <div
                      key={scene.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                        isBound
                          ? 'bg-amber-500/12 border-amber-500/45'
                          : 'bg-[#0c0f18] border-stone-800 hover:border-stone-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          void toggleSceneBinding({
                            scriptId: script.id,
                            campaignId: scene.campaignId,
                            sceneId: scene.id,
                            sceneNameSnapshot: scene.name,
                          })
                        }
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 shrink-0 rounded flex items-center justify-center border ${
                            isBound
                              ? 'bg-amber-500 border-amber-400 text-stone-950'
                              : 'bg-[#090c13] border-stone-600'
                          }`}
                        >
                          {isBound && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-medium text-stone-100 truncate">
                              {scene.name}
                            </span>
                            {isLive && (
                              <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                当前场景
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            {scene.mode === 'theater' ? '剧场探索' : '战术网格'}
                          </div>
                        </div>
                      </button>

                      {isBound && binding && (
                        <button
                          type="button"
                          onClick={() => void setPrimaryBinding(scene.id, script.id)}
                          className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                            binding.isPrimary
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                              : 'bg-stone-900 text-stone-400 border-stone-700 hover:text-amber-200'
                          }`}
                          title="设为该场景默认优先展示的主台本"
                        >
                          <Star
                            className={`w-3 h-3 ${binding.isPrimary ? 'fill-amber-300 text-amber-300' : ''}`}
                          />
                          <span>{binding.isPrimary ? '默认主本' : '设为主本'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-800 bg-[#0c0f17] p-4 text-center space-y-2.5">
              <WifiOff className="w-7 h-7 text-stone-500 mx-auto" />
              <p className="text-sm text-stone-300">尚未连接到 TubaTable VTT</p>
              <p className="text-xs text-stone-500">
                你可以先继续离线编写台本；连上 VTT 后会自动读取全部场景并支持一键多选绑定。
              </p>
              <button
                type="button"
                onClick={() => {
                  setBindingModalScriptId(null);
                  setConnectionModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500/30 text-xs font-medium cursor-pointer"
              >
                去配置 VTT 连接
              </button>
            </div>
          )}

          {/* Other / Offline / Stale Bindings */}
          {extraOrStaleBindings.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-stone-800">
              <div className="text-xs text-stone-400">
                {vttStatus === 'connected'
                  ? '其他战役 / 已移除场景的历史绑定：'
                  : '已保存的场景绑定（离线快照）：'}
              </div>
              {extraOrStaleBindings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e16] border border-stone-800 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span className="text-stone-200 truncate">{b.sceneNameSnapshot}</span>
                    {b.isPrimary && (
                      <span className="text-[10px] text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded">
                        主本
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeBindingById(b.id)}
                    className="p-1 text-stone-500 hover:text-rose-400 cursor-pointer"
                    title="解除绑定"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-stone-800 bg-[#0d1019] flex items-center justify-between text-xs text-stone-400">
          <span>当前已绑定 {myBindings.length} 个场景</span>
          <button
            type="button"
            onClick={() => setBindingModalScriptId(null)}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
