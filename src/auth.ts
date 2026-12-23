// ============================================================
// src/auth.ts — Authentification myStack (vrais utilisateurs +
// vraies sessions).
//
// Sécurité :
//  - Le PIN n'est JAMAIS stocké en clair : hash scrypt avec salt
//    aléatoire (crypto natif Node, aucune dépendance externe).
//    Format stocké : "scrypt$<salt hex>$<hash hex>".
//  - Les sessions sont des tokens aléatoires 32 octets persistés
//    en BDD (table Session) avec expiration (7 jours par défaut).
//  - requireAuth protège les routes (ex: /items) : sans token
//    bearer valide → 401.
//
// Seed : au démarrage, si la table User est vide, on crée les
// comptes par défaut (Nathan, Mélanie) avec le PIN de démo
// (env SEED_PIN, "0000" sinon) — surchargeable en prod.
// ============================================================

import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Durée de vie d'une session : 7 jours (ms). */
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// ------------------------------------------------------------
// Hash / vérification du PIN (scrypt + salt, comparaison à temps constant)
// ------------------------------------------------------------

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  const candidate = scryptSync(pin, salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

// ------------------------------------------------------------
// Seed des comptes par défaut (au démarrage, si table vide)
// ------------------------------------------------------------

export async function ensureSeedUsers(): Promise<void> {
  const count = await prisma.user.count();
  if (count > 0) return; // des utilisateurs existent déjà : on n'y touche pas

  const seedPin = process.env.SEED_PIN || "0000";
  const pinHash = hashPin(seedPin);
  await prisma.user.createMany({
    data: [
      { name: "Nathan", pinHash },
      { name: "Mélanie", pinHash },
    ],
  });
  console.log("Seed : comptes Nathan et Mélanie créés (PIN de démo).");
}

// ------------------------------------------------------------
// Sessions
// ------------------------------------------------------------

export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return token;
}

export async function deleteSession(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { token } });
}

/** Retrouve l'utilisateur associé à un token bearer (session non expirée). */
export async function userForToken(token: string) {
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    // Session expirée : on la supprime (ménage) et on refuse.
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  return session.user;
}

// ------------------------------------------------------------
// Middleware Express : exige un token bearer valide
// ------------------------------------------------------------

/** Requête augmentée avec l'utilisateur authentifié. */
export interface AuthedRequest extends Request {
  user?: { id: number; name: string };
}

/**
 * Wrapper pour les handlers async Express 4 : sans lui, une promesse
 * rejetée (ex: erreur Prisma) n'est PAS catchée par Express et fait
 * CRASHER tout le process Node. Avec lui, l'erreur part dans next()
 * → middleware d'erreur global → réponse 500 propre, pas de crash.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Authentification requise" });
    return;
  }
  const user = await userForToken(token);
  if (!user) {
    res.status(401).json({ error: "Session invalide ou expirée" });
    return;
  }
  req.user = { id: user.id, name: user.name };
  next();
}
