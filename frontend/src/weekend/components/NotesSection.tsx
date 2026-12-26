// ============================================================
// frontend/src/weekend/components/NotesSection.tsx — Notes générales.
//
// Un grand texte libre est conservé avec l'auteur de la dernière sauvegarde.
// Le bouton d'enregistrement rend explicite le moment où les notes sont mises
// à jour dans le stockage local du navigateur.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { Notebook, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { WeekendSectionProps } from "../types";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

/** Section de notes libres partagées par le groupe. */
export function NotesSection({ data, setData, names }: WeekendSectionProps) {
  const [draft, setDraft] = useState(data.notes);
  const [author, setAuthor] = useState(data.notesAuthor);
  const [error, setError] = useState("");

  // Si les notes sont rechargées ou modifiées ailleurs, le brouillon reste
  // synchronisé sans écraser une saisie en cours pendant les autres actions.
  useEffect(() => {
    setDraft(data.notes);
    setAuthor(data.notesAuthor);
  }, [data.notes, data.notesAuthor]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!author.trim()) {
      setError("Indique ton nom avant d'enregistrer les notes.");
      return;
    }
    const cleanAuthor = author.trim();
    setData((previous) => ({
      ...previous,
      notes: draft,
      notesAuthor: cleanAuthor,
    }));
    setError("");
  }

  return (
    <section id="notes" aria-labelledby="notes-title" className="scroll-mt-24">
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <Notebook className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="notes-title" className="text-xl font-semibold tracking-tight">Notes générales</h2>
        </div>
        <p className="mt-1 text-sm text-on-surface-variant">Idées, consignes, adresse du gîte ou tout ce qu'il ne faut pas oublier.</p>
      </div>
      <Card className="border-outline-variant bg-surface-lowest shadow-sm">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-base">Carnet du groupe</CardTitle>
          <CardDescription>
            {data.notesAuthor ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                Dernière modification par <PersonBadge name={data.notesAuthor} />
              </span>
            ) : (
              "Aucune note enregistrée pour le moment"
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="weekend-notes">Notes / idées du groupe</Label>
              <Textarea
                id="weekend-notes"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Ex. Prévoir de la glace, les codes Wi-Fi, les jeux pour les enfants…"
                className="min-h-[160px] resize-y bg-surface-lowest"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <NameField value={author} onChange={setAuthor} names={names} />
              <Button type="submit" className="sm:mb-0">
                <Save aria-hidden="true" /> Enregistrer les notes
              </Button>
            </div>
            {error && <p className="text-sm text-error" role="alert">{error}</p>}
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
