// ============================================================
// frontend/src/weekend/types.ts — Modèles de la page collaborative.
//
// Ces types décrivent l'état JSON partagé par l'API Supabase.
// Les tableaux restent simples afin d'être sérialisables dans une seule ligne JSONB.
// ============================================================

import type { Dispatch, SetStateAction } from "react";
import type { ParticipantColorMap } from "./personColor";

/** Identifiants stables des trois journées du séjour. */
export type DayId = "friday" | "saturday" | "sunday";

/** Moment de la journée obligatoire pour une activité. */
export type ActivityMoment = "morning" | "afternoon" | "evening";

/** Catégorie visuelle d'une chambre ou d'un espace de couchage. */
export type RoomKind = "chambre" | "salon" | "autre";

/** Un lit peut avoir plusieurs places (double, queen-size, convertible...). */
export interface Bed {
  id: string;
  name: string;
  type: string;
  capacity: number;
  /** Un nom par place ; une chaîne vide signifie que la place est libre. */
  assignedTo: string[];
}

/** Une chambre regroupant ses lits et permettant le CRUD complet. */
export interface Room {
  id: string;
  name: string;
  kind: RoomKind;
  /** Avertissement optionnel affiché avec la chambre. */
  warning?: string;
  beds: Bed[];
}

/** Types de repas disponibles dans le formulaire et les résumés. */
export type MealType = "petit-dejeuner" | "midi" | "gouter" | "soir" | "autre";

/** Un repas rattaché à une journée, avec plusieurs inscrits possible. */
export interface Meal {
  id: string;
  day: DayId;
  type: MealType;
  title: string;
  /** Tous les cuisinier(ère)s/inscrits du repas, sans remplacement. */
  cooks: string[];
  /** Champ texte global au repas. */
  item: string;
}

/** Une activité proposée par une personne du groupe. */
export interface Activity {
  id: string;
  /** `null` signifie que le jour n'est pas encore décidé. */
  day: DayId | null;
  /** `null` signifie que le moment n'est pas encore décidé. */
  moment: ActivityMoment | null;
  title: string;
  /** Tous les proposants de l'activité, avec badges retirables. */
  proposers: string[];
  interested: string[];
}

/** Une voiture avec des trajets aller et/ou retour distincts. */
export interface Car {
  id: string;
  driver: string;
  seats: number;
  /** L'aller est activé par défaut pour conserver les anciennes voitures. */
  offersOutbound: boolean;
  /** Case « Je propose ma voiture au retour ». */
  offersReturn: boolean;
  /** Informations et passagers du trajet aller. */
  departurePoint: string;
  departureTime: string;
  passengers: string[];
  /** Informations et passagers du trajet retour, distincts de l'aller. */
  returnArrivalPoint: string;
  returnDepartureTime: string;
  returnPassengers: string[];
}

/** Sections disponibles pour classer le matériel à amener. */
export type MaterialCategory = "cuisine" | "mobilier" | "jeux" | "autres";

/** Un objet à transporter, sa catégorie et ses responsables. */
export interface Material {
  id: string;
  name: string;
  category: MaterialCategory;
  /** Un ou plusieurs responsables, avec badges retirables. */
  responsibles: string[];
}

/** Les deux moments de consommation proposés pour les boissons. */
export type DrinkCategory = "friday" | "other-days";

/** Une boisson à amener, sa catégorie et ses responsables. */
export interface Drink {
  id: string;
  name: string;
  category: DrinkCategory;
  /** Un ou plusieurs responsables, avec badges retirables. */
  responsibles: string[];
}

/** État complet persisté par la page « Week-end au gîte ». */
export interface WeekendData {
  rooms: Room[];
  meals: Meal[];
  drinks: Drink[];
  activities: Activity[];
  cars: Car[];
  materials: Material[];
  notes: string;
  notesAuthor: string;
  /** Couleurs uniques persistées dans le même objet JSON que les inscriptions. */
  participantColors: ParticipantColorMap;
  /** Marqueurs persistés des migrations one-shot, pour ne pas ressusciter des suppressions. */
  migrations?: {
    room2BabyBed?: boolean;
    room3SingleBed?: boolean;
    room3MezzanineType?: boolean;
    room4SingleBeds?: boolean;
    room5ToRoom6?: boolean;
    roomWarningsUpdated?: boolean;
    removeStandaloneRooms?: boolean;
    salonTvConversion?: boolean;
  };
}

/** Props communes aux sections : état partagé + suggestions dérivées. */
export interface WeekendSectionProps {
  data: WeekendData;
  setData: Dispatch<SetStateAction<WeekendData>>;
  /** Participants actuels, recalculés depuis toutes les inscriptions. */
  names: string[];
}
