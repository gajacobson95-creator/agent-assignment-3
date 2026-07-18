## Grade: 93 / 100

**Assignment:** E-Commerce Supply Chain Manager (n8n)  
**Attempt:** 1 of 2  ·  **Graded:** 2026-07-18  ·  Commit `f63cabc`

### Score breakdown
| Criterion | Max | Earned | Notes |
|-----------|-----|--------|-------|
| mp_1 | 8 | 7 | System prompt defines an explicit output schema with a next_subgoal field constrained to exactly forecast\|inventory\|supplier\|logistics, and the downstream Switch (Route on Subgoal) routes on that field across 4 branches. Prompt quality is excellent. Held one point off the top because full credit requires a demo video showing >=3 branches end-to-end, and no demo/link is present in the repo or analysis.md. (`workflows/supply-chain-manager-starter.json (Master Planner Agent node, jsonBody.system); Route on Subgoal node routes on $json.next_subgoal`) |
| mp_2 | 10 | 9 | Prompt includes two worked HTN-style decomposition examples that show goal -> ordered subgoals -> next_subgoal selection, contrasting a fresh-planning goal (next_subgoal=forecast) with a partially-complete goal (next_subgoal=logistics). Reflective analysis.md present (1163 words). Examples are effective but fairly terse (one sentence each) rather than fully expanded decompositions. (`workflows/supply-chain-manager-starter.json (Master Planner Agent node, system prompt 'Example 1'/'Example 2'); analysis.md:76-81`) |
| df_1 | 6 | 6 | movingAverage() slices the trailing 3 rows and averages units_sold via mean(); correct trailing-window average with sane empty-input guard. (`custom-nodes/demand-forecast.js:29-33`) |
| df_2 | 8 | 8 | seasonalIndex() filters rows to the same month-of-year and returns monthMean/overallMean, the standard seasonal factor; forecast = ma * si (line 59). Safe fallbacks to 1.0 on missing history. Correct. (`custom-nodes/demand-forecast.js:35-47,59`) |
| df_3 | 4 | 4 | Prompt takes the numeric classical forecast row in and emits schema-conformant JSON (sku, revised_forecast, delta_pct, reasoning, context_signals_used), keying revisions off the notes/viral_spike/declining signals with auditability bounds. Fully meets DF-3. (`workflows/supply-chain-manager-starter.json (Forecast Context Adjuster node, jsonBody.system)`) |
| eoq_1 | 8 | 8 | eoq() returns Math.round(sqrt(2*D*S/H)) with finite/positive input guards. Closed-form formula correct. (`custom-nodes/eoq-optimizer.js:31-40`) |
| eoq_2 | 10 | 9 | detectViolations() catches the viral case (viral_spike when last3 > 2.5x prior9, plus stockout_risk when on_hand <= reorder_point) and the dying case (declining when last3 < 0.5x first3, plus excessive_on_hand when on_hand > 5x reorder_point), and adds low_velocity/long_lead_time. Both boundary cases are covered and analysis.md reflects on them. Slightly short of full credit because the demand and inventory signals are decoupled (separate flags) rather than a single correlated 'spike AND below reorder' / 'dying AND far above reorder' heuristic; the LLM handler must combine them. (`custom-nodes/eoq-optimizer.js:42-61; analysis.md:46-60`) |
| eoq_3 | 4 | 4 | Prompt maps each flag to a concrete action: viral_spike/stockout_risk -> emergency reorder, declining/excessive_on_hand -> hold/markdown/liquidate, low_velocity -> ~30-day conservative qty, long_lead_time -> expedite/supplier review, and requires naming the failed EOQ assumption. Meets EOQ-3 fully. (`workflows/supply-chain-manager-starter.json (Inventory Exception Handler node, jsonBody.system)`) |
| sp_1 | 14 | 12 | Prompt scores suppliers 0-100 across 4 explicitly-weighted dimensions (reliability 35%, quality 30%, lead time 20%, payment terms 15%, summing to 100%) with tier cutoffs, and analysis.md is present. Deducted for an internal inconsistency: the required score_breakdown schema still lists {cost, lead_time, reliability, quality} while the weighted rubric substitutes payment terms for cost, so the breakdown field the model must emit does not match the four weighted dimensions. (`workflows/supply-chain-manager-starter.json (Supplier Performance Monitor node, jsonBody.system); analysis.md:94-98`) |
| lg_1 | 6 | 6 | Prompt explicitly enumerates hard constraints (origin, destination, deadline, max weight, perishability) and soft preferences (lower cost, lower transit-time risk, deadline slack) and reasons over both. Meets LG-1. (`workflows/supply-chain-manager-starter.json (Logistics Coordinator (LLM) node, jsonBody.system)`) |
| lg_2 | 10 | 10 | pickCheapestFeasible() filters carriers by all hard constraints (region match, transit<=deadline, weight capacity, perishable support), returns null when none feasible, then reduces to the cheapest total cost with a transit-days tiebreak. Correct greedy planner. (`custom-nodes/classical-logistics.js:9-34`) |
| lg_3 | 2 | 2 | Prompt emits use_classical_fallback:true for purely numeric requests, and the IF node routes on that boolean to the classical planner. Meets LG-3. (`workflows/supply-chain-manager-starter.json (Logistics Coordinator (LLM) node schema use_classical_fallback; Use Classical Fallback? IF node parses JSON.parse($json.content[0].text).use_classical_fallback)`) |
| fn_1 | 10 | 8 | Final Output aggregates the active branch: parses the Anthropic envelope, builds key_findings summaries per output type, and sets next_recommended_subgoal via an explicit forecast->inventory->supplier->logistics->complete map. Solid business-readable synthesis. Held below full credit because full credit requires the demo video (>=3 branches) which is absent, and the summary strings are somewhat generic. (`workflows/supply-chain-manager-starter.json (Final Output code node, jsCode)`) |
| Integrity deduction | — | 0 | Provided files unmodified |
| **Total** | **100** | **93** | |

### What went well
- All three classical JS nodes are correct and defensively coded: movingAverage/seasonalIndex, eoq (sqrt(2DS/H)), and pickCheapestFeasible (hard-constraint filter + cheapest with transit tiebreak) all implement the intended algorithms with sane empty/invalid-input fallbacks.
- LLM system prompts are consistently well-specified: each defines a strict output JSON schema, and the Master Planner's next_subgoal values are wired directly to the Switch routing and the Logistics Coordinator's use_classical_fallback is wired to the IF node.
- detectViolations() thoughtfully covers both EOQ assumption-break boundary cases (viral spike + stockout_risk, and declining + excessive_on_hand) plus low-velocity and long-lead-time flags, and the Inventory Exception Handler prompt maps each flag to a specific action.
- The 1163-word analysis.md is a genuinely reflective write-up of the classical-vs-LLM boundary, robustness, and limitations, satisfying the reflection gate for mp_2/eoq_2/sp_1.

### What to improve (actionable)
- No demo video (or link in analysis.md) is present, which caps mp_1 and fn_1 below full credit since the rubric requires demonstrating a working end-to-end run touching >=3 of the 4 branches.
- In the Supplier Performance Monitor prompt, the required score_breakdown schema still lists {cost, lead_time, reliability, quality} while the weighted rubric weights payment terms instead of cost - align the emitted breakdown fields with the four weighted dimensions.
- detectViolations() flags demand signals and inventory-position signals independently; correlating them into single heuristics (e.g. 'viral spike AND on_hand below reorder') would sharpen the assumption-break detection the rubric emphasizes.
- The Final Output key_findings summaries are fairly generic strings; richer per-component detail (e.g. surfacing forecast deltas, EOQ quantities, or chosen carriers) would make the aggregated plan more business-readable.

### Automated checks
- ✅ All required files implemented
- ✅ Provided files unmodified
- ✅ 0/0 output artifacts committed
- ✅ Reflection 1163 words

### Resubmission
You may resubmit **once**. Push fixes to this repo, then notify the instructor; we'll re-grade as **Attempt 2 (final)**. This is attempt 1 of 2.

---
*Graded automatically with Claude Code against the course rubric. Questions → contact the instructor.*


---
<sub>🔎 **Autograder record** — attempt 1 of 2 · graded at commit `f63cabc` · delivered 2026-07-18T20:42:49Z. Commits pushed to `main` after this timestamp are treated as a resubmission.</sub>
