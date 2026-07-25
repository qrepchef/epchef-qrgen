import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Account personale
  const email = "giovanni@qrgen.local";
  const password = "QrGen2026!";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name: "Giovanni" },
    create: { email, name: "Giovanni", passwordHash },
  });

  // QR di esempio
  await prisma.qrCode.upsert({
    where: { shortCode: "demo123" },
    update: {},
    create: {
      userId: user.id,
      name: "QR dinamico di esempio",
      type: "dynamic",
      contentType: "url",
      shortCode: "demo123",
      targetUrl: "https://anthropic.com",
      fgColor: "#002252",
      bgColor: "#FFFFFF",
      dotStyle: "rounded",
      errorLevel: "H",
    },
  });

  console.log("\n========================================");
  console.log("  Account creato con successo");
  console.log("========================================");
  console.log("  Email:    " + email);
  console.log("  Password: " + password);
  console.log("========================================\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
