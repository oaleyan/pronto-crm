"use client";

import { useActionState, useState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="login-form" noValidate>
      <label className="login-field" htmlFor="email">
        <span>E-mail</span>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="voce@seunegocio.com"
          required
          autoFocus
        />
      </label>
      <label className="login-field" htmlFor="password">
        <span>Senha</span>
        <span className="login-password-control">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Sua senha"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? "Ocultar" : "Mostrar"}
          </button>
        </span>
      </label>
      <div className="login-feedback" aria-live="polite">
        {state?.error && <p role="alert">{state.error}</p>}
      </div>
      <button className="login-submit" type="submit" disabled={pending}>
        <span>{pending ? "Entrando..." : "Entrar no Pronto"}</span>
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
