import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createServiceSchema } from "@/lib/validators";

export async function GET() {
  return Response.json(await prisma.servicePrice.findMany({ orderBy: { name: "asc" } }));
}

export async function POST(request: NextRequest) {
  const payload = createServiceSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: payload.error.flatten() }, { status: 422 });
  return Response.json(await prisma.servicePrice.create({ data: payload.data }), { status: 201 });
}
