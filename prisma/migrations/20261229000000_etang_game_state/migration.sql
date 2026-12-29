-- CreateTable
-- État complet de la partie « L'étang des princesses » (une ligne singleton).
CREATE TABLE "EtangGameState" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "state" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EtangGameState_pkey" PRIMARY KEY ("id")
);
