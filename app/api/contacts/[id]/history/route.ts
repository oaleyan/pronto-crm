import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { createHistorySchema, formatValidationError } from "@/lib/validators";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const { id: contactId } = await params;
  const payload = createHistorySchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });

  const contact = await prisma.contact.findUnique({ where: { id: contactId }, select: { id: true } });
  if (!contact) return Response.json({ error: "Contato não encontrado." }, { status: 404 });

  const history = await prisma.contactHistory.create({
    data: { ...payload.data, contactId, metadata: payload.data.metadata as Prisma.InputJsonValue | undefined },
  });
  return Response.json(history, { status: 201 });
}
