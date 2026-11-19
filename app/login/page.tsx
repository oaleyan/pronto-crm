import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar | Pronto CRM",
  description: "Acesse seus atendimentos, clientes e serviços no Pronto CRM.",
};

export default function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-story" aria-label="Apresentação do Pronto CRM">
        <div className="login-brand">
          <span aria-hidden="true">P</span>
          <strong>Pronto</strong>
        </div>
        <div className="login-story-copy">
          <p className="login-eyebrow">Seu negócio, sem complicação</p>
          <h1>
            Atenda bem.
            <br />
            Organize tudo.
            <br />
            <em>Siga no seu ritmo.</em>
          </h1>
          <p>
            Conversas, clientes e preços reunidos em um lugar feito para quem trabalha por conta
            própria.
          </p>
        </div>
        <div className="login-pulse" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>
      <section className="login-access">
        <div className="login-panel">
          <div>
            <p className="login-eyebrow">Bem-vindo de volta</p>
            <h2>Entre para continuar</h2>
            <p className="login-intro">Seu dia de trabalho está esperando por você.</p>
          </div>
          <LoginForm />
          <p className="login-help">
            Problemas para entrar? Fale com quem configurou o seu acesso.
          </p>
        </div>
        <p className="login-footnote">Pronto CRM · Feito para pequenos negócios</p>
      </section>
    </main>
  );
}
