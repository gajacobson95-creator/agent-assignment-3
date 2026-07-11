# Assignment 3 — Intelligent E-commerce Supply Chain Manager

## Overview

This project implements a hybrid planning agent for an e-commerce supply-chain scenario. The system decomposes a high-level supply-chain goal into ordered subgoals using a Hierarchical Task Network pattern, then routes work across classical planning algorithms and LLM reasoning agents.

The implemented system combines:

- Master planning with LLM-based task decomposition
- Demand forecasting using a classical moving-average and seasonal-index method
- Inventory optimization using EOQ
- Supplier performance evaluation using LLM reasoning
- Logistics coordination using LLM planning with a classical greedy fallback
- Final aggregation into an auditable supply-chain plan

## Hierarchical Task Network Design

The workflow follows this ordered planning structure:

1. Master Planner
2. Demand Forecasting
3. Inventory EOQ Planning
4. Supplier Performance Review
5. Logistics Coordination
6. Final Output

The Master Planner decomposes the user’s high-level supply-chain goal into subgoals and selects the first unblocked task. This reflects a Hierarchical Task Network approach because the system does not simply call tools in a flat sequence; it reasons about dependencies and routes to the appropriate branch.

Demand forecasting must happen before inventory planning because reorder quantities depend on expected demand. Inventory planning must happen before supplier and logistics decisions because supplier selection and shipping choices depend on what needs to be ordered.

## Classical Algorithm Components

### Demand Forecasting

The Demand Forecasting node implements a classical statistical forecast using:

- 3-month moving average
- Month-of-year seasonal index
- Confidence estimate based on demand variability
- Assumption-break detection for unusual demand patterns

The output includes forecast units, moving average, seasonal index, statistical confidence, and notes such as viral spike or declining demand warnings.

This is an appropriate classical method because moving averages and seasonal indices are transparent, auditable, and suitable for stable recurring SKU demand.

### Inventory EOQ Optimization

The EOQ optimizer implements the Economic Order Quantity formula:

EOQ = sqrt((2DS) / H)

Where:

- D = annual demand
- S = ordering cost
- H = annual holding cost per unit

The node also checks whether EOQ assumptions appear to be broken. It flags conditions such as viral spikes, declining demand, low velocity, long lead times, excessive on-hand inventory, or stockout risk.

This is important because EOQ is useful when assumptions are stable, but it can produce poor recommendations when demand is volatile or operational constraints change.

### Classical Logistics Fallback

The logistics fallback uses a greedy search algorithm. It selects the cheapest feasible carrier that satisfies hard constraints:

- Origin region
- Destination region
- Deadline
- Maximum weight
- Perishability support

When the logistics decision is mostly numeric and constraint-based, the workflow can route to this deterministic planner instead of relying only on an LLM.

## LLM Reasoning Components

### Master Planner Agent

The Master Planner Agent uses an LLM to decompose the high-level goal into ordered subgoals. It produces a structured plan with rationale for each subgoal and selects the next subgoal to execute.

The LLM is appropriate here because the input goal can be ambiguous and may require reasoning about dependencies and planning order.

### Forecast Context Adjuster

The Forecast Context Adjuster receives the classical forecast output and reviews context signals such as viral spike or declining demand flags. It can revise the forecast when the classical model’s assumptions appear weak.

The LLM is used at this seam because demand anomalies may require qualitative interpretation that a moving average alone cannot provide.

### Inventory Exception Handler

The Inventory Exception Handler reviews EOQ outputs when assumption flags are present. For example, if a SKU has stockout risk or viral demand, the LLM can recommend emergency reorder behavior. If a SKU is declining or overstocked, it can recommend holding, markdowns, or liquidation instead of blindly following EOQ.

The LLM is appropriate here because it reasons about exceptions and operational tradeoffs.

### Supplier Performance Monitor

The Supplier Performance Monitor scores suppliers using a weighted rubric that considers reliability, quality, lead time, and payment terms. The LLM returns supplier tiers and recommendations.

This is an LLM-suitable task because supplier review combines structured metrics with judgment about risk and business tradeoffs.

### Logistics Coordinator

The Logistics Coordinator decides whether to use a classical fallback or make an LLM-based routing recommendation. If the routing problem is purely constraint-based, it can use the classical greedy fallback. If soft tradeoffs matter, the LLM can explain the decision.

## Classical vs. LLM Boundary

The project intentionally separates deterministic planning from LLM reasoning.

Classical algorithms are used when:

- The calculation is formula-based
- Inputs are structured
- The decision should be deterministic and auditable
- The assumptions are stable

LLMs are used when:

- The task requires decomposition
- The model’s assumptions may have broken
- A business exception needs interpretation
- Tradeoffs require qualitative reasoning
- A human-readable rationale is needed

This hybrid design avoids using an LLM for simple arithmetic while still using LLM reasoning where it adds value.

## Error Handling and Robustness

The implementation includes several forms of robustness:

- Demand forecasting handles missing or short series by falling back to safe defaults.
- Seasonal index returns 1.0 when no seasonal history is available.
- EOQ returns 0 when demand, ordering cost, or holding cost inputs are invalid.
- EOQ flags situations where assumptions are likely broken.
- Logistics fallback returns no feasible assignment rather than crashing when no carrier satisfies constraints.
- LLM prompts require raw JSON output to keep downstream parsing auditable.

The workflow is designed so that classical outputs can identify when human or LLM review is needed rather than silently producing unreliable recommendations.

## Observability and Auditability

The workflow produces structured JSON outputs at each stage. Important outputs include:

- Forecast units
- Moving average
- Seasonal index
- Statistical confidence
- EOQ units
- Assumption flags
- Supplier scores
- Logistics feasibility
- Final plan summary

These outputs make the decision process inspectable and allow a human reviewer to understand why each recommendation was made.

## Limitations

This is a demonstration workflow, not a production supply-chain platform. Current limitations include:

- Demo data is static rather than connected to a live ERP or order management system.
- The LLM calls depend on API availability and valid JSON responses.
- Supplier scoring is simplified.
- Logistics optimization uses a greedy fallback rather than a full route optimization solver.
- Human approval is represented through workflow outputs rather than an integrated approval UI.

## Future Work

A production version would add:

- Persistent database storage
- Real supplier and carrier APIs
- Retry queues for failed LLM/API calls
- Stronger schema validation
- A human approval interface
- Cost and latency monitoring
- Automated evaluation against known planning scenarios

## AI Assistance Disclosure

I used ChatGPT as a coding and debugging assistant to help complete the assignment tasks, validate syntax, reason through the architecture, and draft this analysis. I reviewed and ran validation checks on the generated files and can explain the workflow structure, algorithms, and code.
