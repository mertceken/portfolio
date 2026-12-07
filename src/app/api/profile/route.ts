import { profile } from "@/data/portfolio";

export async function GET() {
  return Response.json(profile);
}
