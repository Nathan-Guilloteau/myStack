// ============================================================
// frontend/src/weekend/components/MaterialSection.tsx — Matériel à amener.
//
// Les objets sont regroupés par catégorie dans des listes très compactes.
// Sur web, chaque ligne affiche le nom, les badges de responsables avec croix
// et un champ compact pour en ajouter un autre. Sur mobile, une ligne courte
// ouvre une modale qui regroupe ces informations et les actions de l'objet.
// Les catégories sont choisies lors de l'ajout d'un objet.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { Package, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createId, MATERIAL_CATEGORIES } from "../data";
import { normalizeParticipantName } from "../personColor";
import { addNameToList, removeNameFromList } from "../personList";
import type { Material, MaterialCategory, WeekendSectionProps } from "../types";
import { selectClassName } from "./DaySelect";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

interface MaterialFormValues {
  name: string;
  category: MaterialCategory;
  responsibleToAdd: string;
}

/** Informations modifiables d'un objet dans la modale mobile. */
type MaterialDetailsValues = Pick<Material, "name" | "category">;

interface MaterialFormDialogProps {
  open: boolean;
  names: string[];
  onClose: () => void;
  onSave: (values: MaterialFormValues) => void;
}

/** Formulaire d'ajout avec choix de la catégorie et responsable optionnel. */
function MaterialFormDialog({ open, names, onClose, onSave }: MaterialFormDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("autres");
  const [responsibleToAdd, setResponsibleToAdd] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName("");
    setCategory("autres");
    setResponsibleToAdd("");
    setError("");
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Renseigne le nom de l'objet.");
      return;
    }
    onSave({ name: name.trim(), category, responsibleToAdd: responsibleToAdd.trim() });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-3 sm:gap-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Ajouter du matériel</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Choisis la section et, si tu le souhaites, ton nom de responsable.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="material-name">Objet à amener</Label>
          <Input id="material-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Chaises" autoFocus />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="material-category">Section</Label>
          <select
            id="material-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as MaterialCategory)}
            className={selectClassName}
          >
            {MATERIAL_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <NameField value={responsibleToAdd} onChange={setResponsibleToAdd} names={names} label="Ton nom (responsable)" />
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit">Ajouter l'objet</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface MaterialRowProps {
  material: Material;
  names: string[];
  onOpenMobile: () => void;
  onAddResponsible: (name: string) => void;
  onRemoveResponsible: (name: string) => void;
  onDelete: () => void;
}

/** Deux rendus responsive : ligne mobile courte et ligne web complète. */
function MaterialRow({
  material,
  names,
  onOpenMobile,
  onAddResponsible,
  onRemoveResponsible,
  onDelete,
}: MaterialRowProps) {
  const [responsibleToAdd, setResponsibleToAdd] = useState("");

  function handleAddResponsible() {
    if (!responsibleToAdd.trim()) return;
    onAddResponsible(responsibleToAdd.trim());
    setResponsibleToAdd("");
  }

  return (
    <div>
      {/* Mobile : nom cliquable + badges responsables compacts, sans input. */}
      <div
        className="flex w-full items-center gap-1 px-0 py-1 text-left text-xs font-medium sm:hidden"
        onClick={onOpenMobile}
      >
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenMobile();
          }}
          className="min-w-0 flex-1 truncate text-left"
          title={`Ouvrir les détails de ${material.name}`}
          aria-label={`Ouvrir les détails de ${material.name}`}
        >
          {material.name}
        </button>
        {material.responsibles.length > 0 && (
          <div
            className="flex max-w-[65%] min-w-0 flex-wrap items-center justify-end gap-1"
            onClick={(event) => event.stopPropagation()}
          >
            {material.responsibles.map((name) => (
              <PersonBadge
                key={normalizeParticipantName(name)}
                name={name}
                onRemove={() => onRemoveResponsible(name)}
                removeLabel={`Retirer ${name} de ce matériel`}
                className="max-w-16 shrink-0 gap-0.5 px-1 py-0 text-[10px] [&>button]:p-1"
              />
            ))}
          </div>
        )}
      </div>

      {/* Web : le rendu complet est masqué sur mobile, donc aucun badge ou input. */}
      <div className="hidden items-center gap-1 py-1 sm:flex sm:gap-2 sm:py-2">
        <p className="min-w-0 flex-1 truncate text-xs font-medium sm:text-sm" title={material.name}>{material.name}</p>
        <div className="flex min-w-0 shrink-0 flex-nowrap items-center justify-end gap-1 sm:shrink sm:flex-wrap sm:justify-start sm:gap-1.5">
          {material.responsibles.map((name) => (
            <PersonBadge
              key={normalizeParticipantName(name)}
              name={name}
              onRemove={() => onRemoveResponsible(name)}
              removeLabel={`Retirer ${name} de ce matériel`}
              className="max-w-20 px-1.5 py-0 text-[10px] sm:max-w-full sm:px-2.5 sm:py-0.5 sm:text-xs"
            />
          ))}
          <NameField
            compact
            value={responsibleToAdd}
            onChange={setResponsibleToAdd}
            names={names}
            label="Ton nom (responsable)"
            className="w-20 sm:w-36"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            onClick={handleAddResponsible}
            disabled={!responsibleToAdd.trim()}
            aria-label={`Ajouter un responsable à ${material.name}`}
            title="Ajouter un responsable"
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            onClick={onDelete}
            aria-label={`Supprimer ${material.name}`}
            title="Supprimer l'objet"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface MobileMaterialDialogProps {
  material: Material | null;
  names: string[];
  onClose: () => void;
  onSave: (materialId: string, values: MaterialDetailsValues) => void;
  onAddResponsible: (name: string) => void;
  onRemoveResponsible: (name: string) => void;
  onDelete: () => void;
}

/** Petite modale mobile avec tous les détails masqués dans la ligne courte. */
function MobileMaterialDialog({
  material,
  names,
  onClose,
  onSave,
  onAddResponsible,
  onRemoveResponsible,
  onDelete,
}: MobileMaterialDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("autres");
  const [responsibleToAdd, setResponsibleToAdd] = useState("");
  const [error, setError] = useState("");
  const materialId = material?.id;

  useEffect(() => {
    if (!material) return;
    setName(material.name);
    setCategory(material.category);
    setResponsibleToAdd("");
    setError("");
    // Ne dépend pas de l'objet complet : ajouter un responsable ne doit pas
    // réinitialiser le nom ou la catégorie en cours de modification.
  }, [materialId]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!material) return;
    if (!name.trim()) {
      setError("Renseigne le nom de l'objet.");
      return;
    }
    onSave(material.id, { name: name.trim(), category });
    onClose();
  }

  function handleAddResponsible() {
    if (!responsibleToAdd.trim()) return;
    onAddResponsible(responsibleToAdd.trim());
    setResponsibleToAdd("");
    setError("");
  }

  return (
    <Dialog
      open={material !== null}
      onClose={onClose}
      className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto p-4">
        <div>
          <h2 className="text-lg font-semibold">Détails du matériel</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Modifie l'objet ou gère ses responsables.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mobile-material-name">Objet</Label>
          <Input id="mobile-material-name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mobile-material-category">Section</Label>
          <select
            id="mobile-material-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as MaterialCategory)}
            className={selectClassName}
          >
            {MATERIAL_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>

        <div>
          <Label>Responsables</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {material?.responsibles.map((responsible) => (
              <PersonBadge
                key={normalizeParticipantName(responsible)}
                name={responsible}
                onRemove={() => onRemoveResponsible(responsible)}
                removeLabel={`Retirer ${responsible} de ce matériel`}
              />
            ))}
          </div>
          {material?.responsibles.length === 0 && (
            <p className="mt-2 text-sm text-on-surface-variant">Aucun responsable pour le moment.</p>
          )}
          <div className="mt-3 flex flex-col gap-2">
            <NameField
              value={responsibleToAdd}
              onChange={setResponsibleToAdd}
              names={names}
              label="Ton nom (responsable)"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={handleAddResponsible}
              disabled={!responsibleToAdd.trim()}
            >
              <Plus aria-hidden="true" /> Ajouter un responsable
            </Button>
          </div>
        </div>

        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
          <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 aria-hidden="true" /> Supprimer
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Fermer</Button>
            <Button type="submit" size="sm">Valider</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

/** Section du matériel, avec une liste fine par catégorie. */
export function MaterialSection({ data, setData, names }: WeekendSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mobileMaterialId, setMobileMaterialId] = useState<string | null>(null);
  const mobileMaterial = data.materials.find((material) => material.id === mobileMaterialId) ?? null;

  function saveMaterial(values: MaterialFormValues) {
    setData((previous) => ({
      ...previous,
      materials: [
        ...previous.materials,
        {
          id: createId("material"),
          name: values.name,
          category: values.category,
          responsibles: addNameToList([], values.responsibleToAdd),
        },
      ],
    }));
    setDialogOpen(false);
  }

  /** Met à jour le nom ou la catégorie depuis la modale mobile. */
  function updateMaterial(materialId: string, values: MaterialDetailsValues) {
    setData((previous) => ({
      ...previous,
      materials: previous.materials.map((material) =>
        material.id === materialId ? { ...material, ...values } : material,
      ),
    }));
  }

  function addResponsible(materialId: string, name: string) {
    setData((previous) => ({
      ...previous,
      materials: previous.materials.map((material) =>
        material.id === materialId
          ? { ...material, responsibles: addNameToList(material.responsibles, name) }
          : material,
      ),
    }));
  }

  function removeResponsible(materialId: string, name: string) {
    setData((previous) => ({
      ...previous,
      materials: previous.materials.map((material) =>
        material.id === materialId
          ? { ...material, responsibles: removeNameFromList(material.responsibles, name) }
          : material,
      ),
    }));
  }

  function deleteMaterial(material: Material) {
    if (!window.confirm(`Supprimer « ${material.name} » de la liste ?`)) return;
    setData((previous) => ({
      ...previous,
      materials: previous.materials.filter((item) => item.id !== material.id),
    }));
    setMobileMaterialId(null);
  }

  return (
    <section id="materiel" aria-labelledby="material-title" className="scroll-mt-24">
      <div className="mb-3 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="material-title" className="text-lg font-semibold tracking-tight sm:text-xl">Matériel à amener</h2>
          </div>
          <p className="mt-0.5 text-xs text-on-surface-variant sm:mt-1 sm:text-sm">Classe les objets par section et ajoute un responsable en un clic.</p>
        </div>
        <Button type="button" onClick={() => setDialogOpen(true)}>
          <Plus aria-hidden="true" /> Ajouter un objet
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:gap-6">
        {MATERIAL_CATEGORIES.map((category) => {
          const materials = data.materials.filter((material) => material.category === category.id);
          return (
            <section key={category.id} aria-labelledby={`material-category-${category.id}`}>
              <div className="mb-1 flex items-center gap-1.5 sm:mb-2 sm:gap-2">
                <h3 id={`material-category-${category.id}`} className="text-xs font-semibold sm:text-sm">{category.label}</h3>
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] sm:px-2.5 sm:py-0.5 sm:text-xs">{materials.length}</Badge>
              </div>
              <div className="divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface-lowest px-2 sm:px-3">
                {materials.map((material) => (
                  <MaterialRow
                    key={material.id}
                    material={material}
                    names={names}
                    onOpenMobile={() => setMobileMaterialId(material.id)}
                    onAddResponsible={(name) => addResponsible(material.id, name)}
                    onRemoveResponsible={(name) => removeResponsible(material.id, name)}
                    onDelete={() => deleteMaterial(material)}
                  />
                ))}
                {materials.length === 0 && (
                  <p className="py-2 text-xs text-on-surface-variant sm:py-3 sm:text-sm">Aucun objet dans cette section.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <MaterialFormDialog
        open={dialogOpen}
        names={names}
        onClose={() => setDialogOpen(false)}
        onSave={saveMaterial}
      />
      <MobileMaterialDialog
        material={mobileMaterial}
        names={names}
        onClose={() => setMobileMaterialId(null)}
        onSave={updateMaterial}
        onAddResponsible={(name) => { if (mobileMaterial) addResponsible(mobileMaterial.id, name); }}
        onRemoveResponsible={(name) => { if (mobileMaterial) removeResponsible(mobileMaterial.id, name); }}
        onDelete={() => { if (mobileMaterial) deleteMaterial(mobileMaterial); }}
      />
    </section>
  );
}
