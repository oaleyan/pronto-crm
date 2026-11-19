"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionToken, SESSION_COOKIE, SESSION_DURATION_SECONDS } from "@/lib/auth";

export type LoginState = { error?: string } | undefined;

const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

function safeEqual(left: string, right: string) {
  const length = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let index = 0; index < length; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const credentials = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!credentials.success) return { error: "Preencha seu e-mail e sua senha." };

  const configuredEmail = process.env.AUTH_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.AUTH_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  if (!configuredEmail || !configuredPassword || !secret) {
    return { error: "O acesso ainda não foi configurado pelo administrador." };
  }
  if (
    !safeEqual(credentials.data.email, configuredEmail) ||
    !safeEqual(credentials.data.password, configuredPassword)
  ) {
    return { error: "E-mail ou senha incorretos." };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, await createSessionToken(secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
    priority: "high",
  });
  redirect("/");
}
