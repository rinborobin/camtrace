import { listDemoPeople } from "@/lib/demo-people";

export async function GET(req: Request) {
  // Reading the request keeps this route dynamic (Cache Components would otherwise prerender it at build time).
  void req.headers;
  return Response.json(listDemoPeople());
}
