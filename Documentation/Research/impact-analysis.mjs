// Offline reproduction of the dated research02 impact analysis. No API calls.
// Usage from repo root: node Documentation/Research/impact-analysis.mjs
// Fails on snapshot drift: re-audit a new recording before changing the hash.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const bytes = fs.readFileSync(new URL('../../data/demo-cache.json', import.meta.url));
const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
// Git checkouts may use CRLF on Windows and LF elsewhere; ignore only that change.
const lfNormalizedSha256 = crypto.createHash('sha256').update(bytes.toString('utf8').replace(/\r\n/g, '\n')).digest('hex');
assert.equal(lfNormalizedSha256, '6b6e2209f76f273ca2c26c5cd28fde5bf0dc58cc30fd93f966f71129993e7f65', 'Recording changed; re-audit before publishing new numbers');
const records = Object.entries(JSON.parse(bytes));
const initialDocs = records.filter(([key]) => key.startsWith('ingest:'));
const clarifications = records.filter(([key]) => /\|.+=/.test(key));
const initialText = records.filter(([key]) => !key.startsWith('ingest:') && !/\|.+=/.test(key));
assert.deepEqual([records.length, initialDocs.length, initialText.length, clarifications.length], [28, 13, 13, 2]);
const docIds = new Set(initialDocs.map(([, v]) => v.result.input.sampleId));
assert.equal(docIds.size, 13);
for (const [, v] of clarifications) assert(docIds.has(v.result.input.sampleId), 'Unpaired follow-up');

function cohort(entries, cases) {
  let calls = 0, ordinaryUSD = 0, all30mWriteUSD = 0;
  const tokens = {};
  const perCase = new Map();
  for (const [key, v] of entries) {
    const r = v.result, m = r.metrics.llm;
    assert.equal(m.failed, 0, `${key}: failed call needs billing reconciliation`);
    assert.equal(r.llmCalls.length, m.calls);
    const sum = { input: 0, cached: 0, output: 0, reasoning: 0 };
    for (const call of r.llmCalls) {
      assert.equal(call.ok, true);
      assert.equal(call.model, 'gpt-6-luna', 'Unreviewed model');
      assert(['responses', 'decisions'].includes(call.api), 'Unreviewed API');
      assert(call.tokens, 'Missing usage');
      for (const name of Object.keys(sum)) {
        assert(Number.isSafeInteger(call.tokens[name]) && call.tokens[name] >= 0, `Invalid ${name}`);
        sum[name] += call.tokens[name];
      }
      const t = call.tokens;
      assert(t.cached <= t.input && t.reasoning <= t.output);
      assert(t.input < 272000, 'Long-context pricing needs review');
      assert.equal(t.cached, 0, 'This audited snapshot had zero cache reads');
      if (call.api === 'decisions') assert.equal(t.output, 0);
      const outputRate = call.api === 'responses' ? 0.50 : 0;
      ordinaryUSD += ((t.input - t.cached) * 0.10 + t.cached * 0.01 + t.output * outputRate) / 1e6;
      // Sensitivity only: replace ordinary rate with 30-minute write rate.
      // Not measured writes, and NOT an upper bound on the provider bill.
      all30mWriteUSD += ((t.input - t.cached) * 0.125 + t.cached * 0.01 + t.output * outputRate) / 1e6;
      tokens[call.api] ??= { calls: 0, input: 0, cached: 0, output: 0, reasoning: 0 };
      tokens[call.api].calls++;
      for (const name of Object.keys(sum)) tokens[call.api][name] += t[name];
      calls++;
    }
    assert.deepEqual(sum, m.tokens, `${key}: call/aggregate token mismatch`);
    assert(Number.isFinite(r.metrics.totalMs) && r.metrics.totalMs >= 0);
    const id = r.input.sampleId;
    perCase.set(id, (perCase.get(id) ?? 0) + r.metrics.totalMs);
  }
  assert.equal(perCase.size, cases);
  const durations = [...perCase.values()];
  return {
    cases, runs: entries.length, calls, tokens,
    ordinaryUSD, all30mWriteUSD,
    ordinaryUSDPerCase: ordinaryUSD / cases,
    all30mWriteUSDPerCase: all30mWriteUSD / cases,
    processingSeconds: { mean: durations.reduce((a,b) => a+b, 0)/cases/1000, min: Math.min(...durations)/1000, max: Math.max(...durations)/1000 },
  };
}

const cohorts = {
  documentInitial: cohort(initialDocs, 13),
  structuredInitial: cohort(initialText, 13),
  documentWithRecordedFollowups: cohort([...initialDocs, ...clarifications], 13),
  clarificationOnly: cohort(clarifications, 2),
};
const fx = 4.1905; // S144: BNM 4 Dec 2026, 12:00 reference; not billing FX.
const exampleKg = 5; // Scenario, not average shipment weight.
const dayFee = 50 + 1.5 * exampleKg; // S143: both components daily, after grace.
const basis = cohorts.documentWithRecordedFollowups;
const scenarios = [10000, 100000, 1000000].map(processedCases => {
  const costsMYR = [basis.ordinaryUSDPerCase, basis.all30mWriteUSDPerCase].map(c => processedCases*c*fx);
  return {
    label: 'CONDITIONAL: same synthetic mix; no measured benefit; excludes other costs',
    processedCases, costsMYR,
    apiOnlyBreakevenWholeAvoided5kgDays: costsMYR.map(c => Math.ceil(c/dayFee)),
    avoidedDayScenarios: [0, 1, 10, 100].map(days => ({
      days, grossAvoidedFeeMYR: days*dayFee,
      apiOnlyContributionMYR: costsMYR.map(c => days*dayFee-c),
    })),
  };
});
const nationalScale = [
  { label: '2026 Jan-Oct K1+K2 transaction monthly average; NOT shipments or eligible cases', count: 924151.9 },
  { label: '2026 H1 international courier parcel monthly average; both directions combined', count: 1144100 },
].map(x => ({ ...x, assumption: 'Illustrative one processed case per item at 100% coverage; do not add these series',
  conditionalTokenUSD: [basis.ordinaryUSDPerCase, basis.all30mWriteUSDPerCase].map(c => x.count*c) }));

// Different charge events and tax bases: do not average as a generic hold fee.
const carrierIllustrations = [
  { provider: 'DHL Express MY', unit: '5kg assessed storage, one billed shipment-day after grace', feeMYR: 57.5, tax: 'excludes Service Tax', source: 'S143' },
  { provider: 'FedEx MY', unit: 'qualifying manual-document handling shipment, avoided by actual carrier ETD + digital AWB', feeMYR: 21.2, tax: 'includes stated 6% Service Tax', source: 'S145; suspension announced 18 Jan 2027' },
  { provider: 'Westports', unit: '20ft OOG container, one prevented billed 24h interval or part in >72-504h band', feeMYR: 37.5, tax: 'tariff amount; invoice taxes/other charges separate', source: 'S152 effective 1 Feb 2026' },
].map(x => ({ ...x, assumedAvoidedUnits: 10, grossConditionalMYR: x.feeMYR*10,
  tokenOnlyContributionMYR: scenarios[0].costsMYR.map(c => x.feeMYR*10-c),
  workloadAssumption: '10000 cases repeating synthetic document/follow-up mix; NOT measured provider workload or prevention; excludes other costs',
}));
const unquantifiedFees = [
  { provider: 'SPX MY', event: 'eligible additional return/redispatch charge', amountMYR: null },
  { provider: 'Ninja Van MY', event: 'eligible contracted return/relabelling charge', amountMYR: null },
  { provider: 'UPS MY', event: 'applicable current Malaysia exception/storage charge', amountMYR: null },
  { provider: 'FedEx MY', event: 'applicable Malaysia storage charge', amountMYR: null },
].map(x => ({ ...x, status: 'N/A: dated applicable contract/quote/invoice required; do not substitute DHL or zero' }));

console.log(JSON.stringify({
  checkedDate: '2026-12-05', sha256, lfNormalizedSha256,
  recordedAt: records.map(([,v]) => v.recordedAt).sort().filter((_, i, a) => i===0 || i===a.length-1),
  priceConditions: 'Standard short context, no regional premium; ordinary input vs all 30m cache writes. No invoice reconciliation, extra usage, other costs, or taxes included.',
  scenarioArrayOrder: ['A: ordinary input', 'B: all recorded input at 30-minute cache-write rate'],
  sources: { rates: 'https://developers.openai.com/api/docs/models/gpt-6-luna', decisions: 'https://developers.openai.com/api/docs/guides/decisions', cache: 'https://developers.openai.com/api/docs/guides/prompt-caching', fee: 'https://mydhl.express.dhl/content/dam/downloads/my/en/rate-guide/service_and_rate_guide_my_en_2026.pdf.coredownload.pdf', fx: 'https://data.bnm.gov.my/dashboards/exchange-rates' },
  cohorts, exampleStorageWeightKg: exampleKg, exampleChargePerDayMYR: dayFee, referenceMYRPerUSD: fx,
  scenarios, nationalScale, carrierIllustrations, unquantifiedFees,
  activeTimeScenarios: [1,5,10].map(netMinutesPerCase => ({ status: 'ASSUMED, NOT MEASURED', processedCases: 10000, netMinutesPerCase, hoursReleased: 10000*netMinutesPerCase/60 })),
}, null, 2));
