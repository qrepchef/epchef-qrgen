import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTimeRome } from "@/lib/utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const qr = await prisma.qrCode.findFirst({
    where: { id, userId: session.user.id },
    include: { reviews: { orderBy: { createdAt: "desc" } } },
  });
  if (!qr) return new NextResponse("Not found", { status: 404 });

  const headers = ["data_ora_italia", "rating", "comment", "name", "email", "country", "city"];
  const rows = qr.reviews.map((r) => [
    formatDateTimeRome(r.createdAt),
    String(r.rating),
    r.comment ?? "",
    r.name ?? "",
    r.email ?? "",
    r.country ?? "",
    r.city ?? "",
  ]);

  const csv = headers.join(",") + "\n" + rows.map((r) => r.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${slug(qr.name)}-reviews.csv"`,
    },
  });
}

function csvEscape(s: string): string {
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "qr";
}
