// ============================================================
// frontend/src/etang/EtangBottomNav.tsx — Barre de navigation fixe en bas
// (mobile uniquement), même pattern que MobileBottomNav du week-end.
// ============================================================

import type { EtangNavItem } from "./EtangSideNav";

interface Props {
  items: EtangNavItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function EtangBottomNav({ items, activeId, onSelect }: Props) {
  return (
    <nav aria-label="Navigation rapide mobile" className="fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="etang-card-soft mx-2 mb-2 p-1.5">
        <div
          className="grid items-center gap-1"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-pressed={isActive}
                className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1"
                style={isActive ? { background: "var(--frog)", color: "var(--pond-ink)" } : { color: "var(--pond-muted)" }}
              >
                <span aria-hidden="true" className="text-lg leading-none">{item.icon}</span>
                <span className="max-w-full truncate text-[9px] font-extrabold leading-tight min-[360px]:text-[10px]">
                  {item.label}{item.badge != null ? ` (${item.badge})` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
