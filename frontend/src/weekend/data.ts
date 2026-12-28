// ============================================================
// frontend/src/weekend/data.ts — Données initiales et migrations du week-end.
//
// La page utilise useWeekendRemoteData pour lire/écrire l'API Supabase.
// loadWeekendData et saveWeekendData restent uniquement des helpers legacy
// pour une éventuelle import localStorage ; ils ne sont plus utilisés par la page.
// ============================================================

import type {
  Activity,
  ActivityMoment,
  Bed,
  DayId,
  Drink,
  DrinkCategory,
  Meal,
  Material,
  MaterialCategory,
  Room,
  RoomKind,
  WeekendData,
} from "./types";

export const WEEKEND_STORAGE_KEY = "mystack-weekend-gite-v1";

/** Nouvelle formulation commune aux chambres concernées. */
const FAMILY_ROOM_WARNING = "Ces chambres-là sont pour parents et enfants";

/** Avertissement propre au canapé convertible devenu Salon TV. */
const SALON_TV_WARNING = "Le canapé devrait être replié tous les jours.";

/** Avertissements des chambres, rattachés à leurs identifiants stables. */
const ROOM_WARNINGS: Record<string, string> = {
  "room-1": FAMILY_ROOM_WARNING,
  "room-2": FAMILY_ROOM_WARNING,
  "room-4": FAMILY_ROOM_WARNING,
  // room-5 est l'identifiant interne de la chambre affichée « Chambre 6 ».
  "room-5": FAMILY_ROOM_WARNING,
};

/** Chambres dont l'avertissement doit être retiré par la migration. */
const ROOM_WARNING_REMOVALS = new Set(["room-3"]);

/** Entrées de premier niveau supprimées du séjour, sans toucher aux lits internes. */
const REMOVED_STANDALONE_ROOM_IDS = new Set(["room-tv", "room-baby"]);

/** Identifiant stable du lit bébé ajouté à la chambre 2. */
const ROOM_2_BABY_BED_ID = "bed-room-2-baby";

/** Identifiant stable du lit une place de la chambre 3, conservé pour les migrations. */
const ROOM_3_SINGLE_BED_ID = "bed-room-3-single";

/** Identifiant du mezzanine historique de la chambre 4. */
const ROOM_4_MEZZANINE_BED_ID = "bed-single-mezzanine";

/** Identifiant stable du canapé convertible de l'entrée Salon / Salon TV. */
const SALON_CONVERTIBLE_BED_ID = "bed-convertible";

/** Identifiant stable du queen-size qui remplace les lits de l'ancienne chambre 5. */
const ROOM_6_QUEEN_BED_ID = "bed-room-6-queen";

/** État initial des deux lits simples de l'ancienne chambre 5. */
const ROOM_5_ORIGINAL_BEDS = [
  { id: "bed-single-4", name: "Lit simple 1" },
  { id: "bed-single-5", name: "Lit simple 2" },
] as const;

/** Ancien format de repas : un seul `cook` texte au lieu du tableau `cooks`. */
type StoredMeal = Meal & { cook?: string };

/** Format toléré pour les matériaux : ancienne catégorie et responsable unique possibles. */
type StoredMaterial = Omit<Material, "category" | "responsibles"> & {
  category?: MaterialCategory | "boissons";
  responsibles?: string[];
  responsible?: string;
};

/** Format toléré pour les boissons, notamment lors de la lecture d'anciennes données. */
type StoredDrink = Omit<Drink, "category" | "responsibles"> & {
  category?: DrinkCategory;
  responsibles?: string[];
  responsible?: string;
};

/** Ancien format d'activité : un seul proposant texte. */
type StoredActivity = Activity & { proposer?: string };

/** Libellés affichés pour les trois journées, sans dates ni horaires. */
export const DAYS: Array<{ id: DayId; label: string; shortLabel: string }> = [
  { id: "friday", label: "Vendredi", shortLabel: "Ven" },
  { id: "saturday", label: "Samedi", shortLabel: "Sam" },
  { id: "sunday", label: "Dimanche", shortLabel: "Dim" },
];

/** Moments obligatoirement proposés pour les activités. */
export const ACTIVITY_MOMENTS: Array<{ id: ActivityMoment; label: string }> = [
  { id: "morning", label: "Matin" },
  { id: "afternoon", label: "Après-midi" },
  { id: "evening", label: "Soirée" },
];

/** Vérifie une valeur lue depuis le stockage ou l'API avant de la conserver. */
export function isActivityMoment(value: unknown): value is ActivityMoment {
  return value === "morning" || value === "afternoon" || value === "evening";
}

/** Sections et titres affichés dans la liste du matériel. */
export const MATERIAL_CATEGORIES: Array<{ id: MaterialCategory; label: string }> = [
  { id: "cuisine", label: "Matériel de cuisine" },
  { id: "mobilier", label: "Mobilier" },
  { id: "jeux", label: "Jeux" },
  { id: "autres", label: "Autres" },
];

/** Vérifie une catégorie lue depuis le stockage ou l'API. */
export function isMaterialCategory(value: unknown): value is MaterialCategory {
  return MATERIAL_CATEGORIES.some((category) => category.id === value);
}

/** Les deux sections disponibles pour classer les boissons. */
export const DRINK_CATEGORIES: Array<{ id: DrinkCategory; label: string }> = [
  { id: "friday", label: "Premier jour (vendredi)" },
  { id: "other-days", label: "Autres jours (samedi & dimanche)" },
];

/** Vérifie une catégorie de boisson lue depuis une donnée persistée. */
export function isDrinkCategory(value: unknown): value is DrinkCategory {
  return DRINK_CATEGORIES.some((category) => category.id === value);
}

/** Devine une catégorie pour les objets enregistrés avant l'ajout des sections. */
function inferMaterialCategory(name: string): MaterialCategory {
  const normalizedName = name.toLocaleLowerCase("fr");
  if (normalizedName.includes("cuisine") || normalizedName.includes("ustensile")) return "cuisine";
  if (normalizedName.includes("chaise") || normalizedName.includes("table")) return "mobilier";
  if (normalizedName.includes("jeu") || normalizedName.includes("carte")) return "jeux";
  return "autres";
}

/** Normalise un matériel et migre l'ancienne catégorie « boissons » vers « autres ». */
function normalizeStoredMaterial(material: StoredMaterial): Material {
  const { responsible, ...materialWithoutLegacyResponsible } = material;
  const category: MaterialCategory =
    material.category === "boissons"
      ? "autres"
      : isMaterialCategory(material.category)
        ? material.category
        : inferMaterialCategory(material.name);
  return {
    ...materialWithoutLegacyResponsible,
    category,
    responsibles: Array.isArray(material.responsibles)
      ? material.responsibles
      : responsible?.trim()
        ? [responsible]
        : [],
  };
}

/** Normalise une boisson sans perdre ses responsables existants. */
function normalizeStoredDrink(drink: StoredDrink): Drink {
  const { responsible, ...drinkWithoutLegacyResponsible } = drink;
  return {
    ...drinkWithoutLegacyResponsible,
    category: isDrinkCategory(drink.category) ? drink.category : "friday",
    responsibles: Array.isArray(drink.responsibles)
      ? drink.responsibles
      : responsible?.trim()
        ? [responsible]
        : [],
  };
}

/** Crée un identifiant lisible, avec un repli pour les navigateurs anciens. */
export function createId(prefix: string): string {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${randomPart}`;
}

/** Fabrique un lit avec autant d'emplacements vides que de places. */
function makeBed(id: string, name: string, type: string, capacity = 1): Bed {
  return {
    id,
    name,
    type,
    capacity,
    assignedTo: Array.from({ length: capacity }, () => ""),
  };
}

/** Vérifie aussi le nom pour éviter un doublon si un lit similaire existait déjà. */
function hasRoom2BabyBed(room: Room): boolean {
  const normalizedName = "lit bébé";
  return room.beds.some((bed) =>
    bed.id === ROOM_2_BABY_BED_ID ||
    bed.name.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr") === normalizedName,
  );
}

/** Ajoute le lit bébé une seule fois, sans toucher aux autres lits de la chambre. */
function withRoom2BabyBed(room: Room): Room {
  if (room.id !== "room-2" || hasRoom2BabyBed(room)) return room;
  return {
    ...room,
    beds: [
      ...room.beds,
      makeBed(ROOM_2_BABY_BED_ID, "Lit bébé", "Lit bébé"),
    ],
  };
}

/** Vérifie l'identifiant et le libellé pour éviter un doublon dans la chambre 3. */
function hasRoom3SingleBed(room: Room): boolean {
  const normalizedName = "1 place";
  return room.beds.some((bed) =>
    bed.id === ROOM_3_SINGLE_BED_ID ||
    bed.name.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr") === normalizedName,
  );
}

/** Ajoute le lit une place mezzanine une seule fois, sans toucher au queen-size. */
function withRoom3SingleBed(room: Room): Room {
  if (room.id !== "room-3" || hasRoom3SingleBed(room)) return room;
  return {
    ...room,
    beds: [
      ...room.beds,
      makeBed(ROOM_3_SINGLE_BED_ID, "1 place", "Lit mezzanine", 1),
    ],
  };
}

/** Met à jour uniquement le type du lit historique de la chambre 3. */
function withRoom3MezzanineType(room: Room): Room {
  if (room.id !== "room-3") return room;
  let changed = false;
  const beds = room.beds.map((bed) => {
    if (
      bed.id !== ROOM_3_SINGLE_BED_ID ||
      bed.type.trim().toLocaleLowerCase("fr") !== "lit simple"
    ) {
      return bed;
    }
    changed = true;
    // Conserver l'identifiant, le nom, la capacité et les attributions.
    return { ...bed, type: "Lit mezzanine" };
  });
  return changed ? { ...room, beds } : room;
}

/** Repère le mezzanine historique, même si son libellé a été modifié. */
function isRoom4MezzanineBed(bed: Bed): boolean {
  const label = `${bed.name} ${bed.type}`.toLocaleLowerCase("fr");
  return bed.id === ROOM_4_MEZZANINE_BED_ID || label.includes("mezzanine");
}

/** Retire le mezzanine et un éventuel troisième lit, sans jamais ajouter de lit. */
function withRoom4TwoSingleBeds(room: Room): Room {
  if (room.id !== "room-4") return room;
  const beds = room.beds
    .filter((bed) => !isRoom4MezzanineBed(bed))
    .slice(0, 2);
  if (beds.length === room.beds.length) return room;
  // Les attributions du lit retiré disparaissent avec lui ; les autres sont conservées.
  return { ...room, beds };
}

/** Reconnaît l'état initial exact des deux lits simples, hors attributions. */
function hasOriginalRoom5Beds(room: Room): boolean {
  return room.beds.length === ROOM_5_ORIGINAL_BEDS.length &&
    room.beds.every((bed, index) => {
      const original = ROOM_5_ORIGINAL_BEDS[index];
      if (!original) return false;
      return bed.id === original.id &&
        bed.name === original.name &&
        bed.type === "Lit simple" &&
        bed.capacity === 1;
    });
}

/** Renomme l'ancienne chambre 5 et ne remplace ses lits que s'ils sont intacts. */
function withRoom6QueenBed(room: Room): Room {
  if (room.id !== "room-5") return room;
  const shouldRename = room.name === "Chambre 5";
  const shouldReplaceBeds = hasOriginalRoom5Beds(room) &&
    (shouldRename || room.name === "Chambre 6");
  if (!shouldRename && !shouldReplaceBeds) return room;
  return {
    ...room,
    name: shouldRename ? "Chambre 6" : room.name,
    // Le nouveau queen-size a deux places libres : les anciennes attributions disparaissent.
    beds: shouldReplaceBeds
      ? [makeBed(ROOM_6_QUEEN_BED_ID, "Lit queen-size", "Lit queen-size", 2)]
      : room.beds,
  };
}

/** Vérifie que l'entrée Salon contient encore son canapé convertible d'origine. */
function hasOriginalSalonBed(room: Room): boolean {
  if (room.beds.length !== 1) return false;
  const bed = room.beds[0];
  return !!bed &&
    bed.id === SALON_CONVERTIBLE_BED_ID &&
    bed.name === "Canapé convertible" &&
    bed.type === "Canapé convertible" &&
    bed.capacity === 2;
}

/** Transforme le Salon en Salon TV sans recréer de lit ni dupliquer l'entrée. */
function withSalonTvConversion(room: Room): Room {
  if (room.id !== "room-living" || room.kind !== "salon" || !hasOriginalSalonBed(room)) {
    return room;
  }
  if (room.name !== "Salon" && room.name !== "Salon TV") return room;
  if (room.name === "Salon TV" && room.warning === SALON_TV_WARNING) return room;
  // Le lit et ses attributions sont conservés ; seule la présentation change.
  return { ...room, name: "Salon TV", warning: SALON_TV_WARNING };
}

/** Ajoute l'avertissement par défaut sans écraser une note personnalisée. */
function withDefaultRoomWarning(room: Room): Room {
  const warning = room.warning ?? ROOM_WARNINGS[room.id];
  return warning ? { ...room, warning } : room;
}

/** Applique une seule fois la nouvelle politique d'avertissements des chambres. */
function withUpdatedRoomWarnings(room: Room): Room {
  const warning = ROOM_WARNINGS[room.id];
  if (warning) {
    return room.warning === warning ? room : { ...room, warning };
  }

  if (ROOM_WARNING_REMOVALS.has(room.id) && room.warning !== undefined) {
    const updatedRoom = { ...room };
    delete updatedRoom.warning;
    return updatedRoom;
  }
  return room;
}

/** Fabrique une chambre avec ses lits et son avertissement éventuel. */
function makeRoom(id: string, name: string, kind: RoomKind, beds: Bed[], warning?: string): Room {
  return withDefaultRoomWarning({
    id,
    name,
    kind,
    beds,
    ...(warning !== undefined ? { warning } : {}),
  });
}

/**
 * Retourne les données de départ du séjour.
 * Les capacités reflètent les couchages conservés : doubles/queen-size (2),
 * lits simples et mezzanines (1), canapé convertible (2) et lit bébé (1). Le groupe
 * compte 13 personnes, mais toutes les places physiques ne sont pas forcément utilisées.
 */
export function createInitialData(): WeekendData {
  return {
    rooms: [
      makeRoom("room-1", "Chambre 1", "chambre", [
        makeBed("bed-double", "Lit double standard", "Lit double", 2),
      ]),
      makeRoom("room-2", "Chambre 2", "chambre", [
        makeBed("bed-queen-2", "Lit queen-size", "Lit queen-size", 2),
        makeBed(ROOM_2_BABY_BED_ID, "Lit bébé", "Lit bébé"),
      ]),
      makeRoom("room-3", "Chambre 3", "chambre", [
        makeBed("bed-queen-3", "Lit queen-size", "Lit queen-size", 2),
        makeBed(ROOM_3_SINGLE_BED_ID, "1 place", "Lit mezzanine", 1),
      ]),
      makeRoom("room-4", "Chambre 4", "chambre", [
        makeBed("bed-single-1", "Lit simple 1", "Lit simple"),
        makeBed("bed-single-2", "Lit simple 2", "Lit simple"),
      ]),
      makeRoom("room-5", "Chambre 6", "chambre", [
        makeBed(ROOM_6_QUEEN_BED_ID, "Lit queen-size", "Lit queen-size", 2),
      ]),
      makeRoom("room-living", "Salon TV", "salon", [
        makeBed(SALON_CONVERTIBLE_BED_ID, "Canapé convertible", "Canapé convertible", 2),
      ], SALON_TV_WARNING),
    ],
    // Version production : seules la structure des chambres et des lits est préremplie.
    meals: [],
    drinks: [],
    activities: [],
    cars: [],
    materials: [],
    notes: "",
    notesAuthor: "",
    participantColors: {},
    // Les données neuves contiennent déjà ces lits : les migrations sont terminées.
    migrations: {
      room2BabyBed: true,
      room3SingleBed: true,
      room3MezzanineType: true,
      room4SingleBeds: true,
      room5ToRoom6: true,
      roomWarningsUpdated: true,
      removeStandaloneRooms: true,
      salonTvConversion: true,
    },
  };
}

/**
 * Normalise un état JSON reçu de l'API sans modifier les migrations locales.
 * Les tableaux absents retombent sur des valeurs sûres et les couleurs sur {}.
 */
export function normalizeWeekendData(value: unknown): WeekendData {
  const initial = createInitialData();
  if (!value || typeof value !== "object" || Array.isArray(value)) return initial;
  const candidate = value as Partial<WeekendData>;
  const colors = candidate.participantColors;
  const migrations = candidate.migrations;

  return {
    ...initial,
    ...candidate,
    rooms: Array.isArray(candidate.rooms) ? candidate.rooms : initial.rooms,
    meals: Array.isArray(candidate.meals) ? candidate.meals : [],
    drinks: Array.isArray(candidate.drinks)
      ? (candidate.drinks as StoredDrink[]).map(normalizeStoredDrink)
      : [],
    activities: Array.isArray(candidate.activities) ? candidate.activities : [],
    cars: Array.isArray(candidate.cars) ? candidate.cars : [],
    // La normalisation migre aussi l'ancienne catégorie « boissons » du matériel.
    materials: Array.isArray(candidate.materials)
      ? (candidate.materials as StoredMaterial[]).map(normalizeStoredMaterial)
      : [],
    notes: typeof candidate.notes === "string" ? candidate.notes : initial.notes,
    notesAuthor: typeof candidate.notesAuthor === "string" ? candidate.notesAuthor : initial.notesAuthor,
    participantColors:
      colors && typeof colors === "object" && !Array.isArray(colors) ? colors : {},
    migrations:
      migrations && typeof migrations === "object" && !Array.isArray(migrations)
        ? migrations
        : initial.migrations,
  };
}

/**
 * Ajuste le tableau des attributions quand la capacité d'un lit change.
 * Les noms des places conservées sont gardés ; les places supprimées sont oubliées.
 */
export function resizeAssignments(assignedTo: string[], capacity: number): string[] {
  return Array.from({ length: capacity }, (_, index) => assignedTo[index] ?? "");
}

/**
 * Lit les données locales sans faire planter la page si le stockage est vide,
 * corrompu ou indisponible (navigation privée, quota, etc.).
 */
export function loadWeekendData(): WeekendData {
  const initial = createInitialData();
  try {
    const raw = localStorage.getItem(WEEKEND_STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<WeekendData>;
    if (!parsed || typeof parsed !== "object") return initial;

    // Sans marqueur, les données sont anciennes : on peut ajouter les lits manquants.
    // Les marqueurs seront persistés pour ne pas réajouter les lits après suppression.
    const migrateRoom2BabyBed = !parsed.migrations?.room2BabyBed;
    const migrateRoom3SingleBed = !parsed.migrations?.room3SingleBed;
    const migrateRoom3MezzanineType = !parsed.migrations?.room3MezzanineType;
    const migrateRoom4SingleBeds = !parsed.migrations?.room4SingleBeds;
    const migrateRoom5ToRoom6 = !parsed.migrations?.room5ToRoom6;
    const migrateRoomWarnings = !parsed.migrations?.roomWarningsUpdated;
    const migrateStandaloneRoomRemoval = !parsed.migrations?.removeStandaloneRooms;
    const migrateSalonTvConversion = !parsed.migrations?.salonTvConversion;
    // La conversion du Salon termine aussi le nettoyage des anciennes entrées.
    const shouldRemoveStandaloneRooms = migrateStandaloneRoomRemoval || migrateSalonTvConversion;

    // Le merger avec les valeurs initiales évite un écran cassé après une
    // évolution du modèle. Les tableaux sont vérifiés avant d'être utilisés.
    return {
      rooms: Array.isArray(parsed.rooms)
        ? parsed.rooms
            .filter((room) =>
              !shouldRemoveStandaloneRooms || !REMOVED_STANDALONE_ROOM_IDS.has(room.id),
            )
            .map((room) => {
              // On mappe uniquement les chambres existantes : aucune chambre supprimée
              // n'est recréée pendant ces migrations.
              let migratedRoom = room;
              // Les avertissements sont migrés une seule fois.
              if (migrateRoomWarnings) migratedRoom = withUpdatedRoomWarnings(migratedRoom);
              if (migrateRoom2BabyBed) migratedRoom = withRoom2BabyBed(migratedRoom);
              if (migrateRoom3SingleBed) migratedRoom = withRoom3SingleBed(migratedRoom);
              if (migrateRoom3MezzanineType) migratedRoom = withRoom3MezzanineType(migratedRoom);
              if (migrateRoom4SingleBeds) migratedRoom = withRoom4TwoSingleBeds(migratedRoom);
              if (migrateRoom5ToRoom6) migratedRoom = withRoom6QueenBed(migratedRoom);
              if (migrateSalonTvConversion) migratedRoom = withSalonTvConversion(migratedRoom);
              return migratedRoom;
            })
        : initial.rooms,
      meals: Array.isArray(parsed.meals)
        ? (parsed.meals as StoredMeal[]).map((meal) => {
            const { cook, ...mealWithoutLegacyCook } = meal;
            return {
              ...mealWithoutLegacyCook,
              // Migration de l'ancien cuisinier unique sans perdre les autres.
              cooks: Array.isArray(meal.cooks)
                ? meal.cooks
                : cook?.trim()
                  ? [cook]
                  : [],
            };
          })
        : initial.meals,
      drinks: Array.isArray(parsed.drinks)
        ? (parsed.drinks as StoredDrink[]).map(normalizeStoredDrink)
        : initial.drinks,
      activities: Array.isArray(parsed.activities)
        ? (parsed.activities as StoredActivity[]).map((activity) => {
            const { proposer, ...activityWithoutLegacyProposer } = activity;
            // Une activité explicitement « à dater » conserve ses deux valeurs nulles.
            // Une ancienne activité datée mais sans moment reçoit l'ancien fallback.
            const isUndated = activity.day === null || activity.moment === null;
            return {
              ...activityWithoutLegacyProposer,
              day: isUndated ? null : activity.day,
              moment: isUndated
                ? null
                : isActivityMoment(activity.moment)
                  ? activity.moment
                  : "morning",
              // Migration du proposant unique sans perdre les autres inscriptions.
              proposers: Array.isArray(activity.proposers)
                ? activity.proposers
                : proposer?.trim()
                  ? [proposer]
                  : [],
            };
          })
        : initial.activities,
      cars: Array.isArray(parsed.cars)
        ? parsed.cars.map((car) => ({
            ...car,
            // Les voitures enregistrées avant l'aller/retour sont des trajets aller.
            offersOutbound: car.offersOutbound ?? true,
            offersReturn: car.offersReturn ?? false,
            departurePoint: car.departurePoint ?? "",
            departureTime: car.departureTime ?? "",
            passengers: car.passengers ?? [],
            returnArrivalPoint: car.returnArrivalPoint ?? "",
            returnDepartureTime: car.returnDepartureTime ?? "",
            returnPassengers: car.returnPassengers ?? [],
          }))
        : initial.cars,
      materials: Array.isArray(parsed.materials)
        ? (parsed.materials as StoredMaterial[]).map(normalizeStoredMaterial)
        : initial.materials,
      notes: typeof parsed.notes === "string" ? parsed.notes : initial.notes,
      notesAuthor: typeof parsed.notesAuthor === "string" ? parsed.notesAuthor : "",
      participantColors:
        parsed.participantColors &&
        typeof parsed.participantColors === "object" &&
        !Array.isArray(parsed.participantColors)
          ? parsed.participantColors
          : {},
      // Ces marqueurs sont enregistrés avec les données : une suppression ultérieure
      // d'un lit ne déclenchera pas une nouvelle migration au rechargement.
      migrations: {
        ...(parsed.migrations ?? {}),
        room2BabyBed: true,
        room3SingleBed: true,
        room3MezzanineType: true,
        room4SingleBeds: true,
        room5ToRoom6: true,
        roomWarningsUpdated: true,
        removeStandaloneRooms: true,
        salonTvConversion: true,
      },
    };
  } catch {
    return initial;
  }
}

/**
 * Dérive les participants de toutes les inscriptions actuelles.
 *
 * Il n'y a volontairement pas de tableau `people` persisté : un nom est ajouté
 * dès qu'il apparaît dans une attribution ou une inscription. La normalisation
 * des espaces et la casse évite les doublons (« Nathan » / « nathan »).
 */
export function getParticipants(data: WeekendData): string[] {
  const participants: string[] = [];
  const seen = new Set<string>();

  function addName(value: string | undefined): void {
    if (!value) return;
    const cleanName = value.trim().replace(/\s+/g, " ");
    if (!cleanName) return;
    const key = cleanName.toLocaleLowerCase("fr");
    if (seen.has(key)) return;
    seen.add(key);
    participants.push(cleanName);
  }

  // Attributions des lits, place par place.
  data.rooms.forEach((room) => {
    room.beds.forEach((bed) => bed.assignedTo.forEach(addName));
  });

  // Tous les cuisinier(ère)s/inscrits de chaque repas.
  data.meals.forEach((meal) => meal.cooks.forEach(addName));

  // Tous les responsables de chaque boisson.
  data.drinks.forEach((drink) => drink.responsibles.forEach(addName));

  // Proposants et personnes intéressées par les activités.
  data.activities.forEach((activity) => {
    activity.proposers.forEach(addName);
    activity.interested.forEach(addName);
  });

  // Conducteurs et passagers de chaque trajet réellement proposé.
  data.cars.forEach((car) => {
    addName(car.driver);
    if (car.offersOutbound) car.passengers.forEach(addName);
    if (car.offersReturn) car.returnPassengers.forEach(addName);
  });

  // Tous les responsables de chaque objet de matériel.
  data.materials.forEach((material) => material.responsibles.forEach(addName));

  // L'auteur des notes est également une inscription du groupe.
  addName(data.notesAuthor);

  return participants.sort((a, b) => a.localeCompare(b, "fr"));
}

/** Sauvegarde l'état local ; en cas d'échec, l'application reste utilisable. */
export function saveWeekendData(data: WeekendData): void {
  try {
    localStorage.setItem(WEEKEND_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Le state React reste présent pour la session en cours.
  }
}
