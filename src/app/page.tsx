"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Method = "GET" | "POST";
type Lang = "tr" | "en";
type Endpoint = { method: Method; path: string; desc: Record<Lang, string> };

const dict = {
  tr: {
    live: "canlı yanıt",
    routes: "api rotaları",
    form: "mesaj gönder",
    pick: "Bir uç nokta seç.",
    loading: "İstek gönderiliyor…",
    netError: "İstek gönderilemedi. Bağlantını kontrol et.",
    retry: "Yeniden çağır",
    sending: "Gönderiliyor…",
    send: "Gönder →",
    name: "Ad",
    email: "E-posta",
    message: "Mesaj",
    errName: "Adını yaz.",
    errEmail: "Geçerli bir e-posta gir.",
    errMessage: "Mesaj en az 10 karakter olmalı.",
    captcha: "Lütfen doğrulamayı tamamla.",
    received: "Mesajın alındı",
    city: "İstanbul",
  },
  en: {
    live: "live response",
    routes: "api routes",
    form: "send message",
    pick: "Pick an endpoint.",
    loading: "Sending request…",
    netError: "Request failed. Check your connection.",
    retry: "Call again",
    sending: "Sending…",
    send: "Send →",
    name: "Name",
    email: "Email",
    message: "Message",
    errName: "Please enter your name.",
    errEmail: "Enter a valid email address.",
    errMessage: "Message must be at least 10 characters.",
    captcha: "Please complete the verification.",
    received: "Message received",
    city: "Istanbul",
  },
} as const;

const endpoints: Endpoint[] = [
  {
    method: "GET",
    path: "/api/profile",
    desc: { tr: "Kişisel bilgiler, konum ve bağlantılar", en: "Personal info, location and links" },
  },
  {
    method: "GET",
    path: "/api/tech-stack",
    desc: { tr: "Kullandığım teknolojiler, kategori bazında", en: "Technologies I use, by category" },
  },
  {
    method: "GET",
    path: "/api/experience",
    desc: { tr: "İş deneyimlerim, en yenisi önce", en: "Work experience, newest first" },
  },
  {
    method: "GET",
    path: "/api/projects",
    desc: { tr: "Öne çıkan projeler", en: "Featured projects" },
  },
  {
    method: "GET",
    path: "/api/status",
    desc: { tr: "Şu anki durum, İstanbul saatiyle", en: "Current availability, in Istanbul time" },
  },
  {
    method: "POST",
    path: "/api/messages",
    desc: {
      tr: "Mesaj gönder. Ad, e-posta ve mesaj zorunlu",
      en: "Send a message. Name, email and message are required",
    },
  },
];

type Result = { status: number; ms: number; body: unknown };
type FormState = { name: string; email: string; message: string };
type FormErrors = Partial<Record<keyof FormState, string>>;

const emptyForm: FormState = { name: "", email: "", message: "" };
const CAPTCHA_ENABLED = false;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const methodStyle: Record<Method, string> = {
  GET: "bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/40",
  POST: "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/40",
};

function Json({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  const tokenRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, li) => {
        const nodes: ReactNode[] = [];
        let last = 0;
        let m: RegExpExecArray | null;
        tokenRe.lastIndex = 0;
        while ((m = tokenRe.exec(line)) !== null) {
          if (m.index > last) nodes.push(line.slice(last, m.index));
          const [full, str, colon, bool] = m;
          if (str && colon) {
            nodes.push(<span key={m.index} className="font-semibold text-fuchsia-400">{str}</span>, colon);
          } else if (str) {
            nodes.push(<span key={m.index} className="text-lime-300">{str}</span>);
          } else if (bool) {
            nodes.push(<span key={m.index} className="font-semibold text-sky-400">{full}</span>);
          } else {
            nodes.push(<span key={m.index} className="font-semibold text-orange-400">{full}</span>);
          }
          last = m.index + full.length;
        }
        if (last < line.length) nodes.push(line.slice(last));
        return (
          <div key={li} className="whitespace-pre">
            {nodes.length ? nodes : " "}
          </div>
        );
      })}
    </>
  );
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
    };
  }
}

function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const container = ref.current;
    if (!siteKey || !container) return;

    const render = () => {
      if (!window.turnstile || container.childElementCount > 0) return;
      window.turnstile.render(container, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };

    if (window.turnstile) {
      render();
      return () => {
        container.innerHTML = "";
      };
    }

    let script = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
    if (!script) {
      script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.dataset.turnstile = "1";
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    return () => {
      script?.removeEventListener("load", render);
      container.innerHTML = "";
    };
  }, [onToken]);

  return <div ref={ref} />;
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="mb-3 font-mono text-xs uppercase tracking-widest text-zinc-500">
      // {children}
    </p>
  );
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("tr");
  const t = dict[lang];
  const [cur, setCur] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState<string>("--:--:--");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [hp, setHp] = useState("");
  const [token, setToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  const ep = endpoints[cur] ?? endpoints[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    const fmt = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lang]);

  async function call(path: string, init?: RequestInit): Promise<Result | null> {
    setLoading(true);
    setError(null);
    const started = performance.now();
    try {
      const res = await fetch(path, { cache: "no-store", ...init });
      const body: unknown = await res.json();
      const r = { status: res.status, ms: Math.round(performance.now() - started), body };
      setResult(r);
      return r;
    } catch {
      setError(t.netError);
      return null;
    } finally {
      setLoading(false);
    }
  }

  function select(i: number) {
    setCur(i);
    setResult(null);
    setError(null);
    setFormErrors({});
    if (endpoints[i].method === "GET") call(endpoints[i].path);
  }

  useEffect(() => {
    call("/api/profile");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = t.errName;
    if (!EMAIL_RE.test(form.email.trim())) errs.email = t.errEmail;
    if (form.message.trim().length < 10) errs.message = t.errMessage;
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (CAPTCHA_ENABLED && !token) {
      setError(t.captcha);
      return;
    }

    const r = await call("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, website: hp, turnstileToken: token }),
    });
    setToken("");
    setCaptchaKey((k) => k + 1);
    if (r && r.status === 201) {
      setForm(emptyForm);
      setHp("");
    }
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-cyan-400/60";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200">
      <header className="sticky top-0 z-10 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cyan-400 font-mono text-sm font-bold text-zinc-950">
            MÇ
          </div>
          <nav className="flex flex-1 gap-2 overflow-x-auto font-mono text-xs [scrollbar-width:none]">
            {endpoints.map((e, i) => (
              <button
                key={e.path}
                onClick={() => select(i)}
                aria-pressed={i === cur}
                className={`flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors ${
                  i === cur ? "bg-zinc-800 text-zinc-50" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${methodStyle[e.method]}`}>
                  {e.method}
                </span>
                {e.path.replace("/api", "")}
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label="Language"
              className="flex overflow-hidden rounded-md border border-zinc-800 font-mono text-xs"
            >
              {(["tr", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`px-2 py-1.5 uppercase transition-colors ${
                    lang === l ? "bg-zinc-100 font-semibold text-zinc-950" : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2 rounded-md border border-zinc-800 px-2.5 py-1.5 font-mono text-xs md:flex">
              <span className="text-zinc-500">{t.city}</span>
              <span className="tabular-nums text-zinc-100">{now}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-10">
        <section>
          <SectionLabel>{t.live}</SectionLabel>
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 font-mono text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${methodStyle[ep.method]}`}>
                  {ep.method}
                </span>
                <span className="truncate text-zinc-100">{ep.path}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {result && (
                  <span className={`text-xs ${result.status < 300 ? "text-emerald-400" : "text-rose-400"}`}>
                    ● {result.status} · {result.ms}ms
                  </span>
                )}
                {ep.method === "GET" && (
                  <button
                    onClick={() => call(ep.path)}
                    disabled={loading}
                    aria-label={t.retry}
                    className="rounded-md border border-zinc-700 px-2 py-1 text-xs text-zinc-300 transition-colors hover:border-cyan-400/60 hover:text-cyan-300 disabled:opacity-40"
                  >
                    {loading ? "…" : "↻"}
                  </button>
                )}
              </div>
            </div>
            <div className="min-h-44 overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-400">
              {error && <p className="text-rose-400">{error}</p>}
              {!error && !result && (
                <p className="text-zinc-600">{loading ? t.loading : t.pick}</p>
              )}
              {result && <Json value={result.body} />}
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>{t.routes}</SectionLabel>
          <div className="space-y-2">
            {endpoints.map((e, i) => (
              <button
                key={e.path}
                onClick={() => select(i)}
                className={`group flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left transition-colors ${
                  i === cur
                    ? "border-cyan-400/50 bg-zinc-900"
                    : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900"
                }`}
              >
                <span className={`w-14 shrink-0 rounded-md py-1 text-center font-mono text-xs font-semibold ${methodStyle[e.method]}`}>
                  {e.method}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-base font-medium text-zinc-100">{e.path}</span>
                  <span className="block truncate text-sm text-zinc-500">{e.desc[lang]}</span>
                </span>
                <span className="text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-cyan-300">→</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <SectionLabel>{t.form}</SectionLabel>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="mb-4 font-mono text-sm text-zinc-400">
              <span className={`mr-2 rounded px-2 py-0.5 text-xs font-semibold ${methodStyle.POST}`}>POST</span>
              /api/messages
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="text-xs text-zinc-500">{t.name}</label>
                <input id="name" className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {formErrors.name && <p className="text-xs text-rose-400">{formErrors.name}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-xs text-zinc-500">{t.email}</label>
                <input id="email" type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                {formErrors.email && <p className="text-xs text-rose-400">{formErrors.email}</p>}
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="message" className="text-xs text-zinc-500">{t.message}</label>
                <textarea id="message" rows={4} className={inputClass} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                {formErrors.message && <p className="text-xs text-rose-400">{formErrors.message}</p>}
              </div>
            </div>
            <input
              type="text"
              name="website"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            {CAPTCHA_ENABLED && (
              <div className="mt-4">
                <Turnstile key={captchaKey} onToken={setToken} />
              </div>
            )}
            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                onClick={submit}
                disabled={loading}
                className="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 disabled:opacity-50"
              >
                {loading ? t.sending : t.send}
              </button>
              {result && ep.method === "POST" && result.status === 201 && (
                <span className="font-mono text-xs text-emerald-400">{t.received}</span>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}