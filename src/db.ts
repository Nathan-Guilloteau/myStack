// src/db.ts — Instance Prisma unique partagée par tout le backend.
//
// Centraliser le client évite de créer plusieurs pools PostgreSQL, notamment
// avec le pooler Supabase/Railway. Le .env est chargé avant l'instanciation.
// ============================================================

import "./env";
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
