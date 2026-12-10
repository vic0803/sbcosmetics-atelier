import { NextResponse } from "next/server";
import { searchNovaPoshtaWarehouses } from "@/lib/nova-poshta";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cityRef = searchParams.get("cityRef") ?? undefined;
  const cityName = searchParams.get("cityName") ?? undefined;
  const q = searchParams.get("q") ?? "";
  const typeParam = searchParams.get("type");
  const type = typeParam === "locker" ? "locker" : "branch";
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? Number(limitParam) : undefined;

  const result = await searchNovaPoshtaWarehouses({
    cityRef,
    cityName,
    query: q,
    type,
    ...(limit && Number.isFinite(limit) ? { limit } : {}),
  });
  return NextResponse.json(result);
}
