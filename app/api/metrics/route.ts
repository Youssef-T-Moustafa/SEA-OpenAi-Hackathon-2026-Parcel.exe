// GET /api/metrics → measured per-shipment consumption (cost, time, tokens, decision mix) from recorded real runs.
// Feeds the judge-facing Impact view (monthly projection).
import { metricsSummary } from "@/lib/metrics-summary";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(metricsSummary());
}
