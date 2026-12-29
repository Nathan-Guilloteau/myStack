// ============================================================
// src/etangStore.ts — Persistance de « L'étang des princesses ».
//
// La partie est stockée dans PostgreSQL/Supabase via Prisma. Une seule
// ligne singleton contient l'état complet du jeu, y compris les rôles
// secrets et le token admin : cette table ne doit jamais être exposée
// directement au frontend.
// ============================================================

import { Prisma } from "@prisma/client";

import { prisma } from "./db";

const SINGLETON_ID = 1;

/** Charge l'état complet de la partie, ou null si aucune partie n'existe. */
export async function loadEtangGame<T>(): Promise<T | null> {
  const row = await prisma.etangGameState.findUnique({ where: { id: SINGLETON_ID } });
  return row ? (row.state as unknown as T) : null;
}

/** Écrit ou remplace l'état complet de la partie dans PostgreSQL/Supabase. */
export async function saveEtangGame<T>(value: T | null): Promise<void> {
  if (value === null) {
    await prisma.etangGameState.deleteMany({ where: { id: SINGLETON_ID } });
    return;
  }

  // Prisma attend une valeur JSON valide ; le stringify/parse garantit aussi
  // que les types spéciaux ne fuient pas dans la colonne JSONB.
  const state = JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  await prisma.etangGameState.upsert({
    where: { id: SINGLETON_ID },
    update: { state },
    create: { id: SINGLETON_ID, state },
  });
}
