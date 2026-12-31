import { io, type Socket } from 'socket.io-client';
import type {
  VttCampaignSummary,
  VttConnectionStatus,
  VttNpcSummary,
  VttPartyPassive,
  VttSceneSummary,
} from '../types';
import { normalizeBaseUrl } from './utils';

interface RawActor {
  id: string;
  type?: string;
  name: string;
  playerName?: string;
  passivePerception?: number;
  passiveInvestigation?: number;
  passiveInsight?: number;
}

interface RawNpc {
  id: string;
  name: string;
  title?: string;
  faction?: string;
}

interface RawScene {
  id: string;
  campaignId: string;
  name: string;
  mode?: 'tactical' | 'theater';
  backgroundUrl?: string | null;
}

interface RawSnapshot {
  campaign: VttCampaignSummary;
  scenes: RawScene[];
  activeSceneId: string | null;
  npcs?: RawNpc[];
  actors?: RawActor[];
}

export interface VttAdapterCallbacks {
  onStatusChange: (status: VttConnectionStatus, error?: string | null) => void;
  onSnapshot: (data: {
    campaign: VttCampaignSummary;
    scenes: VttSceneSummary[];
    activeSceneId: string | null;
    npcs: VttNpcSummary[];
    partyPassives: VttPartyPassive[];
  }) => void;
  onActiveSceneChanged: (sceneId: string) => void;
  onSceneUpserted: (scene: VttSceneSummary) => void;
  onNpcUpserted: (npc: VttNpcSummary) => void;
  onNpcDeleted: (npcId: string) => void;
  onActorUpserted: (passive: VttPartyPassive) => void;
  onActorDeleted: (actorId: string) => void;
}

function toSceneSummary(raw: RawScene): VttSceneSummary {
  return {
    id: raw.id,
    campaignId: raw.campaignId,
    name: raw.name,
    mode: raw.mode,
    backgroundUrl: raw.backgroundUrl ?? null,
  };
}

function toNpcSummary(raw: RawNpc): VttNpcSummary {
  return {
    id: raw.id,
    name: raw.name,
    title: raw.title ?? '',
    faction: raw.faction ?? '',
  };
}

function toPartyPassive(raw: RawActor): VttPartyPassive | null {
  if (raw.type && raw.type !== 'pc') return null;
  return {
    id: raw.id,
    name: raw.name,
    playerName: raw.playerName ?? '',
    passivePerception: Number(raw.passivePerception ?? 10),
    passiveInvestigation: Number(raw.passiveInvestigation ?? 10),
    passiveInsight: Number(raw.passiveInsight ?? 10),
  };
}

export async function fetchVttCampaigns(vttUrl: string): Promise<VttCampaignSummary[]> {
  const base = normalizeBaseUrl(vttUrl);
  if (!base) throw new Error('请先输入 TubaTable 服务地址');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${base}/api/campaigns`, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`连接 VTT 失败（HTTP ${res.status}）`);
    }
    const json = (await res.json()) as { campaigns?: VttCampaignSummary[] };
    return Array.isArray(json.campaigns) ? json.campaigns : [];
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('连接超时：请确认 TubaTable VTT 已启动且地址正确');
    }
    throw err instanceof Error ? err : new Error('无法连接到 TubaTable VTT');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Decoupled, strictly read-only scene source adapter for TubaTable VTT.
 * Uses only existing Socket.IO room:join + passive listeners; never mutates VTT state.
 */
export class TubaTableSceneAdapter {
  private socket: Socket | null = null;
  private activeConfig: {
    vttUrl: string;
    campaignId: string;
    dmPasscode: string;
    nickname: string;
  } | null = null;

  connect(
    params: {
      vttUrl: string;
      campaignId: string;
      dmPasscode: string;
      nickname: string;
    },
    callbacks: VttAdapterCallbacks,
  ): void {
    this.disconnect();
    const base = normalizeBaseUrl(params.vttUrl);
    if (!base || !params.campaignId) {
      callbacks.onStatusChange('error', '请先选择要连接的 VTT 战役');
      return;
    }

    this.activeConfig = { ...params, vttUrl: base };
    callbacks.onStatusChange('connecting', null);

    const socket = io(base, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 6000,
      timeout: 8000,
    });
    this.socket = socket;

    const performJoin = () => {
      if (!this.activeConfig) return;
      socket.emit(
        'room:join',
        {
          campaignId: this.activeConfig.campaignId,
          nickname: this.activeConfig.nickname.trim() || 'DM台本副屏',
          role: 'dm',
          dmPasscode: this.activeConfig.dmPasscode,
        },
        (ack: { ok: boolean; error?: string; snapshot?: RawSnapshot }) => {
          if (!ack?.ok || !ack.snapshot) {
            callbacks.onStatusChange('error', ack?.error || 'DM 密钥验证失败或战役不存在');
            return;
          }
          const snap = ack.snapshot;
          callbacks.onStatusChange('connected', null);
          callbacks.onSnapshot({
            campaign: snap.campaign,
            scenes: (snap.scenes ?? []).map(toSceneSummary),
            activeSceneId: snap.activeSceneId ?? snap.scenes?.[0]?.id ?? null,
            npcs: (snap.npcs ?? []).map(toNpcSummary),
            partyPassives: (snap.actors ?? [])
              .map(toPartyPassive)
              .filter((x): x is VttPartyPassive => Boolean(x)),
          });
        },
      );
    };

    socket.on('connect', () => {
      performJoin();
    });

    socket.on('connect_error', (err) => {
      callbacks.onStatusChange(
        'error',
        `无法连接到 ${base}（${err?.message || '请检查 VTT 是否已启动'}）`,
      );
    });

    socket.on('disconnect', (reason) => {
      if (reason === 'io client disconnect') {
        callbacks.onStatusChange('disconnected', null);
      } else {
        callbacks.onStatusChange('connecting', '与 VTT 断开，正在自动重连…');
      }
    });

    socket.on('scene:activeChanged', (payload: { activeSceneId?: string }) => {
      if (payload?.activeSceneId) {
        callbacks.onActiveSceneChanged(payload.activeSceneId);
      }
    });

    socket.on('scene:created', (scene: RawScene) => {
      if (scene?.id) callbacks.onSceneUpserted(toSceneSummary(scene));
    });

    socket.on('scene:updated', (scene: RawScene) => {
      if (scene?.id) callbacks.onSceneUpserted(toSceneSummary(scene));
    });

    socket.on('npc:upserted', (npc: RawNpc) => {
      if (npc?.id) callbacks.onNpcUpserted(toNpcSummary(npc));
    });

    socket.on('npc:deleted', (npcId: string) => {
      if (npcId) callbacks.onNpcDeleted(npcId);
    });

    socket.on('actor:created', (actor: RawActor) => {
      const p = toPartyPassive(actor);
      if (p) callbacks.onActorUpserted(p);
    });

    socket.on('actor:updated', (actor: RawActor) => {
      const p = toPartyPassive(actor);
      if (p) callbacks.onActorUpserted(p);
    });

    socket.on('actor:deleted', (actorId: string) => {
      if (actorId) callbacks.onActorDeleted(actorId);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.activeConfig = null;
  }
}

export const vttAdapter = new TubaTableSceneAdapter();
