import { prisma } from "@/lib/prisma";
import { formatValidationError, sendWhatsAppSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const payload = sendWhatsAppSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });
  if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    return Response.json({ error: "Credenciais do WhatsApp Cloud API não foram configuradas." }, { status: 503 });
  }

  const contact = await prisma.contact.findUnique({ where: { id: payload.data.contactId } });
  if (!contact) return Response.json({ error: "Contato não encontrado." }, { status: 404 });

  const response = await fetch(`https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", recipient_type: "individual", to: contact.phone.replace(/\D/g, ""),
      type: "text", text: { preview_url: false, body: payload.data.message },
    }),
  });
  const metaResponse = await response.json();
  if (!response.ok) return Response.json({ error: "A Meta recusou o envio.", details: metaResponse }, { status: response.status });

  await prisma.contactHistory.create({
    data: { contactId: contact.id, direction: "OUTBOUND", content: payload.data.message, metadata: { whatsapp: metaResponse } },
  });
  return Response.json(metaResponse, { status: 201 });
}
