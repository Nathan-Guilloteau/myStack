// ============================================================
// frontend/src/weekend/components/ActivitiesSection.tsx — Activités.
//
// Les cartes sont des résumés cliquables, classées dans des colonnes par jour.
// Sur desktop, elles peuvent être glissées d'une colonne à l'autre ; sur mobile,
// la modale reste le moyen simple de changer de jour.
// Une grande modale permet de modifier le titre, le jour, le moment ou le statut
// « à dater », et de gérer les
// proposants ainsi que les personnes intéressées avec des badges retirables.
// Les inscriptions restent additives et alimentent la liste des participants.
// ============================================================

import { useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from "react";
import { CalendarDays, Heart, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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

import { ACTIVITY_MOMENTS, createId, DAYS } from "../data";
import { normalizeParticipantName } from "../personColor";
import { addNameToList, removeNameFromList } from "../personList";
import type { Activity, ActivityMoment, DayId, WeekendSectionProps } from "../types";
import { DaySelect, selectClassName } from "./DaySelect";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

/** Colonnes du planning : les trois journées, puis les activités non datées. */
const ACTIVITY_GROUPS: Array<{ id: DayId | null; label: string }> = [
  ...DAYS.map((day) => ({ id: day.id, label: day.label })),
  { id: null, label: "À dater" },
];

/** Clé React utilisée pour identifier la colonne qui reçoit le glisser-déposer. */
type ActivityGroupKey = DayId | "undated";

/** Ordre d'affichage des moments dans une colonne de jour. */
function momentRank(moment: ActivityMoment | null): number {
  if (!moment) return ACTIVITY_MOMENTS.length;
  const index = ACTIVITY_MOMENTS.findIndex((item) => item.id === moment);
  return index === -1 ? ACTIVITY_MOMENTS.length : index;
}

/** Trie les activités datées sans modifier le tableau source de l'état. */
function compareActivitiesByMoment(a: Activity, b: Activity): number {
  return momentRank(a.moment) - momentRank(b.moment);
}

interface ActivityFormValues {
  day: DayId | null;
  moment: ActivityMoment | null;
  title: string;
  proposerToAdd: string;
}

type ActivityDetailsValues = Pick<Activity, "day" | "moment" | "title">;

interface AddActivityDialogProps {
  open: boolean;
  defaultDay: DayId;
  defaultUndated: boolean;
  names: string[];
  onClose: () => void;
  onSave: (values: ActivityFormValues) => void;
}

/** Formulaire de création d'une activité, datée ou non. */
function AddActivityDialog({
  open,
  defaultDay,
  defaultUndated,
  names,
  onClose,
  onSave,
}: AddActivityDialogProps) {
  const [isUndated, setIsUndated] = useState(defaultUndated);
  const [day, setDay] = useState<DayId>(defaultDay);
  const [moment, setMoment] = useState<ActivityMoment | "">("");
  const [title, setTitle] = useState("");
  const [proposerToAdd, setProposerToAdd] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setIsUndated(defaultUndated);
    setDay(defaultDay);
    setMoment("");
    setTitle("");
    setProposerToAdd("");
    setError("");
  }, [open, defaultDay, defaultUndated]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Renseigne le titre de l'activité.");
      return;
    }
    if (isUndated) {
      onSave({ day: null, moment: null, title: cleanTitle, proposerToAdd: proposerToAdd.trim() });
      return;
    }
    if (!moment) {
      setError("Choisis un moment, ou coche la case pour différer l'activité.");
      return;
    }
    onSave({ day, moment, title: cleanTitle, proposerToAdd: proposerToAdd.trim() });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Proposer une activité</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Tu pourras ajouter d'autres proposants et intéressés dans la modale de détail.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="activity-title">Titre</Label>
          <Input id="activity-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. Balade à la plage" autoFocus />
        </div>
        <label className="flex items-start gap-2 rounded-lg border border-outline-variant p-3 text-sm">
          <input type="checkbox" checked={isUndated} onChange={(event) => setIsUndated(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
          <span>Je n'ai pas encore décidé quand faire mon activité</span>
        </label>
        {isUndated ? (
          <p className="rounded-lg bg-surface-container p-3 text-sm text-on-surface-variant">Cette activité sera regroupée dans « À dater ».</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-day">Journée</Label>
              <DaySelect id="activity-day" value={day} onChange={setDay} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-moment">Moment de la journée</Label>
              <select id="activity-moment" value={moment} onChange={(event) => setMoment(event.target.value as ActivityMoment | "")} required className={selectClassName}>
                <option value="" disabled>Choisir un moment</option>
                {ACTIVITY_MOMENTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
          </div>
        )}
        <NameField value={proposerToAdd} onChange={setProposerToAdd} names={names} label="Ton nom (proposant)" />
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit">Proposer</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface ActivityDetailDialogProps {
  open: boolean;
  activity: Activity | null;
  /** Jour demandé par un dépôt ; impose alors de choisir un moment. */
  initialDay: DayId | null;
  names: string[];
  onClose: () => void;
  onSave: (values: ActivityDetailsValues) => void;
  onAddProposer: (name: string) => void;
  onRemoveProposer: (name: string) => void;
  onAddInterested: (name: string) => void;
  onRemoveInterested: (name: string) => void;
  onDelete: () => void;
}

/** Grande modale de détail pour modifier une activité et ses inscriptions. */
function ActivityDetailDialog({
  open,
  activity,
  initialDay,
  names,
  onClose,
  onSave,
  onAddProposer,
  onRemoveProposer,
  onAddInterested,
  onRemoveInterested,
  onDelete,
}: ActivityDetailDialogProps) {
  const [title, setTitle] = useState("");
  const [day, setDay] = useState<DayId>("friday");
  const [moment, setMoment] = useState<ActivityMoment | "">("");
  const [isUndated, setIsUndated] = useState(false);
  const [proposerToAdd, setProposerToAdd] = useState("");
  const [interestedName, setInterestedName] = useState("");
  const [error, setError] = useState("");
  const activityId = activity?.id;
  const proposers = activity?.proposers ?? [];
  const interested = activity?.interested ?? [];

  useEffect(() => {
    if (!open || !activity) return;
    setTitle(activity.title);
    // Après un dépôt d'une activité sans moment, le jour est prérempli mais
    // le moment reste vide : il doit être choisi avant de valider le déplacement.
    setDay(initialDay ?? activity.day ?? "friday");
    setMoment(initialDay === null ? activity.moment ?? "" : "");
    setIsUndated(initialDay === null && (!activity.day || !activity.moment));
    setProposerToAdd("");
    setInterestedName("");
    setError("");
    // Ne dépend pas de l'objet complet : les badges peuvent changer sans
    // réinitialiser le titre ou les choix en cours de saisie.
  }, [open, activityId, initialDay]);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError("Renseigne le titre de l'activité.");
      return;
    }
    if (isUndated) {
      onSave({ day: null, moment: null, title: title.trim() });
    } else {
      if (!moment) {
        setError("Choisis un moment, ou coche la case pour différer l'activité.");
        return;
      }
      onSave({ day, moment, title: title.trim() });
    }
    onClose();
  }

  function handleAddProposer() {
    if (!proposerToAdd.trim()) {
      setError("Indique ton nom.");
      return;
    }
    setError("");
    onAddProposer(proposerToAdd.trim());
    setProposerToAdd("");
  }

  function handleAddInterested() {
    if (!interestedName.trim()) {
      setError("Indique ton nom.");
      return;
    }
    setError("");
    onAddInterested(interestedName.trim());
    setInterestedName("");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="max-h-[95vh] w-[calc(100%-1rem)] max-w-3xl overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl sm:max-h-[90vh] sm:w-[calc(100%-2rem)]"
    >
      <form onSubmit={handleSave} className="flex max-h-[95vh] flex-col gap-5 overflow-y-auto p-4 sm:max-h-[90vh] sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Modifier l'activité</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Les proposants et intéressés sont mis à jour immédiatement.</p>
          {initialDay && !isUndated && (
            <p className="mt-2 rounded-lg bg-surface-container p-3 text-sm text-on-surface-variant">
              Choisis le moment pour valider le déplacement vers ce jour.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="activity-detail-title">Titre</Label>
          <Input id="activity-detail-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <label className="flex items-start gap-2 rounded-lg border border-outline-variant p-3 text-sm">
          <input type="checkbox" checked={isUndated} onChange={(event) => setIsUndated(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
          <span>Je n'ai pas encore décidé quand faire mon activité</span>
        </label>
        {!isUndated && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-detail-day">Journée</Label>
              <DaySelect id="activity-detail-day" value={day} onChange={setDay} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-detail-moment">Moment de la journée</Label>
              <select id="activity-detail-moment" value={moment} onChange={(event) => setMoment(event.target.value as ActivityMoment | "")} required className={selectClassName}>
                <option value="" disabled>Choisir un moment</option>
                {ACTIVITY_MOMENTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
          </div>
        )}

        <div>
          <Label>Organisateurs / proposants</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {proposers.map((name) => (
              <PersonBadge key={normalizeParticipantName(name)} name={name} onRemove={() => onRemoveProposer(name)} removeLabel={`Retirer ${name} des proposants`} />
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <NameField value={proposerToAdd} onChange={setProposerToAdd} names={names} className="flex-1" />
            <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={handleAddProposer}><Plus aria-hidden="true" /> Ajouter</Button>
          </div>
        </div>

        <div>
          <Label>Personnes intéressées ({interested.length})</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {interested.map((name) => (
              <PersonBadge key={normalizeParticipantName(name)} name={name} onRemove={() => onRemoveInterested(name)} removeLabel={`Retirer ${name} des personnes intéressées`} />
            ))}
          </div>
          {interested.length === 0 && <p className="mt-2 text-sm text-on-surface-variant">Aucune personne intéressée pour le moment.</p>}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <NameField value={interestedName} onChange={setInterestedName} names={names} className="flex-1" />
            <Button type="button" variant="secondary" size="sm" className="shrink-0" onClick={handleAddInterested}><Heart aria-hidden="true" /> Ça m'intéresse</Button>
          </div>
        </div>

        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="destructive" onClick={onDelete}><Trash2 aria-hidden="true" /> Supprimer</Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Fermer</Button>
            <Button type="submit">Valider</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

interface ActivityCardProps {
  activity: Activity;
  isDragging: boolean;
  onOpen: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onRemoveProposer: (name: string) => void;
}

/** Résumé cliquable et draggable avec proposants et compteur d'intérêts. */
function ActivityCard({
  activity,
  isDragging,
  onOpen,
  onDragStart,
  onDragEnd,
  onRemoveProposer,
}: ActivityCardProps) {
  const isUndated = !activity.day || !activity.moment;
  const momentLabel = activity.moment ? ACTIVITY_MOMENTS.find((moment) => moment.id === activity.moment)?.label ?? activity.moment : "Moment à préciser";
  // Un ref évite que le clic qui suit un glisser rouvre la modale. Le timeout
  // réactive ensuite les clics normaux, y compris si aucun clic ne suit le drag.
  const draggingRef = useRef(false);

  function handleCardClick(event: ReactMouseEvent<HTMLElement>) {
    if (draggingRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onOpen();
  }

  return (
    <div
      draggable
      className={`cursor-pointer rounded-lg border border-outline-variant bg-background p-3 ${isDragging ? "opacity-50" : ""}`}
      onClick={handleCardClick}
      onDragStart={(event) => {
        draggingRef.current = true;
        event.dataTransfer.effectAllowed = "move";
        // dataTransfer transporte l'identifiant jusqu'au dépôt, même si l'état
        // React n'a pas encore été mis à jour par le rendu suivant.
        event.dataTransfer.setData("text/plain", activity.id);
        onDragStart();
      }}
      onDragEnd={() => {
        onDragEnd();
        window.setTimeout(() => {
          draggingRef.current = false;
        }, 0);
      }}
      title="Glisser pour changer de jour"
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          handleCardClick(event);
        }}
        aria-label={`Ouvrir ${activity.title}`}
        className="block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="block font-medium">{activity.title}</span></span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Modifier</span>
        </span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
        {isUndated ? <Badge variant="secondary">À dater</Badge> : <Badge variant="secondary">{momentLabel}</Badge>}
        <Badge
          variant="outline"
          className="inline-flex items-center gap-1"
          title={`${activity.interested.length} personne(s) « ça m'intéresse »`}
          aria-label={`${activity.interested.length} personne(s) « ça m'intéresse »`}
        >
          <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>{activity.interested.length}</span>
        </Badge>
      </div>
      <div className="mt-2 flex flex-col gap-2" onClick={(event) => event.stopPropagation()}>
        {activity.proposers.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {activity.proposers.map((name) => <PersonBadge key={normalizeParticipantName(name)} name={name} onRemove={() => onRemoveProposer(name)} removeLabel={`Retirer ${name} des proposants`} />)}
          </div>
        )}
        {activity.proposers.length === 0 && activity.interested.length === 0 && <span className="text-xs text-on-surface-variant">Aucune personne inscrite</span>}
      </div>
    </div>
  );
}

/** Section Activités avec résumés cliquables et modales de création/détail. */
export function ActivitiesSection({ data, setData, names }: WeekendSectionProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [activityDay, setActivityDay] = useState<DayId>("friday");
  const [activityUndated, setActivityUndated] = useState(false);
  const [detailActivityId, setDetailActivityId] = useState<string | null>(null);
  const [detailInitialDay, setDetailInitialDay] = useState<DayId | null>(null);
  const [draggedActivityId, setDraggedActivityId] = useState<string | null>(null);
  const [dragOverGroup, setDragOverGroup] = useState<ActivityGroupKey | null>(null);
  const detailActivity = data.activities.find((activity) => activity.id === detailActivityId) ?? null;

  /** Ouvre la création en préremplissant le jour de la colonne choisie. */
  function openAddActivity(day: DayId = "friday", undated = false) {
    setActivityDay(day);
    setActivityUndated(undated);
    setAddDialogOpen(true);
  }

  /** Ouvre la modale, éventuellement avec le jour demandé par un dépôt. */
  function openActivityDetail(activityId: string, initialDay: DayId | null = null) {
    setDetailInitialDay(initialDay);
    setDetailActivityId(activityId);
  }

  /** Ferme la modale et efface le jour temporaire lié à un glisser-déposer. */
  function closeActivityDetail() {
    setDetailActivityId(null);
    setDetailInitialDay(null);
  }

  /** Nettoie les deux états visuels après un dépôt ou un annulation du drag. */
  function finishDrag() {
    setDraggedActivityId(null);
    setDragOverGroup(null);
  }

  /** Déplace une activité ou demande le moment manquant avant de la dater. */
  function moveActivity(activityId: string, targetDay: DayId | null) {
    const activity = data.activities.find((item) => item.id === activityId);
    if (!activity) return;

    if (targetDay === null) {
      if (activity.day === null && activity.moment === null) return;
      setData((previous) => ({
        ...previous,
        activities: previous.activities.map((item) =>
          item.id === activityId ? { ...item, day: null, moment: null } : item,
        ),
      }));
      return;
    }

    // Une activité sans moment ne doit pas rester dans un état incomplet.
    // On préremplit donc le jour dans la modale et on attend le choix du moment.
    if (!activity.day || !activity.moment) {
      openActivityDetail(activityId, targetDay);
      return;
    }

    if (activity.day === targetDay) return;
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((item) =>
        item.id === activityId ? { ...item, day: targetDay } : item,
      ),
    }));
  }

  function saveNewActivity(values: ActivityFormValues) {
    setData((previous) => ({
      ...previous,
      activities: [
        ...previous.activities,
        {
          id: createId("activity"),
          day: values.day,
          moment: values.moment,
          title: values.title,
          proposers: addNameToList([], values.proposerToAdd),
          interested: [],
        },
      ],
    }));
    setAddDialogOpen(false);
  }

  function saveActivityDetails(values: ActivityDetailsValues) {
    if (!detailActivityId) return;
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((activity) =>
        activity.id === detailActivityId ? { ...activity, ...values } : activity,
      ),
    }));
    closeActivityDetail();
  }

  function addProposer(activityId: string, name: string) {
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((activity) => activity.id === activityId ? { ...activity, proposers: addNameToList(activity.proposers, name) } : activity),
    }));
  }

  function removeProposer(activityId: string, name: string) {
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((activity) => activity.id === activityId ? { ...activity, proposers: removeNameFromList(activity.proposers, name) } : activity),
    }));
  }

  function addInterested(activityId: string, name: string) {
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((activity) => activity.id === activityId ? { ...activity, interested: addNameToList(activity.interested, name) } : activity),
    }));
  }

  function removeInterested(activityId: string, name: string) {
    setData((previous) => ({
      ...previous,
      activities: previous.activities.map((activity) => activity.id === activityId ? { ...activity, interested: removeNameFromList(activity.interested, name) } : activity),
    }));
  }

  function deleteActivity(activity: Activity) {
    if (!window.confirm(`Supprimer l'activité « ${activity.title} » ?`)) return;
    setData((previous) => ({ ...previous, activities: previous.activities.filter((item) => item.id !== activity.id) }));
    closeActivityDetail();
  }

  return (
    <section id="activites" aria-labelledby="activities-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="activities-title" className="text-xl font-semibold tracking-tight">Activités</h2>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">Clique pour modifier. Sur desktop, glisse une carte vers une autre colonne ; sur mobile, passe par la modale.</p>
        </div>
        <Button type="button" onClick={() => openAddActivity()}><Plus aria-hidden="true" /> Proposer une activité</Button>
      </div>

      {/* Sur mobile les colonnes s'empilent ; dès lg, les quatre jours sont côte à côte. */}
      <div className="grid items-start gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-4">
        {ACTIVITY_GROUPS.map((group) => {
          const groupKey: ActivityGroupKey = group.id ?? "undated";
          const isDragOver = dragOverGroup === groupKey;
          const groupActivities = group.id === null
            ? data.activities.filter((activity) => !activity.day || !activity.moment)
            : data.activities
                .filter((activity) => activity.day === group.id && activity.moment !== null)
                .sort(compareActivitiesByMoment);
          return (
            <Card
              key={groupKey}
              className={`border-outline-variant bg-surface-lowest shadow-sm transition-colors ${isDragOver ? "border-primary bg-accent/40 ring-2 ring-primary/20" : ""}`}
              onDragOver={(event) => {
                // Sans preventDefault, le navigateur n'autorise pas le dépôt.
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setDragOverGroup((current) => current === groupKey ? current : groupKey);
              }}
              onDragLeave={(event) => {
                // Ne pas effacer le surlignage quand le pointeur change d'enfant.
                const nextTarget = event.relatedTarget as Node | null;
                if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
                  setDragOverGroup((current) => current === groupKey ? null : current);
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                const activityId = event.dataTransfer.getData("text/plain") || draggedActivityId;
                finishDrag();
                if (activityId) moveActivity(activityId, group.id);
              }}
            >
              <CardHeader className="flex-row items-center justify-between space-y-0 p-4 pb-3">
                <div><CardTitle className="text-base">{group.label}</CardTitle><CardDescription className="mt-1">{groupActivities.length} activité(s)</CardDescription></div>
                <Button type="button" variant="outline" size="sm" onClick={() => group.id === null ? openAddActivity("friday", true) : openAddActivity(group.id)}><Plus aria-hidden="true" /> Ajouter</Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 p-4 pt-0">
                {groupActivities.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    isDragging={draggedActivityId === activity.id}
                    onOpen={() => openActivityDetail(activity.id)}
                    onDragStart={() => setDraggedActivityId(activity.id)}
                    onDragEnd={finishDrag}
                    onRemoveProposer={(name) => removeProposer(activity.id, name)}
                  />
                ))}
                {groupActivities.length === 0 && <p className="text-sm text-on-surface-variant">{group.id === null ? "Aucune activité à dater." : "Aucune activité pour ce jour."}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AddActivityDialog
        open={addDialogOpen}
        defaultDay={activityDay}
        defaultUndated={activityUndated}
        names={names}
        onClose={() => setAddDialogOpen(false)}
        onSave={saveNewActivity}
      />
      <ActivityDetailDialog
        open={detailActivity !== null}
        activity={detailActivity}
        initialDay={detailInitialDay}
        names={names}
        onClose={closeActivityDetail}
        onSave={saveActivityDetails}
        onAddProposer={(name) => { if (detailActivityId) addProposer(detailActivityId, name); }}
        onRemoveProposer={(name) => { if (detailActivityId) removeProposer(detailActivityId, name); }}
        onAddInterested={(name) => { if (detailActivityId) addInterested(detailActivityId, name); }}
        onRemoveInterested={(name) => { if (detailActivityId) removeInterested(detailActivityId, name); }}
        onDelete={() => { if (detailActivity) deleteActivity(detailActivity); }}
      />
    </section>
  );
}
