// ============================================================
// frontend/src/weekend/components/CarpoolSection.tsx — Covoiturage.
//
// Les cartes sont des résumés cliquables. Une grande modale permet de modifier
// le conducteur, les places, les trajets aller/retour et les passagers de chaque
// volet. Le conducteur et les passagers sont mis à jour immédiatement ; les
// autres informations sont validées avec les boutons de la modale.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { Car, Pencil, Plus, Trash2, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createId } from "../data";
import { normalizeParticipantName } from "../personColor";
import { addNameToList, removeNameFromList } from "../personList";
import type { Car as CarType, WeekendSectionProps } from "../types";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

/** Identifie le volet concerné par une inscription de passager. */
type CarDirection = "outbound" | "return";

interface CarFormValues {
  driver: string;
  seats: number;
  offersOutbound: boolean;
  offersReturn: boolean;
  departurePoint: string;
  departureTime: string;
  returnArrivalPoint: string;
  returnDepartureTime: string;
}

type CarDetailsValues = Omit<CarFormValues, "driver">;

interface AddCarDialogProps {
  open: boolean;
  names: string[];
  onClose: () => void;
  onSave: (values: CarFormValues) => void;
}

/** Formulaire de création d'une voiture et de ses trajets. */
function AddCarDialog({ open, names, onClose, onSave }: AddCarDialogProps) {
  const [driver, setDriver] = useState("");
  const [seats, setSeats] = useState("4");
  const [offersOutbound, setOffersOutbound] = useState(true);
  const [offersReturn, setOffersReturn] = useState(false);
  const [departurePoint, setDeparturePoint] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [returnArrivalPoint, setReturnArrivalPoint] = useState("");
  const [returnDepartureTime, setReturnDepartureTime] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDriver("");
    setSeats("4");
    setOffersOutbound(true);
    setOffersReturn(false);
    setDeparturePoint("");
    setDepartureTime("");
    setReturnArrivalPoint("");
    setReturnDepartureTime("");
    setError("");
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numberOfSeats = Number(seats);
    if (!driver.trim()) {
      setError("Indique le nom du conducteur.");
      return;
    }
    if (!offersOutbound && !offersReturn) {
      setError("Sélectionne au moins un trajet : aller ou retour.");
      return;
    }
    if (offersOutbound && (!departurePoint.trim() || !departureTime)) {
      setError("Pour l'aller, renseigne le point de départ et l'heure.");
      return;
    }
    if (offersReturn && (!returnArrivalPoint.trim() || !returnDepartureTime)) {
      setError("Pour le retour, renseigne le point d'arrivée et l'heure de départ.");
      return;
    }
    if (!Number.isInteger(numberOfSeats) || numberOfSeats < 1 || numberOfSeats > 13) {
      setError("Le nombre de places doit être un entier entre 1 et 13.");
      return;
    }
    onSave({
      driver: driver.trim(),
      seats: numberOfSeats,
      offersOutbound,
      offersReturn,
      departurePoint: offersOutbound ? departurePoint.trim() : "",
      departureTime: offersOutbound ? departureTime : "",
      returnArrivalPoint: offersReturn ? returnArrivalPoint.trim() : "",
      returnDepartureTime: offersReturn ? returnDepartureTime : "",
    });
  }

  return (
    <Dialog open={open} onClose={onClose} className="max-h-[95vh] w-[calc(100%-1rem)] max-w-2xl overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl sm:max-h-[90vh] sm:w-[calc(100%-2rem)]">
      <form onSubmit={handleSubmit} className="flex max-h-[95vh] flex-col gap-5 overflow-y-auto p-4 sm:max-h-[90vh] sm:p-6">
        <div><h2 className="text-lg font-semibold">Ajouter une voiture</h2><p className="mt-1 text-sm text-on-surface-variant">Choisis les trajets proposés et renseigne leurs informations.</p></div>
        <NameField value={driver} onChange={setDriver} names={names} label="Ton nom (conducteur)" required />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="car-seats">Places disponibles</Label>
          <Input id="car-seats" type="number" min={1} max={13} step={1} value={seats} onChange={(event) => setSeats(event.target.value)} required />
          <p className="text-xs text-on-surface-variant">Ces places sont partagées entre l'aller et le retour.</p>
        </div>
        <fieldset className="flex flex-col gap-2 rounded-lg border border-outline-variant p-3">
          <legend className="px-1 text-sm font-medium">Trajets proposés</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={offersOutbound} onChange={(event) => setOffersOutbound(event.target.checked)} className="h-4 w-4 accent-primary" />Je propose ma voiture à l'aller</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={offersReturn} onChange={(event) => setOffersReturn(event.target.checked)} className="h-4 w-4 accent-primary" />Je propose ma voiture au retour</label>
        </fieldset>
        {offersOutbound && (
          <div className="flex flex-col gap-4 rounded-lg border border-outline-variant p-3">
            <h3 className="text-sm font-semibold">Aller</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5"><Label htmlFor="car-outbound-point">Point de départ</Label><Input id="car-outbound-point" value={departurePoint} onChange={(event) => setDeparturePoint(event.target.value)} placeholder="Ex. La Roche-sur-Yon" required /></div>
              <div className="flex flex-col gap-1.5"><Label htmlFor="car-outbound-time">Heure de départ</Label><Input id="car-outbound-time" type="time" value={departureTime} onChange={(event) => setDepartureTime(event.target.value)} required /></div>
            </div>
          </div>
        )}
        {offersReturn && (
          <div className="flex flex-col gap-4 rounded-lg border border-outline-variant p-3">
            <h3 className="text-sm font-semibold">Retour</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5"><Label htmlFor="car-return-point">Point d'arrivée</Label><Input id="car-return-point" value={returnArrivalPoint} onChange={(event) => setReturnArrivalPoint(event.target.value)} placeholder="Ex. Soullans" required /></div>
              <div className="flex flex-col gap-1.5"><Label htmlFor="car-return-time">Heure de départ</Label><Input id="car-return-time" type="time" value={returnDepartureTime} onChange={(event) => setReturnDepartureTime(event.target.value)} required /></div>
            </div>
          </div>
        )}
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Annuler</Button><Button type="submit">Ajouter la voiture</Button></div>
      </form>
    </Dialog>
  );
}

interface CarLegEditorProps {
  direction: CarDirection;
  title: "Aller" | "Retour";
  pointLabel: "Point de départ" | "Point d'arrivée";
  point: string;
  time: string;
  onPointChange: (value: string) => void;
  onTimeChange: (value: string) => void;
  passengers: string[];
  /** Nombre de places passager de la voiture (conducteur non compté). */
  seats: number;
  names: string[];
  onAddPassenger: (direction: CarDirection, name: string) => void;
  onRemovePassenger: (direction: CarDirection, name: string) => void;
}

/** Éditeur d'un trajet dans la modale, avec ses passagers additifs. */
function CarLegEditor({
  direction,
  title,
  pointLabel,
  point,
  time,
  onPointChange,
  onTimeChange,
  passengers,
  seats,
  names,
  onAddPassenger,
  onRemovePassenger,
}: CarLegEditorProps) {
  const [passengerName, setPassengerName] = useState("");
  // Voiture pleine pour ce trajet : on masque l'ajout, qui réapparaît dès
  // qu'un passager est retiré ou que le nombre de places augmente.
  const isFull = passengers.length >= seats;

  function handleAddPassenger() {
    if (!passengerName.trim() || isFull) return;
    onAddPassenger(direction, passengerName.trim());
    setPassengerName("");
  }

  return (
    <section aria-label={`Trajet ${title.toLocaleLowerCase("fr")}`} className="rounded-lg border border-outline-variant bg-background p-3">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3><Badge variant="outline">{title}</Badge></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`car-detail-${direction}-point`}>{pointLabel}</Label>
          <Input id={`car-detail-${direction}-point`} value={point} onChange={(event) => onPointChange(event.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`car-detail-${direction}-time`}>Heure de départ</Label>
          <Input id={`car-detail-${direction}-time`} type="time" value={time} onChange={(event) => onTimeChange(event.target.value)} required />
        </div>
      </div>
      <div className="mt-3">
        <div className="mb-2 flex items-center gap-2"><Users className="h-4 w-4 text-on-surface-variant" aria-hidden="true" /><h4 className="text-sm font-semibold">Passagers</h4></div>
        <div className="flex flex-wrap gap-1.5">
          {passengers.map((passenger) => (
            <PersonBadge key={normalizeParticipantName(passenger)} name={passenger} onRemove={() => onRemovePassenger(direction, passenger)} removeLabel={`Retirer ${passenger} du trajet ${title.toLocaleLowerCase("fr")}`} />
          ))}
        </div>
        {passengers.length === 0 && <p className="mt-1 text-sm text-on-surface-variant">Aucun passager pour ce trajet.</p>}
      </div>
      {isFull ? (
        <p className="mt-3 text-sm text-on-surface-variant">Voiture complète pour ce trajet ({seats} place(s)). Retire un passager pour libérer une place.</p>
      ) : (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <NameField value={passengerName} onChange={setPassengerName} names={names} className="flex-1" />
          <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={handleAddPassenger} disabled={!passengerName.trim()}><Plus aria-hidden="true" /> Ajouter comme passager</Button>
        </div>
      )}
    </section>
  );
}

interface CarDetailDialogProps {
  open: boolean;
  car: CarType | null;
  names: string[];
  onClose: () => void;
  onSave: (values: CarDetailsValues) => void;
  onChangeDriver: (driver: string) => void;
  onAddPassenger: (direction: CarDirection, name: string) => void;
  onRemovePassenger: (direction: CarDirection, name: string) => void;
  onDelete: () => void;
}

/** Grande modale de détail d'une voiture et de ses deux trajets. */
function CarDetailDialog({ open, car, names, onClose, onSave, onChangeDriver, onAddPassenger, onRemovePassenger, onDelete }: CarDetailDialogProps) {
  const [seats, setSeats] = useState("4");
  const [offersOutbound, setOffersOutbound] = useState(true);
  const [offersReturn, setOffersReturn] = useState(false);
  const [departurePoint, setDeparturePoint] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [returnArrivalPoint, setReturnArrivalPoint] = useState("");
  const [returnDepartureTime, setReturnDepartureTime] = useState("");
  const [error, setError] = useState("");
  const carId = car?.id;
  // Places passager vues dans la modale (état local, peut différer de la
  // valeur persistée avant « Valider »). Repli sur la valeur de la voiture.
  const parsedSeats = Number(seats);
  const visibleSeats =
    Number.isInteger(parsedSeats) && parsedSeats >= 1 && parsedSeats <= 13
      ? parsedSeats
      : car?.seats ?? 1;

  useEffect(() => {
    if (!open || !car) return;
    setSeats(String(car.seats));
    setOffersOutbound(car.offersOutbound);
    setOffersReturn(car.offersReturn);
    setDeparturePoint(car.departurePoint);
    setDepartureTime(car.departureTime);
    setReturnArrivalPoint(car.returnArrivalPoint);
    setReturnDepartureTime(car.returnDepartureTime);
    setError("");
    // Les passagers et le conducteur peuvent changer sans réinitialiser les
    // autres champs en cours de saisie dans la modale.
  }, [open, carId]);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numberOfSeats = Number(seats);
    if (!car?.driver.trim()) {
      setError("Indique le nom du conducteur.");
      return;
    }
    if (!offersOutbound && !offersReturn) {
      setError("Sélectionne au moins un trajet : aller ou retour.");
      return;
    }
    if (offersOutbound && (!departurePoint.trim() || !departureTime)) {
      setError("Pour l'aller, renseigne le point de départ et l'heure.");
      return;
    }
    if (offersReturn && (!returnArrivalPoint.trim() || !returnDepartureTime)) {
      setError("Pour le retour, renseigne le point d'arrivée et l'heure de départ.");
      return;
    }
    if (!Number.isInteger(numberOfSeats) || numberOfSeats < 1 || numberOfSeats > 13) {
      setError("Le nombre de places doit être un entier entre 1 et 13.");
      return;
    }
    onSave({
      seats: numberOfSeats,
      offersOutbound,
      offersReturn,
      departurePoint: offersOutbound ? departurePoint.trim() : "",
      departureTime: offersOutbound ? departureTime : "",
      returnArrivalPoint: offersReturn ? returnArrivalPoint.trim() : "",
      returnDepartureTime: offersReturn ? returnDepartureTime : "",
    });
    onClose();
  }

  return (
    <Dialog open={open} onClose={onClose} className="max-h-[95vh] w-[calc(100%-1rem)] max-w-3xl overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl sm:max-h-[90vh] sm:w-[calc(100%-2rem)]">
      <form onSubmit={handleSave} className="flex max-h-[95vh] flex-col gap-5 overflow-y-auto p-4 sm:max-h-[90vh] sm:p-6">
        <div><h2 className="text-lg font-semibold">Modifier la voiture</h2><p className="mt-1 text-sm text-on-surface-variant">Le conducteur et les passagers sont mis à jour immédiatement.</p></div>
        <NameField
          value={car?.driver ?? ""}
          onChange={onChangeDriver}
          names={names}
          label="Ton nom (conducteur)"
          showBadge
          onRemoveBadge={() => onChangeDriver("")}
          badgeRemoveLabel={`Retirer ${car?.driver ?? ""} de la voiture`}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="car-detail-seats">Places disponibles</Label>
          <Input id="car-detail-seats" type="number" min={1} max={13} step={1} value={seats} onChange={(event) => setSeats(event.target.value)} required />
          <p className="text-xs text-on-surface-variant">Ces places sont partagées entre l'aller et le retour.</p>
        </div>
        <fieldset className="flex flex-col gap-2 rounded-lg border border-outline-variant p-3">
          <legend className="px-1 text-sm font-medium">Trajets proposés</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={offersOutbound} onChange={(event) => setOffersOutbound(event.target.checked)} className="h-4 w-4 accent-primary" />Je propose ma voiture à l'aller</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={offersReturn} onChange={(event) => setOffersReturn(event.target.checked)} className="h-4 w-4 accent-primary" />Je propose ma voiture au retour</label>
        </fieldset>
        {offersOutbound && (
          <CarLegEditor
            direction="outbound"
            title="Aller"
            pointLabel="Point de départ"
            point={departurePoint}
            time={departureTime}
            onPointChange={setDeparturePoint}
            onTimeChange={setDepartureTime}
            passengers={car?.passengers ?? []}
            seats={visibleSeats}
            names={names}
            onAddPassenger={onAddPassenger}
            onRemovePassenger={onRemovePassenger}
          />
        )}
        {offersReturn && (
          <CarLegEditor
            direction="return"
            title="Retour"
            pointLabel="Point d'arrivée"
            point={returnArrivalPoint}
            time={returnDepartureTime}
            onPointChange={setReturnArrivalPoint}
            onTimeChange={setReturnDepartureTime}
            passengers={car?.returnPassengers ?? []}
            seats={visibleSeats}
            names={names}
            onAddPassenger={onAddPassenger}
            onRemovePassenger={onRemovePassenger}
          />
        )}
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="destructive" onClick={onDelete}><Trash2 aria-hidden="true" /> Supprimer</Button>
          <div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Fermer</Button><Button type="submit">Valider</Button></div>
        </div>
      </form>
    </Dialog>
  );
}

interface CarCardProps {
  car: CarType;
  onOpen: () => void;
  onRemoveDriver: () => void;
  onRemovePassenger: (direction: CarDirection, name: string) => void;
}

/** Résumé cliquable d'une voiture avec conducteur, direction et passagers. */
function CarCard({ car, onOpen, onRemoveDriver, onRemovePassenger }: CarCardProps) {
  const directionLabel = car.offersOutbound && car.offersReturn
    ? "Aller + retour"
    : car.offersReturn
      ? "Retour"
      : car.offersOutbound
        ? "Aller"
        : "Aucun trajet";

  return (
    <div className="cursor-pointer w-full min-w-0 max-w-full rounded-lg border border-outline-variant bg-surface-lowest p-4" onClick={onOpen}>
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary"><Car className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1" onClick={(event) => event.stopPropagation()}>
          <div className="flex flex-wrap items-center gap-2">
            {car.driver ? <PersonBadge name={car.driver} onRemove={onRemoveDriver} removeLabel={`Retirer ${car.driver} de la voiture`} /> : <span className="text-sm text-on-surface-variant">Conducteur à définir</span>}
            <Badge variant="secondary">{directionLabel}</Badge>
          </div>
          <p className="mt-1 text-xs text-on-surface-variant">{car.seats} place(s)</p>
        </div>
        <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={(event) => { event.stopPropagation(); onOpen(); }}><Pencil aria-hidden="true" /> Modifier</Button>
      </div>
      <div className="mt-3 flex flex-col gap-2" onClick={(event) => event.stopPropagation()}>
        {car.offersOutbound && (
          <div>
            <p className="mb-1 text-xs font-semibold">Aller</p>
            <div className="flex flex-wrap gap-1.5">
              {car.passengers.map((passenger) => <PersonBadge key={normalizeParticipantName(passenger)} name={passenger} onRemove={() => onRemovePassenger("outbound", passenger)} removeLabel={`Retirer ${passenger} du trajet aller`} />)}
              {car.passengers.length === 0 && <span className="text-xs text-on-surface-variant">Aucun passager</span>}
            </div>
          </div>
        )}
        {car.offersReturn && (
          <div>
            <p className="mb-1 text-xs font-semibold">Retour</p>
            <div className="flex flex-wrap gap-1.5">
              {car.returnPassengers.map((passenger) => <PersonBadge key={normalizeParticipantName(passenger)} name={passenger} onRemove={() => onRemovePassenger("return", passenger)} removeLabel={`Retirer ${passenger} du trajet retour`} />)}
              {car.returnPassengers.length === 0 && <span className="text-xs text-on-surface-variant">Aucun passager</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Section covoiturage avec résumés cliquables et modales de création/détail. */
export function CarpoolSection({ data, setData, names }: WeekendSectionProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [detailCarId, setDetailCarId] = useState<string | null>(null);
  const detailCar = data.cars.find((car) => car.id === detailCarId) ?? null;

  function saveNewCar(values: CarFormValues) {
    setData((previous) => ({
      ...previous,
      cars: [...previous.cars, { id: createId("car"), ...values, passengers: [], returnPassengers: [] }],
    }));
    setAddDialogOpen(false);
  }

  function saveCarDetails(values: CarDetailsValues) {
    if (!detailCarId) return;
    setData((previous) => ({
      ...previous,
      cars: previous.cars.map((car) => {
        if (car.id !== detailCarId) return car;
        return {
          ...car,
          ...values,
          passengers: values.offersOutbound ? car.passengers : [],
          returnPassengers: values.offersReturn ? car.returnPassengers : [],
        };
      }),
    }));
    setDetailCarId(null);
  }

  function updateDriver(carId: string, driver: string) {
    setData((previous) => ({
      ...previous,
      cars: previous.cars.map((car) => car.id === carId ? { ...car, driver } : car),
    }));
  }

  function removeDriver(carId: string) {
    updateDriver(carId, "");
  }

  function addPassenger(carId: string, direction: CarDirection, name: string) {
    setData((previous) => ({
      ...previous,
      cars: previous.cars.map((car) => {
        if (car.id !== carId) return car;
        // La modale peut réactiver un trajet avant « Valider » : son état local
        // est alors plus récent que la voiture persistée dans le parent.
        // Le formulaire n’affiche le volet que s’il est actif, donc ces gardes
        // seraient injustes et bloqueraient l’ajout du passager.
        if (direction === "outbound") {
          return { ...car, passengers: addNameToList(car.passengers, name) };
        }
        return { ...car, returnPassengers: addNameToList(car.returnPassengers, name) };
      }),
    }));
  }

  function removePassenger(carId: string, direction: CarDirection, name: string) {
    setData((previous) => ({
      ...previous,
      cars: previous.cars.map((car) => {
        if (car.id !== carId) return car;
        if (direction === "outbound") return { ...car, passengers: removeNameFromList(car.passengers, name) };
        return { ...car, returnPassengers: removeNameFromList(car.returnPassengers, name) };
      }),
    }));
  }

  function deleteCar(car: CarType) {
    if (!window.confirm(`Supprimer la voiture de ${car.driver} ?`)) return;
    setData((previous) => ({ ...previous, cars: previous.cars.filter((item) => item.id !== car.id) }));
    setDetailCarId(null);
  }

  return (
    <section id="covoiturage" aria-labelledby="carpool-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2"><Car className="h-5 w-5 text-primary" aria-hidden="true" /><h2 id="carpool-title" className="text-xl font-semibold tracking-tight">Covoiturage</h2></div>
        </div>
        <Button type="button" onClick={() => setAddDialogOpen(true)}><Plus aria-hidden="true" /> Ajouter une voiture</Button>
      </div>
      {data.cars.length === 0 ? (
        <Card className="border-dashed border-outline-variant bg-surface-lowest shadow-none"><CardContent className="flex flex-col items-center gap-3 p-8 text-center"><Car className="h-8 w-8 text-on-surface-variant" aria-hidden="true" /><p className="text-sm text-on-surface-variant">Aucune voiture proposée. Sois le premier à organiser les trajets !</p><Button type="button" variant="outline" onClick={() => setAddDialogOpen(true)}>Proposer une voiture</Button></CardContent></Card>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {data.cars.map((car) => (
            <CarCard
              key={car.id}
              car={car}
              onOpen={() => setDetailCarId(car.id)}
              onRemoveDriver={() => removeDriver(car.id)}
              onRemovePassenger={(direction, name) => removePassenger(car.id, direction, name)}
            />
          ))}
        </div>
      )}
      <AddCarDialog open={addDialogOpen} names={names} onClose={() => setAddDialogOpen(false)} onSave={saveNewCar} />
      <CarDetailDialog
        open={detailCar !== null}
        car={detailCar}
        names={names}
        onClose={() => setDetailCarId(null)}
        onSave={saveCarDetails}
        onChangeDriver={(driver) => { if (detailCarId) updateDriver(detailCarId, driver); }}
        onAddPassenger={(direction, name) => { if (detailCarId) addPassenger(detailCarId, direction, name); }}
        onRemovePassenger={(direction, name) => { if (detailCarId) removePassenger(detailCarId, direction, name); }}
        onDelete={() => { if (detailCar) deleteCar(detailCar); }}
      />
    </section>
  );
}
