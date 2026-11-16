import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatValidationError, updateContactSchema } from "@/lib/validators";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  const contact = await prisma.contact.findUnique({ where: { id }, include: { history: { orderBy: { createdAt: "desc" } } } });
  return contact ? Response.json(contact) : Response.json({ error: "Contato não encontrado." }, { status: 404 });
}

export async function PATCH(request: NextRequest, { params }: Context) {
  const { id } = await params;
  const payload = updateContactSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });
  try {
    return Response.json(await prisma.contact.update({ where: { id }, data: payload.data }));
  } catch {
    return Response.json({ error: "Contato não encontrado." }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  try {
    await prisma.contact.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Contato não encontrado." }, { status: 404 });
  }
}
