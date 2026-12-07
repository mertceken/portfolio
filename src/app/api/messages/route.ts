import { Resend } from "resend";
import { profile } from "@/data/portfolio";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 3;
const CAPTCHA_ENABLED = false;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  const limited = recent.length >= MAX_REQUESTS;
  if (!limited) recent.push(now);
  hits.set(ip, recent);
  return limited;
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error("[contact] TURNSTILE_SECRET_KEY tanımlı değil");
    return false;
  }
  if (!token) return false;

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

  if (isRateLimited(ip)) {
    return Response.json(
      { error: "Çok fazla istek gönderdin. Biraz sonra tekrar dene." },
      { status: 429 },
    );
  }

  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "Geçersiz JSON gönderildi." }, { status: 400 });
  }

  if (typeof data.website === "string" && data.website.trim() !== "") {
    return Response.json({ status: "sent", replyWithin: profile.replyWithin }, { status: 201 });
  }

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Adını yaz.";
  if (!EMAIL_RE.test(email)) errors.email = "Geçerli bir e-posta gir.";
  if (message.length < 10) errors.message = "Mesaj en az 10 karakter olmalı.";

  if (Object.keys(errors).length > 0) {
    return Response.json({ errors }, { status: 400 });
  }

  if (CAPTCHA_ENABLED) {
    const turnstileToken = typeof data.turnstileToken === "string" ? data.turnstileToken : "";
    const human = await verifyTurnstile(turnstileToken, ip);
    if (!human) {
      return Response.json(
        { error: "Doğrulama başarısız oldu. Lütfen tekrar dene." },
        { status: 403 },
      );
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL;
  if (!apiKey || !to) {
    console.error("[contact] RESEND_API_KEY veya CONTACT_EMAIL tanımlı değil");
    return Response.json(
      { error: "Mail servisi henüz yapılandırılmadı." },
      { status: 500 },
    );
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: process.env.CONTACT_FROM ?? "Yeni Mesaj <onboarding@resend.dev>",
    to,
    replyTo: email,
    subject: `Yeni mesaj : ${name.slice(0, 60)}`,
    text: `Ad: ${name}\nE-posta: ${email}\n\n${message}`,
  });

  if (error) {
    console.error("[contact] mail gönderilemedi:", error.name);
    return Response.json(
      { error: "Mesaj gönderilemedi. Lütfen tekrar dene." },
      { status: 502 },
    );
  }

  return Response.json(
    { status: "sent", replyWithin: profile.replyWithin },
    { status: 201 },
  );
}