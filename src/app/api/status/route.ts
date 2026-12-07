import { profile } from "@/data/portfolio";

export async function GET() {
  const localTime = new Intl.DateTimeFormat("tr-TR", {
    timeZone: profile.timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  return Response.json({
    available: profile.available,
    localTime,
    timezone: profile.timezone,
    typicalReplyWithin: profile.replyWithin,
  });
}
