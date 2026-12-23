// ============================================================
// scripts/set-pin.ts — Change le PIN d'un utilisateur en BDD.
//
// Usage : npx ts-node scripts/set-pin.ts <nom> <pin 4 chiffres>
// Ex   : npx ts-node scripts/set-pin.ts Nathan 9654
//
// Le PIN est hashé (scrypt + salt, voir src/auth.ts) avant d'être
// stocké : il n'apparaît jamais en clair en base.
// ============================================================

import { PrismaClient } from "@prisma/client";
import { hashPin } from "../src/auth";

const prisma = new PrismaClient();

async function main() {
  const [name, pin] = process.argv.slice(2);
  if (!name || !pin || !/^\d{4}$/.test(pin)) {
    console.error('Usage : npx ts-node scripts/set-pin.ts <nom> <pin 4 chiffres>');
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { name } });
  if (!user) {
    console.error(`Utilisateur "${name}" introuvable.`);
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { pinHash: hashPin(pin) },
  });

  // Les sessions existantes restent valides (le token ne dépend pas du PIN),
  // mais on les révoque par sécurité après un changement de code.
  await prisma.session.deleteMany({ where: { userId: user.id } });

  console.log(`PIN de "${name}" mis à jour (sessions existantes révoquées).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
