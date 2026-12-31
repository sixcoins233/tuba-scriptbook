export type ScriptCategory = 'scene' | 'shared' | 'npc' | 'chapter' | 'misc';

export const SCRIPT_CATEGORY_LABELS: Record<ScriptCategory, string> = {
  scene: '场景专属',
  shared: '跨场景共享',
  npc: 'NPC 专集',
  chapter: '章节草稿',
  misc: '通用备忘',
};

export type SectionType =
  | 'read-aloud'
  | 'dialogue'
  | 'event-logic'
  | 'secrets-clues'
  | 'encounter'
  | 'free-notes';

export interface SectionMeta {
  type: SectionType;
  label: string;
  shortLabel: string;
  description: string;
  columnHint: 'left' | 'right';
}

export const SECTION_CATALOG: readonly SectionMeta[] = [
  {
    type: 'read-aloud',
    label: '场景描写 / 朗读框',
    shortLabel: '描写',
    description: '直接念给玩家听的方框文本、感官氛围与 BGM 提醒',
    columnHint: 'left',
  },
  {
    type: 'dialogue',
    label: '角色台词',
    shortLabel: '台词',
    description: '按 NPC 分组的演绎提示、情绪标签与可触发对话卡',
    columnHint: 'left',
  },
  {
    type: 'event-logic',
    label: '事件逻辑与分支',
    shortLabel: '逻辑',
    description: 'WHEN/IF 触发条件 → 检定 DC → 成功/失败/额外分支与跳转',
    columnHint: 'right',
  },
  {
    type: 'secrets-clues',
    label: '秘密与线索池',
    shortLabel: '线索',
    description: '随时可抛给玩家的关键情报与来源建议，支持已揭露勾选',
    columnHint: 'right',
  },
  {
    type: 'encounter',
    label: '遭遇与场面速查',
    shortLabel: '遭遇',
    description: '敌方伏兵提醒、怪物战术 AI、逃跑条件与环境机关 DC',
    columnHint: 'right',
  },
  {
    type: 'free-notes',
    label: '自由笔记',
    shortLabel: '笔记',
    description: '自由排版文本，支持 **加粗**、==高亮==、列表等轻量格式',
    columnHint: 'right',
  },
] as const;

// ==================== 6 Section Schemas ====================

export interface ReadAloudItem {
  id: string;
  cue: string;
  text: string;
  atmosphere: string[];
  dmNote?: string;
}

export interface ReadAloudSection {
  id: string;
  type: 'read-aloud';
  title: string;
  items: ReadAloudItem[];
}

export interface DialogueLine {
  id: string;
  topic: string;
  emotion?: string;
  text: string;
  note?: string;
}

export interface DialogueGroup {
  id: string;
  speaker: string;
  role?: string;
  voiceCue?: string;
  lines: DialogueLine[];
}

export interface DialogueSection {
  id: string;
  type: 'dialogue';
  title: string;
  groups: DialogueGroup[];
}

export interface EventBranch {
  id: string;
  condition: string;
  outcome: string;
}

export interface EventLogicItem {
  id: string;
  title: string;
  trigger: string;
  check?: string;
  onSuccess?: string;
  onFailure?: string;
  extraBranches: EventBranch[];
  linkedScriptId?: string | null;
}

export interface EventLogicSection {
  id: string;
  type: 'event-logic';
  title: string;
  events: EventLogicItem[];
}

export interface SecretClueItem {
  id: string;
  text: string;
  sourceHint?: string;
}

export interface SecretsCluesSection {
  id: string;
  type: 'secrets-clues';
  title: string;
  items: SecretClueItem[];
}

export interface EncounterDcItem {
  id: string;
  label: string;
  value: string;
}

export interface EncounterSection {
  id: string;
  type: 'encounter';
  title: string;
  roster: string;
  tactics: string;
  dcs: EncounterDcItem[];
}

export interface FreeNotesSection {
  id: string;
  type: 'free-notes';
  title: string;
  markdown: string;
}

export type ScriptSection =
  | ReadAloudSection
  | DialogueSection
  | EventLogicSection
  | SecretsCluesSection
  | EncounterSection
  | FreeNotesSection;

export interface ScriptDoc {
  id: string;
  title: string;
  summary: string;
  category: ScriptCategory;
  tags: string[];
  pinned?: boolean;
  sections: ScriptSection[];
  createdAt: string;
  updatedAt: string;
}

// ==================== Many-to-Many Scene Bindings ====================

export interface SceneBinding {
  id: string;
  scriptId: string;
  campaignId: string;
  sceneId: string;
  sceneNameSnapshot: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
}

// ==================== Runtime Session Progress ====================

export type EventStatus = 'idle' | 'active' | 'done' | 'skipped';

export interface ScratchpadNote {
  id: string;
  text: string;
  sceneName?: string;
  createdAt: string;
}

export interface RuntimeState {
  checkedItemIds: Record<string, boolean>;
  eventStates: Record<string, EventStatus>;
  scratchpad: ScratchpadNote[];
  updatedAt: string;
}

// ==================== Settings & VTT Read-Only Context ====================

export type FontScale = 'sm' | 'md' | 'lg' | 'xl';
export type LayoutMode = 'auto' | 'single' | 'dual';

export interface AppSettings {
  vttUrl: string;
  campaignId: string;
  dmPasscode: string;
  nickname: string;
  autoConnect: boolean;
  fontScale: FontScale;
  layoutMode: LayoutMode;
  showPassiveBar: boolean;
}

export interface VttCampaignSummary {
  id: string;
  name: string;
  edition?: string;
  description?: string;
  activeSceneId?: string | null;
}

export interface VttSceneSummary {
  id: string;
  campaignId: string;
  name: string;
  mode?: 'tactical' | 'theater';
  backgroundUrl?: string | null;
}

export interface VttNpcSummary {
  id: string;
  name: string;
  title: string;
  faction: string;
}

export interface VttPartyPassive {
  id: string;
  name: string;
  playerName: string;
  passivePerception: number;
  passiveInvestigation: number;
  passiveInsight: number;
}

export type VttConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
