import { Copy } from 'lucide-react';
import type { FreeNotesSection } from '../../types';
import { copyToClipboard } from '../../lib/utils';
import { useAppStore } from '../../store/useAppStore';
import { AutoTextarea } from '../AutoTextarea';
import { RichText } from '../RichText';

interface Props {
  section: FreeNotesSection;
  isEditing: boolean;
  onChange: (next: FreeNotesSection) => void;
}

export function FreeNotesSectionView({ section, isEditing, onChange }: Props) {
  const showToast = useAppStore((s) => s.showToast);

  if (!isEditing) {
    return (
      <div className="relative rounded-lg bg-[#0f131c] border border-stone-800/90 p-3.5">
        {section.markdown.trim() && (
          <button
            type="button"
            onClick={async () => {
              const ok = await copyToClipboard(section.markdown);
              showToast(ok ? '已复制笔记内容' : '复制失败', ok ? 'success' : 'warn');
            }}
            className="float-right ml-2 mb-1 p-1 rounded text-stone-500 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
            title="复制全文"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        )}
        <RichText
          text={section.markdown}
          placeholder="暂无自由笔记，点击右上角「微调」或进入编辑模式编写。"
          className="text-stone-200"
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <AutoTextarea
        minRows={5}
        value={section.markdown}
        onChange={(e) => onChange({ ...section, markdown: e.target.value })}
        placeholder="自由编写任意备忘、随机表、即兴 NPC 名字库……&#10;支持轻量格式：# 标题、- 列表、**加粗**、==高亮==、*斜体*"
      />
      <p className="text-[11px] text-stone-500">
        格式提示：<code className="text-stone-300">**加粗**</code> ·{' '}
        <code className="text-stone-300">==高亮==</code> ·{' '}
        <code className="text-stone-300">*斜体*</code> ·{' '}
        <code className="text-stone-300">- 列表项</code>
      </p>
    </div>
  );
}
