import { workExperiences } from "@/data/portfolio";
 
export async function GET() {
  return Response.json(workExperiences);
}
 