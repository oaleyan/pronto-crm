import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createContactSchema, formatValidationError } from "@/lib/validators";

export async function GET() {
  const contacts = await prisma.contact.findMany({
    include: { history: { orderBy: { createdAt: "desc" }, take: 5 } },
    orderBy: { updatedAt: "desc" },
  });
  return Response.json(contacts);
}

export async function POST(request: NextRequest) {
  const payload = createContactSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });
  try {
    const contact = await prisma.contact.create({ data: payload.data });
    return Response.json(contact, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) return Response.json({ error: "Já existe um contato com este telefone." }, { status: 409 });
    throw error;
  }
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
