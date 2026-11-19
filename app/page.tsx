"use client";

import { type SubmitEvent, useEffect, useMemo, useRef, useState } from "react";
import { logout } from "./logout-action";

type History = { id: string; content: string; direction: "INBOUND" | "OUTBOUND" | "INTERNAL" };
type Contact = { id: string; name: string; phone: string; tags: string[]; history: History[] };
type Service = { id: string; name: string; category?: string | null; unit: string; price: string | number; currency: string };
type SavedService = Pick<Service, "name" | "category" | "unit" | "price" | "currency">;
type View = "inbox" | "clientes" | "precos";

const navigation: { id: View; label: string; icon: string }[] = [
  { id: "inbox", label: "Atendimentos", icon: "◌" },
  { id: "clientes", label: "Clientes", icon: "◎" },
  { id: "precos", label: "Serviços e preços", icon: "□" },
];

export default function Home() {
  const [view, setView] = useState<View>("inbox");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [databaseReady, setDatabaseReady] = useState(true);
  const [savedService, setSavedService] = useState<SavedService | null>(null);
  const selected = useMemo(
    () => contacts.find((contact) => contact.id === selectedId) ?? contacts[0],
    [contacts, selectedId],
  );

  async function loadData() {
    const [contactsResponse, servicesResponse] = await Promise.all([fetch("/api/contacts"), fetch("/api/services")]);
    if (!contactsResponse.ok || !servicesResponse.ok) {
      setDatabaseReady(false);
      return;
    }
    const [nextContacts, nextServices] = await Promise.all([contactsResponse.json(), servicesResponse.json()]);
    setContacts(nextContacts);
    setServices(nextServices);
    setSelectedId((current) => current ?? nextContacts[0]?.id ?? null);
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  async function submitContact(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/contacts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.get("name"), phone: form.get("phone"), tags: String(form.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean) }),
    });
    if (!response.ok) return setNotice("Não foi possível salvar o contato. Confira os dados e o banco.");
    formElement.reset();
    setNotice("Contato salvo.");
    await loadData();
  }

  async function submitService(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const serviceData = {
      name: String(form.get("name") ?? ""),
      category: String(form.get("category") ?? "").trim() || undefined,
      price: String(form.get("price") ?? ""),
      unit: String(form.get("unit") ?? "") || "unidade",
    };
    const response = await fetch("/api/services", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(serviceData),
    });
    if (!response.ok) return setNotice("Não foi possível salvar o serviço.");
    const createdService = (await response.json()) as Service;
    formElement.reset();
    setSavedService(createdService);
    await loadData();
  }

  async function submitQuote(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return setNotice("Selecione um contato antes de montar o pré-orçamento.");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/ai/pre-quote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId: selected.id, message: form.get("request") }),
    });
    const result = await response.json();
    setNotice(response.ok ? result.mensagemParaCliente ?? "Pré-orçamento pronto para sua revisão." : result.error ?? "Não foi possível gerar o pré-orçamento.");
  }

  return (
    <main className="min-h-dvh bg-[var(--paper)] pb-20 text-[var(--ink)] lg:pb-0">
      <div className="mx-auto grid min-h-dvh w-full max-w-[1480px] lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden border-r border-[var(--line)] bg-[var(--canvas)] px-5 py-7 lg:flex lg:flex-col">
          <Brand />
          <Navigation view={view} setView={setView} />
          <form action={logout} className="mt-auto">
            <div>
              <button className="min-h-11 w-full rounded-lg px-3 text-left text-sm font-semibold text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]">
                Sair do CRM
              </button>
            </div>
          </form>
          <div className="mt-3 rounded-xl bg-[var(--sun-pale)] p-4">
            <p className="text-xs font-bold tracking-[0.12em] text-[var(--sun-ink)] uppercase">Assistente ativo</p>
            <p className="mt-2 text-sm leading-5">A IA prepara respostas e orçamentos. Você revisa antes de enviar.</p>
          </div>
        </aside>
        <section className="flex min-w-0 flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4 sm:items-center sm:px-8">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-[var(--leaf)] uppercase">Hoje, no seu ritmo</p>
              <h1 className="font-display mt-1 text-[1.375rem] font-bold leading-tight sm:text-2xl">{view === "inbox" ? "Atendimentos" : view === "clientes" ? "Clientes e leads" : "Sua tabela de preços"}</h1>
            </div>
            <span className="shrink-0 rounded-full bg-[var(--leaf-pale)] px-2.5 py-1.5 text-right text-[0.6875rem] font-bold leading-tight text-[var(--leaf)] sm:px-3 sm:text-xs">WhatsApp conectado</span>
          </header>
          {!databaseReady && <Notice>Conecte seu PostgreSQL em <code>.env</code> e execute a migração para começar a salvar dados.</Notice>}
          {notice && <Notice action={() => setNotice(null)}>{notice}</Notice>}
          {view === "inbox" && <Inbox contacts={contacts} selected={selected} onSelect={setSelectedId} onQuote={submitQuote} />}
          {view === "clientes" && <Clients contacts={contacts} onSubmit={submitContact} />}
          {view === "precos" && <Prices services={services} onSubmit={submitService} />}
        </section>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-[var(--line)] bg-[color-mix(in_oklab,var(--paper)_94%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden">
        <Navigation view={view} setView={setView} mobile />
        <form action={logout} className="flex">
          <div className="flex">
            <button className="min-h-16 px-4 text-xs font-bold text-[var(--muted)] hover:text-[var(--ink)]">
              Sair
            </button>
          </div>
        </form>
      </nav>
      {savedService && <ServiceSavedModal service={savedService} onClose={() => setSavedService(null)} />}
    </main>
  );
}

function Brand() {
  return <div className="flex items-center gap-3 px-2"><span className="grid size-9 place-items-center rounded-full bg-[var(--ink)] text-lg font-black text-[var(--paper)]">P</span><div><p className="font-display text-lg font-bold leading-none">Pronto</p><p className="mt-1 text-xs text-[var(--muted)]"></p></div></div>;
}

function Navigation({ view, setView, mobile = false }: { view: View; setView: (view: View) => void; mobile?: boolean }) {
  return <nav className={mobile ? "flex w-full" : "mt-12 space-y-1"} aria-label="Navegação principal">{navigation.map((item) => <button key={item.id} onClick={() => setView(item.id)} className={mobile ? `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[0.6875rem] font-bold leading-tight sm:text-xs ${view === item.id ? "text-[var(--leaf)]" : "text-[var(--muted)]"}` : `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold ${view === item.id ? "bg-[var(--leaf-pale)] text-[var(--leaf)]" : "text-[var(--muted)] hover:bg-[var(--paper)]"}`}><span className="text-lg leading-none">{item.icon}</span><span className="max-w-full truncate">{item.label}</span></button>)}</nav>;
}

function Notice({ children, action }: { children: React.ReactNode; action?: () => void }) {
  return <div className="mx-5 mt-5 flex items-start justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-4 py-3 text-sm sm:mx-8"><span className="min-w-0 leading-6">{children}</span>{action && <button onClick={action} className="min-h-11 shrink-0 px-2 font-bold text-[var(--leaf)]">Fechar</button>}</div>;
}

function Inbox({ contacts, selected, onSelect, onQuote }: { contacts: Contact[]; selected?: Contact; onSelect: (id: string) => void; onQuote: (event: SubmitEvent<HTMLFormElement>) => Promise<void> }) {
  return <div className="grid flex-1 lg:grid-cols-[minmax(260px,330px)_minmax(0,1fr)]">
    <aside className="border-b border-[var(--line)] bg-[var(--canvas)] p-5 lg:border-r lg:border-b-0 sm:p-6">
      <p className="text-sm font-bold">Conversas</p><p className="mt-1 text-sm text-[var(--muted)]">{contacts.length} contato{contacts.length === 1 ? "" : "s"} salvo{contacts.length === 1 ? "" : "s"}</p>
      <div className="mt-5 space-y-1">{contacts.length ? contacts.map((contact) => <button key={contact.id} onClick={() => onSelect(contact.id)} className={`w-full rounded-xl px-3 py-3 text-left ${selected?.id === contact.id ? "bg-[var(--leaf-pale)]" : "hover:bg-[var(--paper)]"}`}><p className="font-semibold">{contact.name}</p><p className="mt-1 truncate text-sm text-[var(--muted)]">{contact.history[0]?.content ?? "Ainda sem mensagens"}</p></button>) : <Empty title="Quando chegar uma mensagem no WhatsApp, o cliente aparecerá aqui." />}</div>
    </aside>
    <section className="min-w-0 p-5 sm:p-8">{selected ? <><div className="border-b border-[var(--line)] pb-5"><h2 className="font-display text-2xl font-bold">{selected.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{selected.phone}</p></div><div className="space-y-4 py-7">{selected.history.length ? selected.history.map((message) => <div key={message.id} className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[82%] ${message.direction === "INBOUND" ? "bg-[var(--canvas)]" : "ml-auto bg-[var(--leaf-pale)]"}`}>{message.content}</div>) : <Empty title="Nenhuma conversa ainda." />}</div><form onSubmit={onQuote} className="border-t border-[var(--line)] pt-6"><label className="text-sm font-bold">O que o cliente está pedindo?</label><textarea name="request" required minLength={10} className="mt-2 min-h-28 w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3 text-base outline-none focus:border-[var(--leaf)] sm:text-sm" placeholder="Ex.: preciso pintar dois quartos e uma sala..." /><div className="mt-3 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-[var(--muted)]">A IA usa somente a sua tabela de preços e cria um rascunho.</p><button className="min-h-11 rounded-lg bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-[var(--paper)] hover:bg-[var(--leaf)]">Montar pré-orçamento</button></div></form></> : <Empty title="Sua caixa de entrada está pronta." />}</section>
  </div>;
}

function Clients({ contacts, onSubmit }: { contacts: Contact[]; onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void> }) {
  return <div className="grid gap-8 p-5 sm:p-8 xl:grid-cols-[minmax(0,1fr)_320px]"><section className="min-w-0"><p className="text-sm font-bold">Base de contatos</p><p className="mt-1 text-sm text-[var(--muted)]">Clientes e pessoas que ainda estão decidindo.</p><div className="mt-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">{contacts.length ? contacts.map((contact) => <article key={contact.id} className="flex flex-col items-start gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h2 className="truncate font-semibold">{contact.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{contact.phone}</p></div><div className="flex flex-wrap gap-2 sm:justify-end">{contact.tags.map((tag) => <span key={tag} className="rounded-full bg-[var(--canvas)] px-2.5 py-1 text-xs font-bold text-[var(--muted)]">{tag}</span>)}</div></article>) : <Empty title="Nenhum cliente salvo ainda." />}</div></section><Form title="Novo contato" onSubmit={onSubmit}><Field label="Nome" name="name" placeholder="Ex.: Ana Oliveira" required /><Field label="WhatsApp" name="phone" placeholder="+5511999999999" required /><Field label="Marcadores" name="tags" placeholder="orçamento, pintura" /><button>Salvar contato</button></Form></div>;
}

function Prices({ services, onSubmit }: { services: Service[]; onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void> }) {
  return <div className="grid gap-8 p-5 sm:p-8 xl:grid-cols-[minmax(0,1fr)_320px]"><section className="min-w-0"><p className="text-sm font-bold">O que você oferece</p><p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted)]">Esta é a única fonte que a IA consulta para montar pré-orçamentos.</p><div className="mt-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">{services.length ? services.map((service) => <article key={service.id} className="flex flex-col items-start gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"><div className="min-w-0"><h2 className="truncate font-semibold">{service.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{service.category ?? "Serviço"} · por {service.unit}</p></div><p className="font-display text-xl font-bold sm:shrink-0">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: service.currency }).format(Number(service.price))}</p></article>) : <Empty title="Sua tabela está vazia." />}</div></section><Form title="Adicionar serviço" onSubmit={onSubmit}><Field label="Serviço" name="name" placeholder="Pintura de quarto" required /><Field label="Categoria" name="category" placeholder="Pintura" /><Field label="Preço (R$)" name="price" type="number" step="0.01" placeholder="450,00" required /><Field label="Cobrado por" name="unit" placeholder="unidade" /><button>Salvar</button></Form></div>;
}

function Form({ title, onSubmit, children }: { title: string; onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>; children: React.ReactNode }) { return <aside className="self-start rounded-xl bg-[var(--canvas)] p-5 xl:sticky xl:top-8"><p className="text-sm font-bold">{title}</p><form onSubmit={onSubmit} className="mt-5 space-y-4">{children}</form></aside>; }
function Field({ label, name, ...props }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) { return <label className="block text-sm font-bold">{label}<input name={name} {...props} className="mt-1.5 min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 text-base font-normal outline-none placeholder:text-[var(--muted)] focus:border-[var(--leaf)] sm:text-sm" /></label>; }
function Empty({ title }: { title: string }) { return <p className="py-10 text-sm leading-6 text-[var(--muted)]">{title}</p>; }

function ServiceSavedModal({ service, onClose }: { service: SavedService; onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[color-mix(in_oklab,var(--ink)_38%,transparent)] p-5" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_24px_80px_color-mix(in_oklab,var(--ink)_20%,transparent)] sm:p-6" role="dialog" aria-modal="true" aria-labelledby="service-saved-title">
        <div className="flex items-start justify-between gap-5">
          <div>
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-[var(--leaf-pale)] text-xl font-bold text-[var(--leaf)]" aria-hidden="true">✓</span>
            <p className="mt-5 text-xs font-bold tracking-[0.14em] text-[var(--leaf)] uppercase">Cadastro concluído</p>
            
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl leading-none text-[var(--muted)] hover:bg-[var(--canvas)] hover:text-[var(--ink)]" aria-label="Fechar confirmação">×</button>
        </div>
        <div className="mt-6 grid gap-3 rounded-xl bg-[var(--canvas)] p-4 text-sm">
          <div className="flex items-baseline justify-between gap-4"><span className="text-[var(--muted)]">Serviço</span><strong className="text-right">{service.name}</strong></div>
          <div className="flex items-baseline justify-between gap-4"><span className="text-[var(--muted)]">Categoria</span><strong className="text-right">{service.category ?? "Sem categoria"}</strong></div>
          <div className="flex items-baseline justify-between gap-4"><span className="text-[var(--muted)]">Cobrado por</span><strong className="text-right">{service.unit}</strong></div>
          <div className="flex items-baseline justify-between gap-4 border-t border-[var(--line)] pt-3"><span className="text-[var(--muted)]">Preço</span><strong className="font-display text-xl">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: service.currency }).format(Number(service.price))}</strong></div>
        </div>
        <button ref={closeButtonRef} type="button" onClick={onClose} className="mt-6 w-full rounded-lg bg-[var(--leaf)] px-4 py-3 text-sm font-bold text-[var(--paper)] hover:bg-[var(--ink)]">Continuar</button>
      </section>
    </div>
  );
}
