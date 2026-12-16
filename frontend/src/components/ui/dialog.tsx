// ============================================================
// frontend/src/components/ui/dialog.tsx — Modale native.
//
// Contrairement au Dialog shadcn classique (qui repose sur Radix),
// on utilise ici l'élément HTML natif <dialog> + showModal(), comme
// dans les maquettes Stitch : AUCUNE dépendance externe ajoutée,
// ça fonctionne aussi bien en PWA qu'en Android via Capacitor.
//
// - showModal() : affiche la modale AU-DESSUS de tout (top layer) et
//   bloque les interactions derrière (le ::backdrop, stylé dans
//   index.css, assombrit la page) ;
// - onClose : appelé quand la modale se ferme (Échap, clic sur le
//   voile, ou .close()) ;
// - clic sur le voile : on détecte un clic dont la cible est le
//   <dialog> lui-même (et pas son contenu) pour fermer.
// ============================================================

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DialogProps extends React.DialogHTMLAttributes<HTMLDialogElement> {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function Dialog({ open, onClose, children, className, ...props }: DialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  // Ouvre / ferme la modale quand la prop `open` change
  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  // Fermeture via Échap ou .close() (ex: method="dialog")
  function handleClose() {
    onClose();
  }

  // Clic sur le voile (backdrop) = clic dont la cible est le <dialog>
  // lui-même, car le contenu remplit toute sa boîte
  function handleClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === ref.current) onClose();
  }

  return (
    <dialog ref={ref} onClose={handleClose} onClick={handleClick} className={cn(className)} {...props}>
      {children}
    </dialog>
  );
}
