import type {
  DialogueGroup,
  DialogueLine,
  EventLogicItem,
  ReadAloudItem,
  ScriptCategory,
  ScriptDoc,
  ScriptSection,
  SecretClueItem,
  SectionType,
} from '../types';
import { makeId } from './utils';

export const EMOTION_PRESETS = [
  '平静',
  '警惕',
  '热情',
  '慌张',
  '嘲讽',
  '愤怒',
  '悲伤',
  '神秘',
  '虚弱',
] as const;

export const ATMOSPHERE_PRESETS = [
  '💡 微光',
  '🌙 幽暗',
  '☀️ 明亮',
  '🔊 嘈杂',
  '🤫 寂静',
  '🌧️ 雨夜',
  '🔥 温暖火光',
  '🎵 建议切换BGM',
] as const;

export function createReadAloudItem(): ReadAloudItem {
  return {
    id: makeId('ra'),
    cue: '进入场景',
    text: '',
    atmosphere: [],
    dmNote: '',
  };
}

export function createDialogueLine(): DialogueLine {
  return {
    id: makeId('ln'),
    topic: '开场 / 常见提问',
    emotion: '平静',
    text: '',
    note: '',
  };
}

export function createDialogueGroup(speaker = '新角色'): DialogueGroup {
  return {
    id: makeId('npc'),
    speaker,
    role: '',
    voiceCue: '',
    lines: [createDialogueLine()],
  };
}

export function createEventLogicItem(): EventLogicItem {
  return {
    id: makeId('ev'),
    title: '新事件节点',
    trigger: '',
    check: '',
    onSuccess: '',
    onFailure: '',
    extraBranches: [],
    linkedScriptId: null,
  };
}

export function createSecretClueItem(): SecretClueItem {
  return {
    id: makeId('cl'),
    text: '',
    sourceHint: '',
  };
}

export function createEmptySection(type: SectionType): ScriptSection {
  switch (type) {
    case 'read-aloud':
      return {
        id: makeId('sec'),
        type: 'read-aloud',
        title: '场景描写与朗读',
        items: [createReadAloudItem()],
      };
    case 'dialogue':
      return {
        id: makeId('sec'),
        type: 'dialogue',
        title: '角色台词',
        groups: [createDialogueGroup('NPC 名称')],
      };
    case 'event-logic':
      return {
        id: makeId('sec'),
        type: 'event-logic',
        title: '事件逻辑与分支',
        events: [createEventLogicItem()],
      };
    case 'secrets-clues':
      return {
        id: makeId('sec'),
        type: 'secrets-clues',
        title: '秘密与线索池',
        items: [createSecretClueItem()],
      };
    case 'encounter':
      return {
        id: makeId('sec'),
        type: 'encounter',
        title: '遭遇与场面速查',
        roster: '',
        tactics: '',
        dcs: [{ id: makeId('dc'), label: '环境机关 / 门锁', value: 'DC 13' }],
      };
    case 'free-notes':
      return {
        id: makeId('sec'),
        type: 'free-notes',
        title: '自由笔记',
        markdown: '',
      };
  }
}

export interface ScriptTemplateDef {
  key: 'exploration' | 'social' | 'combat' | 'shared' | 'blank';
  label: string;
  description: string;
  category: ScriptCategory;
  sectionTypes: SectionType[];
}

export const SCRIPT_TEMPLATES: readonly ScriptTemplateDef[] = [
  {
    key: 'exploration',
    label: '探索场景标准本',
    description: '描写 + 台词 + 事件逻辑 + 秘密线索',
    category: 'scene',
    sectionTypes: ['read-aloud', 'dialogue', 'event-logic', 'secrets-clues'],
  },
  {
    key: 'social',
    label: '社交谈判 / NPC 专集',
    description: '角色台词 + 秘密线索 + 谈判分支逻辑',
    category: 'npc',
    sectionTypes: ['dialogue', 'secrets-clues', 'event-logic'],
  },
  {
    key: 'combat',
    label: '战斗与遭遇本',
    description: '开场描写 + 遭遇速查 + 阶段事件 + 喊话台词',
    category: 'scene',
    sectionTypes: ['read-aloud', 'encounter', 'event-logic', 'dialogue'],
  },
  {
    key: 'shared',
    label: '跨场景共享话术 / 线索池',
    description: '适合绑定到多个场景的通用台词与公共秘密',
    category: 'shared',
    sectionTypes: ['dialogue', 'secrets-clues', 'free-notes'],
  },
  {
    key: 'blank',
    label: '空白台本',
    description: '从零开始按需添加任意板块',
    category: 'chapter',
    sectionTypes: [],
  },
] as const;

export function createScriptFromTemplate(
  templateKey: ScriptTemplateDef['key'],
  title?: string,
): ScriptDoc {
  const tpl = SCRIPT_TEMPLATES.find((t) => t.key === templateKey) ?? SCRIPT_TEMPLATES[0];
  const now = new Date().toISOString();
  return {
    id: makeId('scr'),
    title: title?.trim() || '未命名台本',
    summary: '',
    category: tpl.category,
    tags: [],
    pinned: false,
    sections: tpl.sectionTypes.map((st) => createEmptySection(st)),
    createdAt: now,
    updatedAt: now,
  };
}
