// ============================================================
// frontend/src/weekend/components/ParticipantsSection.tsx — Participants.
//
// Cette section est en lecture seule : elle affiche les personnes actuellement
// inscrites dans les lits, repas, boissons, activités, voitures et matériel.
// La liste est calculée par WeekendPage à partir des données, sans gestion
// séparée des participants. Chaque nom utilise son badge couleur stable.
// ============================================================

import { Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { normalizeParticipantName } from "../personColor";
import { PersonBadge } from "./PersonBadge";

interface ParticipantsSectionProps {
  participants: string[];
}

/** Affiche la liste dérivée des inscriptions, sans bouton d'administration. */
export function ParticipantsSection({ participants }: ParticipantsSectionProps) {
  return (
    <section id="participants" aria-labelledby="participants-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="participants-title" className="text-xl font-semibold tracking-tight">Participants</h2>
            <Badge variant="secondary">{participants.length}</Badge>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            La liste se met à jour automatiquement dès qu'un nom est inscrit.
          </p>
        </div>
      </div>

      <Card className="border-outline-variant bg-surface-lowest shadow-sm">
        <CardContent className="p-4">
          {participants.length > 0 ? (
            <div className="flex flex-wrap gap-2" aria-label="Personnes inscrites au week-end">
              {participants.map((name) => (
                <PersonBadge
                  key={normalizeParticipantName(name)}
                  name={name}
                  className="px-3 py-1.5 text-sm"
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">
              Aucun participant pour le moment. Inscris ton nom dans un lit, un repas ou une autre action.
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
