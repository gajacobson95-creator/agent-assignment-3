/**
 * Demand Forecasting Engine — classical statistical forecast.
 * Implements a 3-month moving average and month-of-year seasonal index.
 */
const sales = $input.all().map(i => i.json);

function groupBySku(rows) {
  const out = {};
  for (const r of rows) {
    (out[r.sku] = out[r.sku] || []).push(r);
  }
  for (const sku of Object.keys(out)) {
    out[sku].sort((a, b) => a.month.localeCompare(b.month));
  }
  return out;
}

function nextMonth(monthStr) {
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
}

function movingAverage(series) {
  if (!Array.isArray(series) || series.length === 0) return 0;
  const recent = series.slice(-3);
  return mean(recent.map(row => Number(row.units_sold)));
}

function seasonalIndex(series, targetMonth) {
  if (!Array.isArray(series) || series.length === 0) return 1.0;

  const monthPart = String(targetMonth).split("-")[1];
  const matchingRows = series.filter(row => String(row.month).split("-")[1] === monthPart);
  if (matchingRows.length === 0) return 1.0;

  const overallMean = mean(series.map(row => Number(row.units_sold)));
  if (overallMean === 0) return 1.0;

  const monthMean = mean(matchingRows.map(row => Number(row.units_sold)));
  return monthMean / overallMean;
}

const bySku = groupBySku(sales);
const results = [];

for (const sku of Object.keys(bySku)) {
  const series = bySku[sku];
  const last = series[series.length - 1].month;
  const target = nextMonth(last);

  const ma = movingAverage(series);
  const si = seasonalIndex(series, target);
  const forecast = ma * si;

  const units = series.map(row => Number(row.units_sold));
  const variance = series.length > 1
    ? units.reduce((acc, value) => acc + Math.pow(value - ma, 2), 0) / series.length
    : 0;
  const cv = ma > 0 ? Math.sqrt(variance) / ma : 1;
  const confidence = Math.max(0, Math.min(1, 1 - cv));

  const last3 = mean(series.slice(-3).map(row => Number(row.units_sold)));
  const prior9 = mean(series.slice(0, -3).map(row => Number(row.units_sold)));
  const first3 = mean(series.slice(0, 3).map(row => Number(row.units_sold)));
  const notes = [];
  if (prior9 > 0 && last3 > prior9 * 2.5) notes.push("viral_spike_possible");
  if (first3 > 0 && last3 < first3 * 0.5) notes.push("declining_demand_possible");

  results.push({
    sku,
    name: series[0].name,
    target_month: target,
    forecast_units: Math.round(forecast),
    moving_avg: Math.round(ma * 10) / 10,
    seasonal_index: Math.round(si * 100) / 100,
    statistical_confidence: Math.round(confidence * 100) / 100,
    method: "moving_avg_3 × seasonal_index",
    notes,
  });
}

return results.map(r => ({ json: r }));
