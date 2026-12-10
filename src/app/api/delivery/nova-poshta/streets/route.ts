import { NextResponse } from "next/server";
import { searchNovaPoshtaStreets } from "@/lib/nova-poshta";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cityRef = searchParams.get("cityRef") ?? undefined;
  const cityName = searchParams.get("cityName") ?? undefined;
  const q = searchParams.get("q") ?? "";

  const result = await searchNovaPoshtaStreets({
    cityRef,
    cityName,
    query: q,
  });
  return NextResponse.json(result);
}
