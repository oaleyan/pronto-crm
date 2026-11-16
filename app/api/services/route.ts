import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createServiceSchema, formatValidationError } from "@/lib/validators";

export async function GET() {
  return Response.json(await prisma.servicePrice.findMany({ orderBy: { name: "asc" } }));
}

export async function POST(request: NextRequest) {
  const payload = createServiceSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });
  return Response.json(await prisma.servicePrice.create({ data: payload.data }), { status: 201 });
}
