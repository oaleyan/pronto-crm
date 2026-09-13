import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateServiceSchema } from "@/lib/validators";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const { id } = await params;
  const payload = updateServiceSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: payload.error.flatten() }, { status: 422 });
  try {
    return Response.json(await prisma.servicePrice.update({ where: { id }, data: payload.data }));
  } catch {
    return Response.json({ error: "Serviço não encontrado." }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  try {
    await prisma.servicePrice.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Serviço não encontrado." }, { status: 404 });
  }
}
