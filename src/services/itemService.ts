// ============================================================
// src/services/itemService.ts — Logique métier (accès BDD)
//
// Un "service" regroupe toutes les opérations liées à une entité.
// Ici : créer, lire, modifier, supprimer des Item en base.
//
// On isole la BDD dans ce fichier pour que les routes restent
// simples : une route appelle un service, le service parle à Prisma.
//
// Prisma Client est généré automatiquement à partir de
// prisma/schema.prisma (commande : npx prisma generate)
// ============================================================

import { PrismaClient } from "@prisma/client";

// Instance unique du client Prisma (réutilisée pour toutes les requêtes)
// C'est lui qui traduit nos appels TypeScript en requêtes SQL
const prisma = new PrismaClient();

// Type Item tel que défini dans schema.prisma (généré par Prisma)
export type Item = {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Lire tous les items, du plus récent au plus ancien
export async function listItems(): Promise<Item[]> {
  return prisma.item.findMany({ orderBy: { createdAt: "desc" } });
}

// Lire un item par son id. Retourne null s'il n'existe pas.
export async function getItem(id: number): Promise<Item | null> {
  return prisma.item.findUnique({ where: { id } });
}

// Créer un item. "data" contient les champs à insérer (name, description?)
export async function createItem(data: { name: string; description?: string }): Promise<Item> {
  return prisma.item.create({ data });
}

// Modifier un item existant. Retourne null si l'id n'existe pas.
export async function updateItem(
  id: number,
  data: { name?: string; description?: string }
): Promise<Item | null> {
  // Vérifie d'abord que l'item existe (évite une erreur Prisma si id inconnu)
  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.item.update({ where: { id }, data });
}

// Supprimer un item. Retourne true si supprimé, false si l'id n'existait pas.
export async function deleteItem(id: number): Promise<boolean> {
  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.item.delete({ where: { id } });
  return true;
}
