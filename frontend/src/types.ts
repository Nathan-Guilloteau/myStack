// ============================================================
// frontend/src/types.ts — Types partagés
//
// "Item" correspond exactement au modèle Prisma du backend
// (prisma/schema.prisma). Les deux côtés restent cohérents.
// ============================================================

export type Item = {
  id: number;
  name: string;
  description: string | null;
  createdAt: string; // reçu en JSON, donc string (pas Date)
  updatedAt: string;
};
