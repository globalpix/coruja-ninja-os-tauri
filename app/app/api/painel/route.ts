import { NextResponse } from "next/server";
import { lePainel } from "@/lib/painel";

export const dynamic = "force-dynamic";

export async function GET() {
  const painel = await lePainel();
  return NextResponse.json(painel, {
    headers: { "Cache-Control": "no-store" },
  });
}
