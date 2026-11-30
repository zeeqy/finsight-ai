# FinSight AI performance results (backend)

Run 2026-11-30T00:57:48.589Z. AMD Ryzen 7 7435HS, 16 threads, 44 GB RAM, Windows_NT 10.0.26300, Node v24.14.1.
Client, Express, ML service and MySQL all ran on this one laptop, over localhost, so network delay is not included and the test client shares the CPU with the servers.
Express ran under nodemon in development mode. Seed data: one user with 500 transactions over 6 months, 3 goals, 3 budgets.

Times are milliseconds. Targets were fixed before measuring: p95 ≤ 1,000 ms for reads, calculations and ML; ≤ 10,000 ms for AI chat and uploads (Nielsen 1993).

## A. Response time, one request at a time

| Area | Endpoint | n | Mean | p50 | p95 | p99 | Target | Result |
|---|---|---|---|---|---|---|---|---|
| General | GET /api/health | 100 | 2.8 | 2.6 | 3.9 | 6.4 | 1000 | Met |
| General | POST /api/auth/login (bcrypt) | 30 | 122 | 122.3 | 132.5 | 155.9 | 1000 | Met |
| Spend Analyser | GET summary (one month) | 100 | 5.4 | 4.9 | 6.8 | 10.7 | 1000 | Met |
| Spend Analyser | GET list (one month) | 100 | 3.9 | 3.8 | 5.1 | 6.7 | 1000 | Met |
| Spend Analyser | GET list (all 500 rows) | 100 | 8.1 | 7.2 | 12.7 | 27.2 | 1000 | Met |
| Spend Analyser | GET budgets | 100 | 4.1 | 3.7 | 6.3 | 10.2 | 1000 | Met |
| AI Advisor | GET advisor context | 100 | 10.4 | 9.9 | 14.9 | 17.7 | 1000 | Met |
| Loan | POST loan calculate (maths only) | 100 | 1.8 | 1.7 | 2.7 | 3.2 | 1000 | Met |
| Loan | POST loan predict (XGBoost + save) | 100 | 30.5 | 29.2 | 46.5 | 58.5 | 1000 | Met |
| Goals | GET goals list | 100 | 7.9 | 7 | 10.3 | 18.7 | 1000 | Met |
| Goals | POST goals simulate (gold cached) | 100 | 7 | 7 | 9.5 | 13.2 | 1000 | Met |
| Insurance | POST insurance predict (+ SHAP + save) | 100 | 12.9 | 12.4 | 15.2 | 15.9 | 1000 | Met |
| Spend Analyser | GET insights (recurring + forecast, 500 rows) | 100 | 6.7 | 6.2 | 9.5 | 13.3 | 1000 | Met |
| Health Check | GET health index | 100 | 4.9 | 4.7 | 5.8 | 6.5 | 1000 | Met |
| Health Check | POST simulate a car loan | 100 | 7.4 | 7.1 | 8.9 | 12.1 | 1000 | Met |
| Loan | POST debt payoff plan | 100 | 2 | 1.9 | 2.3 | 2.9 | 1000 | Met |
| Insurance | POST protection check | 100 | 6.4 | 6 | 8.9 | 11.7 | 1000 | Met |
| AI Advisor | POST chat (offline fallback) | 50 | 78.1 | 30.3 | 55.3 | 2291.5 | 10000 | Met |
| AI Advisor | POST chat (Gemini, live) | 10 | 25990.1 | 26442 | 27139.9 | 27139.9 | 10000 | NOT met |

## B. ML service, called directly

| Model | n | Mean | p50 | p95 | p99 | Result |
|---|---|---|---|---|---|---|
| Categoriser, 1 description | 100 | 5.1 | 4.9 | 6.9 | 7.6 | Met |
| Categoriser, 100 descriptions | 50 | 13.7 | 13.5 | 16.8 | 18.9 | Met |
| Categoriser, 1,000 descriptions | 20 | 100 | 90 | 149.3 | 162 | Met |
| Categoriser, 5,000 descriptions | 10 | 444.6 | 448.5 | 471.3 | 471.3 | Met |
| XGBoost loan default | 100 | 14.4 | 14.2 | 16.4 | 17.7 | Met |
| Logistic Regression insurance + SHAP | 100 | 7.7 | 7 | 11 | 11.5 | Met |
| ARIMA gold forecast, 60 months | 50 | 21 | 19.9 | 27.5 | 29.8 | Met |

## C. Statement upload time

| Rows | Repeats | Engine | p50 (ms) | Max (ms) | ms per row | Target | Result |
|---|---|---|---|---|---|---|---|
| 50 | 5 | ml_model | 89.3 | 103 | 1.79 | 10000 | Met |
| 500 | 5 | ml_model | 588.3 | 621.1 | 1.18 | 10000 | Met |
| 2000 | 3 | ml_model | 2358.5 | 2364.8 | 1.18 | 10000 | Met |
| 5000 | 3 | ml_model | 5804 | 5849.2 | 1.16 | 10000 | Met |

## D. Load test, 15 seconds per level

"Reads" loops the requests behind the dashboard, goals and advisor pages. "ML" loops loan and insurance predictions, each writing a row to MySQL. Each simulated user sends its next request as soon as the last one returns, with no thinking time, so 25 here means far more traffic than 25 real people.

| Mix | Users | Requests | Req/s | Failed | p50 | p95 | p99 | Max |
|---|---|---|---|---|---|---|---|---|
| Reads | 1 | 2069 | 137.9 | 0 | 6.6 | 14.5 | 16.7 | 35.2 |
| Reads | 10 | 6115 | 407.7 | 0 | 21.8 | 50.1 | 63.6 | 86.5 |
| Reads | 25 | 6360 | 424 | 0 | 52.5 | 129.7 | 152.7 | 177.2 |
| Reads | 50 | 6597 | 439.8 | 0 | 100 | 255.2 | 288.4 | 325 |
| Reads | 100 | 6805 | 453.7 | 0 | 197.2 | 508.2 | 552.2 | 627.6 |
| ML | 1 | 718 | 47.9 | 0 | 21 | 31 | 34.2 | 37.7 |
| ML | 10 | 1563 | 104.2 | 0 | 91.2 | 156.3 | 175.9 | 197.4 |
| ML | 25 | 1600 | 106.7 | 0 | 225.9 | 379.6 | 424 | 593.3 |
| ML | 50 | 1660 | 110.7 | 0 | 365 | 697 | 767.9 | 1118.4 |
