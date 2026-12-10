import { NextResponse } from "next/server";
import { searchNovaPoshtaCities } from "@/lib/nova-poshta";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const result = await searchNovaPoshtaCities(q);
  return NextResponse.json(result);
}
