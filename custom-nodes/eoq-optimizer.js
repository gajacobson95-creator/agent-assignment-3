/**
 * Inventory Optimization Planner — Economic Order Quantity (EOQ).
 * Implements EOQ plus assumption-boundary detection for LLM exception handling.
 */
const all = $input.all().map(i => i.json);
const ORDERING_COST_USD = 50;

function partition(rows) {
  const inventory = rows.filter(r => "on_hand" in r);
  const sales = rows.filter(r => "units_sold" in r);
  return { inventory, sales };
}

function annualDemand(salesForSku) {
  return salesForSku.reduce((acc, r) => acc + Number(r.units_sold), 0);
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
}

function coefficientOfVariation(values) {
  if (values.length < 2) return 0;
  const avg = mean(values);
  if (avg === 0) return 0;
  const variance = values.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) / values.length;
  return Math.sqrt(variance) / avg;
}

function eoq(D, S, H) {
  const demand = Number(D);
  const orderingCost = Number(S);
  const holdingCost = Number(H);

  if (!Number.isFinite(demand) || !Number.isFinite(orderingCost) || !Number.isFinite(holdingCost)) return 0;
  if (demand <= 0 || orderingCost <= 0 || holdingCost <= 0) return 0;

  return Math.round(Math.sqrt((2 * demand * orderingCost) / holdingCost));
}

function detectViolations(inv, salesSeries) {
  const flags = [];
  const series = [...salesSeries].sort((a, b) => a.month.localeCompare(b.month));
  const units = series.map(row => Number(row.units_sold));
  const D = annualDemand(series);

  const first3 = mean(units.slice(0, 3));
  const last3 = mean(units.slice(-3));
  const prior9 = mean(units.slice(0, Math.max(0, units.length - 3)));
  const cv = coefficientOfVariation(units);

  if (prior9 > 0 && last3 > prior9 * 2.5) flags.push("viral_spike");
  if (first3 > 0 && last3 < first3 * 0.5) flags.push("declining");
  if (D < 60) flags.push("low_velocity");
  if (Number(inv.lead_time_days) > 28 && cv > 0.35) flags.push("long_lead_time");
  if (Number(inv.on_hand) > Number(inv.reorder_point) * 5) flags.push("excessive_on_hand");
  if (Number(inv.on_hand) <= Number(inv.reorder_point)) flags.push("stockout_risk");

  return [...new Set(flags)];
}

const { inventory, sales } = partition(all);
const salesBySku = sales.reduce((acc, r) => {
  (acc[r.sku] = acc[r.sku] || []).push(r);
  return acc;
}, {});

for (const sku of Object.keys(salesBySku)) {
  salesBySku[sku].sort((a, b) => a.month.localeCompare(b.month));
}

const results = [];

for (const inv of inventory) {
  const series = salesBySku[inv.sku] || [];
  const D = annualDemand(series);
  const H = Number(inv.holding_cost_per_unit_year);
  const Q = eoq(D, ORDERING_COST_USD, H);
  const flags = detectViolations(inv, series);

  results.push({
    sku: inv.sku,
    name: inv.name,
    on_hand: Number(inv.on_hand),
    reorder_point: Number(inv.reorder_point),
    annual_demand: D,
    eoq_units: Q,
    holding_cost_per_unit_year: H,
    ordering_cost_usd: ORDERING_COST_USD,
    assumption_flags: flags,
    needs_llm_review: flags.length > 0,
  });
}

return results.map(r => ({ json: r }));
