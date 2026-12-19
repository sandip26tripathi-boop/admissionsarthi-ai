import { NextRequest, NextResponse } from "next/server";
import { getLiveCatalogBundle } from "@/lib/catalog-service";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIdentifier(req, "colleges_get");
    const rl = await checkRateLimit(clientIp, 90, 60);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, "en");
    }

    const bundle = await getLiveCatalogBundle();
    return NextResponse.json({
      colleges: bundle.colleges,
      scholarships: bundle.scholarships,
      cutoffsCount: bundle.cutoffsCount,
      source: bundle.source,
      cached: bundle.cached,
      syncedAt: bundle.syncedAt,
      disclaimer:
        "Reference estimates based on prior counselling trends and institutional disclosures. Verify final cutoffs, fees & scholarship dates on linked official websites.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch college catalog right now." },
      { status: 500 }
    );
  }
}
