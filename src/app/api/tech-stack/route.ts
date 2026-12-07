import { techStack } from "@/data/portfolio";

export async function GET() {
  return Response.json(techStack);
}