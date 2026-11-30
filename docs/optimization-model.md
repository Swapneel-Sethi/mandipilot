# MandiPilot optimization model

## Decision

Choose a destination for each available kilogram of produce so the FPO maximizes total net realization.

## Net realization

```text
sale price
minus transport cost
minus storage cost
```

## Hard constraints

1. A destination cannot receive more than its remaining capacity.
2. A destination cannot receive a lot below its minimum quality grade.
3. Unallocated quantity is reported rather than hidden.

## Prototype assumption

Lots are divisible. This makes the demo model a linear capacity allocation problem. Feasible lot destination pairs are scored by net value per kilogram and allocated in descending order until lot or destination capacity is exhausted.

## Why this is explainable

Every allocation row contains the lot, destination, quantity, sale value, transport cost, storage cost, net value and a reason string.

## Production extensions

A production system can add route distance from a map provider, live vehicle availability, buyer payment risk, delivery time windows, perishability, storage limits, contract minimums and multi objective optimization.
