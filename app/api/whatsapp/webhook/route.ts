import { createHmac, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) return new Response(challenge ?? "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!hasValidSignature(rawBody, request.headers.get("x-hub-signature-256"))) return new Response("Invalid signature", { status: 401 });
  const payload = JSON.parse(rawBody) as WhatsAppWebhook;
  const changes = payload.entry?.flatMap((entry) => entry.changes ?? []) ?? [];
  const messages = changes.flatMap((change) => change.value?.messages ?? []);
  const contacts = changes.flatMap((change) => change.value?.contacts ?? []);

  for (const message of messages) {
    const profile = contacts.find((contact) => contact.wa_id === message.from);
    const contact = await prisma.contact.upsert({
      where: { phone: `+${message.from}` },
      create: { name: profile?.profile?.name ?? message.from, phone: `+${message.from}`, channel: "WHATSAPP" },
      update: { name: profile?.profile?.name ?? undefined, channel: "WHATSAPP" },
    });
    await prisma.contactHistory.create({ data: { contactId: contact.id, direction: "INBOUND", content: message.text?.body ?? `[${message.type}]`, metadata: message as Prisma.InputJsonValue } });
  }
  return Response.json({ received: true });
}

function hasValidSignature(body: string, signature: string | null) {
  if (!process.env.WHATSAPP_APP_SECRET || !signature?.startsWith("sha256=")) return false;
  const expected = `sha256=${createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(body).digest("hex")}`;
  return signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

type WhatsAppWebhook = {
  entry?: Array<{ changes?: Array<{ value?: { contacts?: Array<{ wa_id: string; profile?: { name?: string } }>; messages?: Array<{ from: string; type: string; text?: { body?: string }; [key: string]: unknown }> } }> }>;
};
