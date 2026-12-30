import { Check, Lock, Plus } from 'lucide-react';
import { MechanicItem, formatRub } from '../data/mechanics';

interface MechanicCardProps {
  item: MechanicItem;
  selected: boolean;
  onToggle: (id: string) => void;
}

export function MechanicCard({ item, selected, onToggle }: MechanicCardProps) {
  const isBase = Boolean(item.required);

  if (isBase) {
    return (
      <div
        className="relative flex h-full min-h-0 flex-col justify-between rounded-xl border border-[#E8B84A]/35 bg-[#18150F]/85 px-2.5 py-1.5 text-left backdrop-blur-[2px]"
        aria-label={`${item.name} — обязательный базовый раздел`}
      >
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <div className="truncate text-[11.5px] font-semibold leading-tight text-[#F6EFE0]">
              {item.name}
            </div>
            <div className="truncate text-[9.5px] leading-tight text-[#B5A57E]">
              {item.shortDesc}
            </div>
          </div>
          <Lock className="mt-0.5 h-3 w-3 shrink-0 text-[#E8B84A]" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-between gap-1">
          <span className="font-mono-num text-[11px] font-semibold text-[#E8B84A]">
            {item.price > 0 ? formatRub(item.price) : 'Включено'}
          </span>
          <span className="text-[9px] font-medium text-[#C7A658]">база</span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onToggle(item.id)}
      aria-pressed={selected}
      className={`group relative flex h-full min-h-0 cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-1.5 text-left backdrop-blur-[2px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E8B84A] active:scale-[0.97] ${
        selected
          ? 'border-[#616A7B] bg-[#303642]/92 text-[#C2C8D3]'
          : 'border-[#242934]/95 bg-[#10131A]/82 text-[#F1F3F6] hover:border-[#3E4554] hover:bg-[#171B24]/90'
      }`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <div
            className={`truncate text-[11.5px] font-semibold leading-tight transition-colors ${
              selected ? 'text-[#C8CDD8]' : 'text-[#F2F4F7]'
            }`}
          >
            {item.name}
          </div>
          <div
            className={`truncate text-[9.5px] leading-tight transition-colors ${
              selected ? 'text-[#969DAA]' : 'text-[#7F8898]'
            }`}
          >
            {item.shortDesc}
          </div>
        </div>

        <span
          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
            selected
              ? 'border-[#7A8496] bg-[#454D5C] text-[#E3E7EE]'
              : 'border-[#2F3644] bg-[#181C24] text-[#8E96A5] group-hover:border-[#E8B84A]/50 group-hover:text-[#E8B84A]'
          }`}
          aria-hidden="true"
        >
          {selected ? <Check className="h-2.5 w-2.5" /> : <Plus className="h-2.5 w-2.5" />}
        </span>
      </div>

      <div className="flex items-center justify-between gap-1">
        <span
          className={`font-mono-num text-[11px] font-semibold transition-colors ${
            selected ? 'text-[#CDD2DC]' : 'text-[#E8B84A]'
          }`}
        >
          +{formatRub(item.price)}
        </span>
        <span
          className={`text-[9px] font-medium whitespace-nowrap transition-colors ${
            selected ? 'text-[#B2B9C6]' : 'text-[#6F7786]'
          }`}
        >
          {selected ? 'выбрано' : item.tag || 'добавить'}
        </span>
      </div>
    </button>
  );
}
