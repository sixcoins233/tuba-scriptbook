import { Eye } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function PartyPassiveBar() {
  const showPassiveBar = useAppStore((s) => s.settings.showPassiveBar);
  const partyPassives = useAppStore((s) => s.vttPartyPassives);

  if (!showPassiveBar || partyPassives.length === 0) return null;

  return (
    <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 bg-[#0e121b] border-b border-stone-800/80 overflow-x-auto text-xs">
      <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300/90">
        <Eye className="w-3.5 h-3.5" />
        全队被动速查:
      </span>
      {partyPassives.map((pc) => (
        <div
          key={pc.id}
          className="shrink-0 inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#151a27] border border-stone-700/70"
        >
          <span className="font-medium text-stone-100">{pc.name}</span>
          <span className="text-[11px] text-amber-300" title="被动察觉">
            察 {pc.passivePerception}
          </span>
          <span className="text-[11px] text-sky-300" title="被动调查">
            调 {pc.passiveInvestigation}
          </span>
          <span className="text-[11px] text-violet-300" title="被动洞悉">
            洞 {pc.passiveInsight}
          </span>
        </div>
      ))}
    </div>
  );
}
