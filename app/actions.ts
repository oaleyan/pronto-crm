"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createContactSchema, createServiceSchema } from "@/lib/validators";

export async function createContactAction(formData: FormData) {
  const result = createContactSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    tags: String(formData.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    notes: formData.get("notes") || undefined,
  });
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Dados inválidos." };
  await prisma.contact.create({ data: result.data });
  revalidatePath("/");
  return { success: true };
}

export async function createServiceAction(formData: FormData) {
  const result = createServiceSchema.safeParse({
    name: formData.get("name"), description: formData.get("description") || undefined,
    category: formData.get("category") || undefined, unit: formData.get("unit") || undefined,
    price: formData.get("price"), currency: formData.get("currency") || undefined,
  });
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Dados inválidos." };
  await prisma.servicePrice.create({ data: result.data });
  revalidatePath("/");
  return { success: true };
}
