/**
 * Classical Logistics Planner — greedy fallback.
 * Picks the cheapest feasible carrier that satisfies all hard constraints.
 */
const all = $input.all().map(i => i.json);
const requests = all.filter(x => x.type === "request");
const options = all.filter(x => x.type === "option");

function pickCheapestFeasible(req, options) {
  const feasible = options.filter(option => {
    const originMatches = option.origin_region === req.origin_region;
    const destinationMatches = option.destination_region === req.dest_region;
    const meetsDeadline = Number(option.transit_days) <= Number(req.deadline_days);
    const handlesWeight = Number(option.max_weight_kg) >= Number(req.weight_kg);
    const handlesPerishable = req.perishable === true
      ? option.supports_perishable === true || String(option.supports_perishable).toLowerCase() === "true"
      : true;

    return originMatches && destinationMatches && meetsDeadline && handlesWeight && handlesPerishable;
  });

  if (feasible.length === 0) return null;

  const priced = feasible.map(option => ({
    ...option,
    total_cost_usd: Math.round(Number(req.weight_kg) * Number(option.cost_per_kg) * 100) / 100,
  }));

  return priced.reduce((best, option) => {
    if (option.total_cost_usd < best.total_cost_usd) return option;
    if (option.total_cost_usd === best.total_cost_usd && Number(option.transit_days) < Number(best.transit_days)) return option;
    return best;
  }, priced[0]);
}

const assignments = [];

for (const req of requests) {
  const choice = pickCheapestFeasible(req, options);
  assignments.push({
    request_id: req.request_id,
    weight_kg: Number(req.weight_kg),
    deadline_days: Number(req.deadline_days),
    chosen: choice,
    feasible: choice !== null,
    method: "classical_greedy",
  });
}

return assignments.map(a => ({ json: a }));
