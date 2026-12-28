// ============================================================
// frontend/src/weekend/components/RoomsSection.tsx — Chambres et lits.
//
// Cette section gère le CRUD des chambres et des lits. Un lit peut contenir
// plusieurs places : une place libre a un champ « Ton nom », une place occupée
// affiche seulement son badge. La modale du lit permet aussi de corriger les noms.
// Les formulaires utilisent la modale native shadcn déjà présente dans myStack.
// Une bordure et un ring verts signalent les chambres complètement remplies.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, BedDouble, Pencil, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createId, resizeAssignments } from "../data";
import type { Bed, Room, RoomKind, WeekendSectionProps } from "../types";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

interface RoomFormDialogProps {
  open: boolean;
  room: Room | null;
  onClose: () => void;
  onSave: (name: string, kind: RoomKind) => void;
}

/** Formulaire d'ajout ou de modification d'une chambre. */
function RoomFormDialog({ open, room, onClose, onSave }: RoomFormDialogProps) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<RoomKind>("chambre");
  const [error, setError] = useState("");

  // Réinitialise le formulaire à chaque ouverture, sans modifier les données.
  useEffect(() => {
    if (!open) return;
    setName(room?.name ?? "");
    setKind(room?.kind ?? "chambre");
    setError("");
  }, [open, room]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Donne un nom à cette chambre.");
      return;
    }
    onSave(cleanName, kind);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">{room ? "Modifier la chambre" : "Ajouter une chambre"}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Le nom et la catégorie restent modifiables à tout moment.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="room-name">Nom de la chambre</Label>
            <Input
              id="room-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Chambre 6"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="room-kind">Type d'espace</Label>
            <select
              id="room-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as RoomKind)}
              className="h-9 w-full rounded-md border border-input bg-surface-lowest px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="chambre">Chambre</option>
              <option value="salon">Salon</option>
              <option value="autre">Autre</option>
            </select>
          </div>
        </div>
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit">{room ? "Enregistrer" : "Ajouter"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface BedFormValues {
  name: string;
  type: string;
  capacity: number;
  assignedTo: string[];
}

interface BedFormDialogProps {
  open: boolean;
  room: Room | null;
  bed: Bed | null;
  names: string[];
  onClose: () => void;
  onSave: (values: BedFormValues) => void;
  onDelete?: () => void;
}

/** Formulaire d'ajout ou de modification d'un lit dans une chambre. */
function BedFormDialog({ open, room, bed, names, onClose, onSave, onDelete }: BedFormDialogProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [capacity, setCapacity] = useState("1");
  const [assignedTo, setAssignedTo] = useState<string[]>([]);
  const [error, setError] = useState("");
  const bedId = bed?.id;
  const parsedCapacity = Number(capacity);
  const visibleCapacity =
    Number.isInteger(parsedCapacity) && parsedCapacity >= 1 && parsedCapacity <= 13
      ? parsedCapacity
      : 1;

  useEffect(() => {
    if (!open) return;
    setName(bed?.name ?? "");
    setType(bed?.type ?? "Lit simple");
    setCapacity(String(bed?.capacity ?? 1));
    setAssignedTo([...(bed?.assignedTo ?? [])]);
    setError("");
    // Ne réinitialise pas une saisie en cours si l'objet distant change.
  }, [open, bedId]);

  function updateAssignedName(placeIndex: number, value: string) {
    setAssignedTo((current) => {
      const next = [...current];
      next[placeIndex] = value;
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanType = type.trim();
    const numberOfPlaces = Number(capacity);
    if (!cleanName || !cleanType) {
      setError("Renseigne le nom et le type du lit.");
      return;
    }
    if (!Number.isInteger(numberOfPlaces) || numberOfPlaces < 1 || numberOfPlaces > 13) {
      setError("Le nombre de places doit être un entier entre 1 et 13.");
      return;
    }
    onSave({
      name: cleanName,
      type: cleanType,
      capacity: numberOfPlaces,
      assignedTo: resizeAssignments(assignedTo, numberOfPlaces),
    });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">{bed ? "Modifier le lit" : "Ajouter un lit"}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            {room?.name ?? "Chambre"} · utile aussi pour les lits apportés.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bed-name">Nom du lit</Label>
            <Input
              id="bed-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Lit apportés"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bed-type">Type</Label>
            <Input
              id="bed-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              placeholder="Ex. Lit simple"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bed-capacity">Nombre de places</Label>
          <Input
            id="bed-capacity"
            type="number"
            min={1}
            max={13}
            step={1}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
          <p className="text-xs text-on-surface-variant">
            En modification, tu peux aussi corriger les noms attribués.
          </p>
        </div>
        {bed && (
          <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <div>
              <Label>Participants attribués</Label>
              <p className="mt-1 text-xs text-on-surface-variant">
                Modifie un nom pour corriger son étiquette, ou laisse le champ vide pour libérer la place.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: visibleCapacity }, (_, placeIndex) => (
                <NameField
                  key={placeIndex}
                  label={`Place ${placeIndex + 1}`}
                  value={assignedTo[placeIndex] ?? ""}
                  onChange={(value) => updateAssignedName(placeIndex, value)}
                  names={names}
                />
              ))}
            </div>
          </div>
        )}
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {bed && onDelete && (
            <Button type="button" variant="destructive" onClick={onDelete}>
              <Trash2 aria-hidden="true" /> Supprimer
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit">{bed ? "Enregistrer" : "Ajouter le lit"}</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

interface BedPlaceFieldProps {
  capacity: number;
  placeIndex: number;
  names: string[];
  onAssign: (name: string) => void;
  className?: string;
}

/** Champ local d'une place libre, validé sans interrompre la frappe du nom. */
function BedPlaceField({ capacity, placeIndex, names, onAssign, className }: BedPlaceFieldProps) {
  const [draft, setDraft] = useState("");

  function commitName(value: string) {
    const cleanName = value.trim().replace(/\s+/g, " ");
    if (!cleanName) {
      setDraft("");
      return;
    }
    onAssign(cleanName);
    setDraft("");
  }

  return (
    <NameField
      value={draft}
      onChange={setDraft}
      onCommit={commitName}
      names={names}
      label={capacity > 1 ? `Ton nom — place ${placeIndex + 1}` : "Ton nom"}
      className={className}
    />
  );
}

/**
 * Indique si toutes les places physiques d'une chambre sont occupées.
 * Une chambre sans lit ou sans place n'est jamais considérée comme pleine.
 */
function isRoomFull(room: Room): boolean {
  let totalPlaces = 0;
  let assignedPlaces = 0;

  room.beds.forEach((bed) => {
    const capacity = Math.max(0, bed.capacity);
    totalPlaces += capacity;
    for (let placeIndex = 0; placeIndex < capacity; placeIndex += 1) {
      const name = bed.assignedTo?.[placeIndex];
      // Un nom vide ou composé d'espaces ne compte pas comme une attribution.
      if (typeof name === "string" && name.trim().length > 0) assignedPlaces += 1;
    }
  });

  return totalPlaces > 0 && assignedPlaces === totalPlaces;
}

/**
 * Section principale des couchages.
 * `setData` permet de mettre à jour uniquement la branche concernée de l'état.
 */
export function RoomsSection({ data, setData, names }: WeekendSectionProps) {
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [bedDialogOpen, setBedDialogOpen] = useState(false);
  const [bedRoomId, setBedRoomId] = useState<string | null>(null);
  const [editingBedId, setEditingBedId] = useState<string | null>(null);

  const bedRoom = data.rooms.find((room) => room.id === bedRoomId) ?? null;
  const editingBed = bedRoom?.beds.find((bed) => bed.id === editingBedId) ?? null;

  function openAddRoom() {
    setEditingRoom(null);
    setRoomDialogOpen(true);
  }

  function openEditRoom(room: Room) {
    setEditingRoom(room);
    setRoomDialogOpen(true);
  }

  function saveRoom(name: string, kind: RoomKind) {
    setData((previous) => ({
      ...previous,
      rooms: editingRoom
        ? previous.rooms.map((room) =>
            room.id === editingRoom.id ? { ...room, name, kind } : room,
          )
        : [
            ...previous.rooms,
            { id: createId("room"), name, kind, beds: [] },
          ],
    }));
    setRoomDialogOpen(false);
    setEditingRoom(null);
  }

  function openAddBed(room: Room) {
    setBedRoomId(room.id);
    setEditingBedId(null);
    setBedDialogOpen(true);
  }

  function openEditBed(room: Room, bed: Bed) {
    setBedRoomId(room.id);
    setEditingBedId(bed.id);
    setBedDialogOpen(true);
  }

  function saveBed({ name, type, capacity, assignedTo }: BedFormValues) {
    if (!bedRoomId) return;
    setData((previous) => ({
      ...previous,
      rooms: previous.rooms.map((room) => {
        if (room.id !== bedRoomId) return room;
        if (editingBedId) {
          return {
            ...room,
            beds: room.beds.map((bed) =>
              bed.id === editingBedId
                ? {
                    ...bed,
                    name,
                    type,
                    capacity,
                    // Enregistre les corrections de noms et adapte le nombre de places.
                    assignedTo: resizeAssignments(assignedTo, capacity),
                  }
                : bed,
            ),
          };
        }
        return {
          ...room,
          beds: [
            ...room.beds,
            {
              id: createId("bed"),
              name,
              type,
              capacity,
              assignedTo: Array.from({ length: capacity }, () => ""),
            },
          ],
        };
      }),
    }));
    setBedDialogOpen(false);
    setBedRoomId(null);
    setEditingBedId(null);
  }

  function deleteRoom(room: Room) {
    if (!window.confirm(`Supprimer « ${room.name} » et tous ses lits ?`)) return;
    setData((previous) => ({
      ...previous,
      rooms: previous.rooms.filter((item) => item.id !== room.id),
    }));
  }

  function deleteBed(roomId: string, bed: Bed) {
    if (!window.confirm(`Supprimer le lit « ${bed.name} » ?`)) return;
    setData((previous) => ({
      ...previous,
      rooms: previous.rooms.map((room) =>
        room.id === roomId
          ? { ...room, beds: room.beds.filter((item) => item.id !== bed.id) }
          : room,
      ),
    }));
    setBedDialogOpen(false);
    setBedRoomId(null);
    setEditingBedId(null);
  }

  /** Attribue ou libère une place sans recharge ni appel réseau. */
  function assignBed(roomId: string, bedId: string, placeIndex: number, name: string) {
    setData((previous) => ({
      ...previous,
      rooms: previous.rooms.map((room) =>
        room.id === roomId
          ? {
              ...room,
              beds: room.beds.map((bed) =>
                bed.id === bedId
                  ? {
                      ...bed,
                      assignedTo: resizeAssignments(bed.assignedTo, bed.capacity).map(
                        (assignedName, index) => (index === placeIndex ? name : assignedName),
                      ),
                    }
                  : bed,
              ),
            }
          : room,
      ),
    }));
  }

  return (
    <section id="chambres" aria-labelledby="rooms-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="rooms-title" className="text-xl font-semibold tracking-tight">Chambres &amp; lits</h2>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            Attribue chaque place en inscrivant ton nom. Les lits apportés sont aussi possibles.
          </p>
        </div>
        <Button type="button" onClick={openAddRoom}>
          <Plus aria-hidden="true" /> Ajouter une chambre
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data.rooms.map((room) => (
          <Card
            key={room.id}
            className={cn(
              "bg-surface-lowest shadow-sm",
              isRoomFull(room)
                ? "border-green-600 ring-2 ring-green-500"
                : "border-outline-variant",
            )}
          >
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 p-4 pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <CardTitle className="text-base">{room.name}</CardTitle>
                  {room.warning && (
                    <span role="note" className="inline-flex max-w-full items-start gap-1 text-xs text-on-surface-variant">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{room.warning}</span>
                    </span>
                  )}
                </div>
                <CardDescription className="mt-1">
                  {room.beds.reduce((total, bed) => total + bed.capacity, 0)} place(s) couchage
                </CardDescription>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button type="button" variant="ghost" size="icon" onClick={() => openEditRoom(room)} aria-label={`Modifier ${room.name}`} title="Modifier la chambre">
                  <Pencil aria-hidden="true" />
                </Button>
                <Button type="button" variant="ghost" size="icon" onClick={() => deleteRoom(room)} aria-label={`Supprimer ${room.name}`} title="Supprimer la chambre">
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-4 pt-0">
              {room.beds.length === 0 && (
                <p className="rounded-lg border border-dashed border-outline-variant p-4 text-center text-sm text-on-surface-variant">
                  Aucun lit pour le moment.
                </p>
              )}
              {room.beds.map((bed) => (
                <div key={bed.id} className="rounded-lg border border-outline-variant bg-background p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{bed.name}</p>
                      <p className="mt-0.5 text-xs text-on-surface-variant">
                        {bed.type} · {bed.capacity} place(s)
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button type="button" variant="ghost" size="icon" onClick={() => openEditBed(room, bed)} aria-label={`Modifier ${bed.name}`} title="Modifier le lit et les participants">
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" onClick={() => deleteBed(room.id, bed)} aria-label={`Supprimer ${bed.name}`} title="Supprimer le lit">
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  <div className={`mt-3 flex flex-wrap gap-3 sm:grid ${bed.capacity > 1 ? "sm:grid-cols-2" : ""}`}>
                    {Array.from({ length: bed.capacity }, (_, placeIndex) => {
                      const assignedName = bed.assignedTo[placeIndex] ?? "";
                      const isAssigned = assignedName.trim().length > 0;
                      return isAssigned ? (
                        <div
                          key={placeIndex}
                          className={cn(
                            "order-1 flex min-h-9 min-w-0 items-center sm:order-0 sm:w-auto",
                            bed.capacity === 1 ? "w-full" : "w-[calc(50%-0.375rem)]",
                          )}
                        >
                          <PersonBadge
                            name={assignedName}
                            onRemove={() => assignBed(room.id, bed.id, placeIndex, "")}
                            removeLabel={`Retirer ${assignedName} de ce lit`}
                          />
                        </div>
                      ) : (
                        <BedPlaceField
                          key={placeIndex}
                          className="order-2 w-full sm:order-0 sm:w-auto"
                          capacity={bed.capacity}
                          placeIndex={placeIndex}
                          names={names}
                          onAssign={(name) => assignBed(room.id, bed.id, placeIndex, name)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => openAddBed(room)} className="self-start">
                <Plus aria-hidden="true" /> Ajouter un lit
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <RoomFormDialog
        open={roomDialogOpen}
        room={editingRoom}
        onClose={() => {
          setRoomDialogOpen(false);
          setEditingRoom(null);
        }}
        onSave={saveRoom}
      />
      <BedFormDialog
        open={bedDialogOpen}
        room={bedRoom}
        bed={editingBed}
        names={names}
        onClose={() => {
          setBedDialogOpen(false);
          setBedRoomId(null);
          setEditingBedId(null);
        }}
        onSave={saveBed}
        onDelete={() => {
          if (bedRoom && editingBed) deleteBed(bedRoom.id, editingBed);
        }}
      />
    </section>
  );
}
