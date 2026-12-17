import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  const [setting, apiKey] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "global" }, select: { ecommerceGptEnabled: true, ecommerceGptPointsCost: true, ecommerceNanoEnabled: true, ecommerceNanoPointsCost: true } }),
    getGrsAIApiKey(),
  ]);
  return NextResponse.json({
    gptEnabled: !!apiKey && (setting?.ecommerceGptEnabled ?? false),
    gptPointsCost: setting?.ecommerceGptPointsCost ?? 5,
    nanoEnabled: !!apiKey && (setting?.ecommerceNanoEnabled ?? false),
    nanoPointsCost: setting?.ecommerceNanoPointsCost ?? 5,
  }, { headers: { "Cache-Control": "no-store" } });
}
