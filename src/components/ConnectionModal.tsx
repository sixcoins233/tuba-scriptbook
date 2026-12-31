import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Plug,
  RefreshCw,
  Unplug,
  Upload,
  X,
} from 'lucide-react';
import type { VttCampaignSummary } from '../types';
import { fetchVttCampaigns } from '../lib/vttAdapter';
import { useAppStore } from '../store/useAppStore';

export function ConnectionModal() {
  const open = useAppStore((s) => s.connectionModalOpen);
  const setOpen = useAppStore((s) => s.setConnectionModalOpen);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const vttStatus = useAppStore((s) => s.vttStatus);
  const vttError = useAppStore((s) => s.vttError);
  const vttCampaign = useAppStore((s) => s.vttCampaign);
  const vttScenes = useAppStore((s) => s.vttScenes);
  const connectToVtt = useAppStore((s) => s.connectToVtt);
  const disconnectVtt = useAppStore((s) => s.disconnectVtt);
  const importBackupData = useAppStore((s) => s.importBackupData);
  const showToast = useAppStore((s) => s.showToast);

  const [vttUrl, setVttUrl] = useState(settings.vttUrl);
  const [campaignId, setCampaignId] = useState(settings.campaignId);
  const [dmPasscode, setDmPasscode] = useState(settings.dmPasscode);
  const [nickname, setNickname] = useState(settings.nickname);
  const [autoConnect, setAutoConnect] = useState(settings.autoConnect);

  const [campaigns, setCampaigns] = useState<VttCampaignSummary[]>([]);
  const [fetchingList, setFetchingList] = useState(false);
  const [fetchErr, setFetchErr] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setVttUrl(settings.vttUrl);
    setCampaignId(settings.campaignId);
    setDmPasscode(settings.dmPasscode);
    setNickname(settings.nickname);
    setAutoConnect(settings.autoConnect);
    void handleFetchCampaigns(settings.vttUrl, settings.campaignId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleFetchCampaigns = async (urlOverride?: string, preferredId?: string) => {
    const targetUrl = urlOverride ?? vttUrl;
    setFetchingList(true);
    setFetchErr(null);
    try {
      const list = await fetchVttCampaigns(targetUrl);
      setCampaigns(list);
      const keepId = preferredId ?? campaignId;
      if (list.length > 0 && !list.some((c) => c.id === keepId)) {
        setCampaignId(list[0].id);
      }
    } catch (err) {
      setFetchErr(err instanceof Error ? err.message : '拉取战役列表失败');
      setCampaigns([]);
    } finally {
      setFetchingList(false);
    }
  };

  const handleConnect = async () => {
    await updateSettings({ autoConnect });
    await connectToVtt({
      vttUrl: vttUrl.trim() || 'http://localhost:3001',
      campaignId,
      dmPasscode,
      nickname: nickname.trim() || 'DM台本副屏',
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importBackupData(parsed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入备份失败', 'warn');
    } finally {
      e.target.value = '';
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#121622] border border-stone-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800">
          <h3 className="font-semibold text-sm text-amber-200 flex items-center gap-2">
            <Plug className="w-4 h-4" />
            连接 TubaTable VTT（只读场景同步）
          </h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          {/* Live Status Banner */}
          <div
            className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
              vttStatus === 'connected'
                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-200'
                : vttStatus === 'connecting'
                  ? 'bg-amber-500/12 border-amber-500/40 text-amber-200'
                  : vttStatus === 'error'
                    ? 'bg-rose-500/12 border-rose-500/40 text-rose-200'
                    : 'bg-[#0b0e16] border-stone-800 text-stone-400'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {vttStatus === 'connected' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : vttStatus === 'connecting' ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-amber-400" />
              ) : null}
              <span className="truncate">
                {vttStatus === 'connected'
                  ? `已连接「${vttCampaign?.name ?? ''}」（共 ${vttScenes.length} 个场景）`
                  : vttError || '未连接（离线备团模式，所有台本仍可自由读写）'}
              </span>
            </div>

            {vttStatus === 'connected' && (
              <button
                type="button"
                onClick={disconnectVtt}
                className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-stone-900/80 text-stone-300 hover:text-rose-300 border border-stone-700 cursor-pointer"
              >
                <Unplug className="w-3 h-3" />
                断开
              </button>
            )}
          </div>

          {/* VTT URL */}
          <div className="space-y-1">
            <label className="block text-stone-300 font-medium">TubaTable VTT 地址</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={vttUrl}
                onChange={(e) => setVttUrl(e.target.value)}
                placeholder="http://localhost:3001"
                className="flex-1 rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
              />
              <button
                type="button"
                onClick={() => void handleFetchCampaigns()}
                disabled={fetchingList}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fetchingList ? 'animate-spin' : ''}`} />
                拉取战役
              </button>
            </div>
            {fetchErr && <p className="text-[11px] text-rose-400">{fetchErr}</p>}
          </div>

          {/* Campaign Select */}
          <div className="space-y-1">
            <label className="block text-stone-300 font-medium">选择战役</label>
            {campaigns.length > 0 ? (
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.id})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                placeholder="点击右上「拉取战役」自动选择，或手填战役 ID"
                className="w-full rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
              />
            )}
          </div>

          {/* Passcode & Nickname */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-stone-300 font-medium">DM 密钥</label>
              <input
                type="password"
                value={dmPasscode}
                onChange={(e) => setDmPasscode(e.target.value)}
                placeholder="默认 dm2024"
                className="w-full rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-stone-300 font-medium">连接显示名</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="DM台本副屏"
                className="w-full rounded-lg bg-[#0a0d14] border border-stone-700 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500/70"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoConnect}
              onChange={(e) => setAutoConnect(e.target.checked)}
              className="accent-amber-500"
            />
            <span>每次打开台词本时自动连接 VTT 同步场景</span>
          </label>

          <p className="text-[11px] text-stone-500 leading-relaxed">
            说明：台词本与 VTT 完全解耦，仅以只读方式订阅场景切换、NPC 名字与 PC 被动速查，绝不修改 VTT
            内的地图、角色或数据库。
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-lg text-stone-300 hover:bg-stone-800 cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={() => void handleConnect()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
            >
              保存并连接 VTT
            </button>
          </div>

          {/* Local Backup Utilities */}
          <div className="pt-3 border-t border-stone-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-stone-500">本地数据备份（data/ 文件夹）</span>
            <div className="flex items-center gap-2">
              <a
                href="/api/backup/export"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700"
              >
                <Download className="w-3.5 h-3.5" />
                导出 JSON 备份
              </a>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                恢复备份
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
