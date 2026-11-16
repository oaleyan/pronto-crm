import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { formatValidationError, preQuoteSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const payload = preQuoteSchema.safeParse(await request.json());
  if (!payload.success) return Response.json({ error: formatValidationError(payload.error) }, { status: 422 });
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "OPENAI_API_KEY não foi configurada." }, { status: 503 });

  const services = await prisma.servicePrice.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const priceTable = services.map((service) => ({
    id: service.id, nome: service.name, descricao: service.description, preco: service.price.toString(), moeda: service.currency, unidade: service.unit,
  }));

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini", temperature: 0.2, response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "Você elabora pré-orçamentos em português do Brasil. Use exclusivamente os itens e preços da tabela enviada. Retorne JSON com resumo, itens (serviceId, quantidade, justificativa), totalEstimado, moeda, perguntasPendentes e mensagemParaCliente. Não invente preços." },
      { role: "user", content: JSON.stringify({ mensagemDoCliente: payload.data.message, tabelaDePrecos: priceTable }) },
    ],
  });
  const quote = completion.choices[0]?.message.content ?? "{}";
  if (payload.data.contactId) {
    await prisma.contactHistory.create({ data: { contactId: payload.data.contactId, direction: "INTERNAL", content: "Pré-orçamento gerado pela IA.", metadata: { quote } } });
  }
  return Response.json(JSON.parse(quote));
}
