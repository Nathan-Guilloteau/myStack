// ============================================================
// frontend/src/etang/EtangSideNav.tsx — Menu flottant gauche (desktop),
// même pattern que DesktopSideNav du week-end : panneau vertical fixe,
// centré verticalement, masqué sur mobile (le bandeau d'ancres prend le relais).
// ============================================================

export interface EtangNavItem {
  id: string;
  label: string;
  icon: string;
  badge?: string | number;
}

interface Props {
  items: EtangNavItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function EtangSideNav({ items, activeId, onSelect }: Props) {
  return (
    <nav
      aria-label="Navigation rapide"
      className="fixed left-4 top-1/2 z-40 hidden w-44 -translate-y-1/2 md:flex"
    >
      <div className="etang-card-soft flex w-full flex-col gap-2 p-3">
        <p className="px-1 text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--pond-muted)" }}>
          L'étang
        </p>
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={isActive}
              className="etang-option"
              style={{
                padding: "0.5rem 0.7rem",
                boxShadow: "3px 3px 0 var(--pond-ink)",
                ...(isActive ? { background: "var(--frog)", color: "var(--pond-ink)" } : {}),
              }}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="whitespace-nowrap text-sm font-extrabold">{item.label}</span>
              {item.badge != null && (
                <span
                  className="etang-chip ml-auto"
                  style={{ background: "var(--gold)", color: "var(--pond-ink)", fontSize: "0.7rem", padding: "0.1rem 0.45rem" }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
