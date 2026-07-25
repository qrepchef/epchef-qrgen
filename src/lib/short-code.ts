import { prisma } from "@/lib/prisma";

const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

function random(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

export async function generateUniqueShortCode(length = 7): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = random(length);
    const existing = await prisma.qrCode.findUnique({ where: { shortCode: code } });
    if (!existing) return code;
  }
  // very unlikely fallback
  return random(length + 2);
}
