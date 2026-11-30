# FinSight AI: final evaluation results (Chapter 4)

All numbers are copied from the output files named under each table. Earlier result files are kept unchanged; the files from this run end in `_final`, and console logs are in `final_raw/`.

## 1. Build and environment

| Item | Value |
|---|---|
| Date of run | 30 Nov 2026 (functional runs started 2026-11-30T00:56:56Z; performance 00:57:48Z; Lighthouse, ML, behaviour, PDF and advisor runs later the same day) |
| Tag | `v1.0-report` (annotated, local) |
| Commit | `c74342b49a9b1f75eb3ab4f24a2fe3e9651f7358` ("Use made-up names in the financial profile test", 2026-11-30 08:51:34 +0800) |
| App code changed after the tag | None. Added after the tag, for measuring only: `evaluation/performance/lighthouse_final.mjs`, `evaluation/performance/gzip_proxy.js`, `evaluation/pdf/run.js`, two run configurations in `.claude/launch.json` |
| Hardware | Lenovo 83JC laptop, AMD Ryzen 7 7435HS (8 cores / 16 threads), 43.7 GB RAM, Micron 512 GB NVMe SSD, on AC power, Windows "Balanced" plan |
| OS | Windows 11 Pro 10.0.26300 (build 26300) |
| Node.js / npm | v24.14.1 / 11.11.0 |
| Python and ML libraries | Python 3.14.4; scikit-learn 1.9.1; xgboost 3.4.1; statsmodels 0.15.0; pandas 3.1.0; numpy 2.5.4; FastAPI 0.162.0 |
| Database | MariaDB 10.4.32 (XAMPP MySQL) |
| LLM | Google Gemini, model list `gemini-3.5-flash, gemini-3.5-flash-lite, gemini-3.8-flash` (code default; `GEMINI_MODELS` not set in `server/.env`) |
| Lighthouse | 12.8.2, headless Chrome |
| Services | MySQL, ML service (FastAPI :8000), Express (:5000, nodemon, development mode) all on this laptop over localhost |
| Gold auto-refit | Off for the whole run (`GOLD_AUTO_UPDATE=off`). ML service reported `bnm_months: []`, so the served gold model is the one trained on data to 2026-09 |
| Other load on the machine | Other apps were left open (Chrome, Docker Desktop, Claude); total CPU use was 17–21% before the Lighthouse runs. Timings include this background load |

## 2. Unit tests

`cd server && npm test` → **109 / 109 passed, 0 failed** (`final_raw/unit_tests_final.txt`, 2181.5 ms).

| Test file | Area | Passed / total |
|---|---|---|
| pdfStatement.test.js | M1 PDF e-statements | 9 / 9 |
| statementDedupe.test.js | M1 duplicate check | 5 / 5 |
| categoryModel.test.js | M1 hybrid categoriser rule | 3 / 3 |
| behaviour.test.js | M1 recurring, forecast, anomaly | 8 / 8 |
| monthlyReview.test.js | M1 month in review | 4 / 4 |
| advisorGrounding.test.js | M2 advisor figure check | 4 / 4 |
| loanCalc.test.js | M3 loan maths | 12 / 12 |
| savingsCalc.test.js | M4 savings maths | 7 / 7 |
| goalDeposits.test.js | M4 TH/ASNB deposits | 5 / 5 |
| purchaseCosts.test.js | M4 house/car costs | 6 / 6 |
| travelGold.test.js | M4 travel FX, gold anchoring, zakat bodies | 3 / 3 |
| financialProfile.test.js | Shared profile and goal surplus | 9 / 9 |
| insuranceRisk.test.js | M5 BMI, tips | 3 / 3 |
| quoteCompare.test.js | M5 quote comparison | 7 / 7 |
| decisions.test.js | Health Check, simulator, debt plan, zakat | 16 / 16 |
| emergencySavings.test.js | Health Check savings history | 3 / 3 |
| loginLimiter.test.js | Security | 3 / 3 |
| security.test.js | Security | 2 / 2 |
| **Total** | | **109 / 109** |

## 3. Functional tests

`node evaluation/functional/run.js` (real API, MySQL, ML service).

| Run | Passed | Failed | Blocked | File |
|---|---|---|---|---|
| With Gemini | **153 / 153** | 0 | 0 | `functional_results_final_gemini.{json,md}` |
| `--no-llm` | **147 / 147** | 0 | 0 | `functional_results_final_nollm.{json,md}` |

The six extra cases in the Gemini run are ADV-L1 to ADV-L6 (live LLM replies).

| Module | With Gemini | `--no-llm` |
|---|---|---|
| Authentication & security | 29 / 29 | 29 / 29 |
| M1 Spend Analyser | 32 / 32 | 32 / 32 |
| M1 Budgets | 4 / 4 | 4 / 4 |
| M2 AI Advisor | 12 / 12 | 6 / 6 |
| M3 Loan Predictor | 20 / 20 | 20 / 20 |
| M4 Life Goals | 25 / 25 | 25 / 25 |
| M5 Insurance | 16 / 16 | 16 / 16 |
| Health Check & decisions | 10 / 10 | 10 / 10 |
| Health Check | 1 / 1 | 1 / 1 |
| ML service | 4 / 4 | 4 / 4 |
| **Total** | **153 / 153** | **147 / 147** |

### TC01–TC11, actual output (Gemini run)

| Code | Expected | Actual | Result |
|---|---|---|---|
| TC01 | 201 + JWT + user in DB | 201, JWT returned, user row exists | PASS |
| TC02 | 401 | 401 | PASS |
| TC03 | 201 + categorised + charts update | 201, 5 inserted, ML engine; summary spend RM 300.00, inflow RM 2,500.00 | PASS |
| TC04 | 422, nothing saved | 422, row count unchanged | PASS |
| TC05 | DSR 50% → Moderate | 50%, Moderate (service-level: the form always has a new loan) | PASS |
| TC05b | RM 72,000 loan, RM 846.72/month, interest RM 19,445.74, total RM 91,445.74 | All four figures exact, reducing balance | PASS |
| TC05b-F | 3% flat: RM 846.67/month, effective 5.5%, tip names the law | RM 846.67, same as 5.5% effective; tip names the 1 Jun 2026 change | PASS |
| TC05c | RM 1,824.07/month, DSR ≈ 47% → Moderate | RM 1,824.07, DSR 47.07%, Moderate | PASS |
| TC06 | High Risk + SHAP chart | High, score 0.9999, 4 SHAP factors | PASS |
| TC07 | Low Risk | Low, score 0.0274 | PASS |
| TC08 | ≈ RM 391.67/month | RM 391.67, On Track | PASS |
| TC09 | Not Feasible + adjusted date | RM 1,500, Not Feasible, adjusted to 2030-08-30 | PASS |
| TC10 | ≈ RM 1,824, DSR ≈ 47% | RM 1824.07, DSR 47.07% | PASS |
| TC11 | Warning + "Not recommended" | DSR 72.34%, Not Recommended, warning shown | PASS |

## 4. Performance

`node evaluation/performance/run.js` (`performance_results_final.{json,md}`). Targets were fixed before the first measurement (Nielsen 1993): p95 ≤ 1,000 ms for reads, calculations and ML; ≤ 10,000 ms for AI chat and uploads; load: 0 failed requests and p95 ≤ 1,000 ms at 25 users. Times in ms.

### A. One request at a time

| Endpoint | n | p50 | p95 | Target | Result |
|---|---|---|---|---|---|
| GET /api/health | 100 | 2.6 | 3.9 | 1000 | Met |
| POST /api/auth/login (bcrypt) | 30 | 122.3 | 132.5 | 1000 | Met |
| GET summary (one month) | 100 | 4.9 | 6.8 | 1000 | Met |
| GET list (one month) | 100 | 3.8 | 5.1 | 1000 | Met |
| GET list (all 500 rows) | 100 | 7.2 | 12.7 | 1000 | Met |
| GET budgets | 100 | 3.7 | 6.3 | 1000 | Met |
| GET advisor context | 100 | 9.9 | 14.9 | 1000 | Met |
| POST loan calculate | 100 | 1.7 | 2.7 | 1000 | Met |
| POST loan predict (XGBoost + save) | 100 | 29.2 | 46.5 | 1000 | Met |
| GET goals list | 100 | 7 | 10.3 | 1000 | Met |
| POST goals simulate | 100 | 7 | 9.5 | 1000 | Met |
| POST insurance predict (+ SHAP + save) | 100 | 12.4 | 15.2 | 1000 | Met |
| GET insights (recurring + forecast) | 100 | 6.2 | 9.5 | 1000 | Met |
| GET health index | 100 | 4.7 | 5.8 | 1000 | Met |
| POST simulate a car loan | 100 | 7.1 | 8.9 | 1000 | Met |
| POST debt payoff plan | 100 | 1.9 | 2.3 | 1000 | Met |
| POST protection check | 100 | 6 | 8.9 | 1000 | Met |
| POST chat (offline fallback) | 50 | 30.3 | 55.3 | 10000 | Met |
| POST chat (Gemini, live) | 10 | 26442 | 27139.9 | 10000 | **Not met** |

**Why the Gemini timing missed (see section 9):** in every one of the 10 requests the first model, `gemini-3.5-flash`, did not answer within the app's 25,000 ms per-model timeout (server log: "The operation was aborted due to timeout"), and `gemini-3.5-flash-lite` then answered. On 1 Nov the same test gave p50 2.0 s. A direct check later the same day returned HTTP 429 "exceeded your current quota" from `gemini-3.5-flash` (108–203 ms) and HTTP 200 from `gemini-3.5-flash-lite` in 575–668 ms (2 requests each, a one-word prompt). The app's fallback worked (no request failed), but the wait came from the provider side and the free-tier quota.

### B. ML service, called directly

| Model | n | p50 | p95 | Result |
|---|---|---|---|---|
| Categoriser, 1 description | 100 | 4.9 | 6.9 | Met |
| Categoriser, 100 descriptions | 50 | 13.5 | 16.8 | Met |
| Categoriser, 1,000 descriptions | 20 | 90 | 149.3 | Met |
| Categoriser, 5,000 descriptions | 10 | 448.5 | 471.3 | Met |
| XGBoost loan default | 100 | 14.2 | 16.4 | Met |
| Logistic Regression insurance + SHAP | 100 | 7 | 11 | Met |
| ARIMA gold forecast, 60 months | 50 | 19.9 | 27.5 | Met |

### C. Statement upload

| Rows | Repeats | p50 | Max | ms per row | Target | Result |
|---|---|---|---|---|---|---|
| 50 | 5 | 89.3 | 103 | 1.79 | 10000 | Met |
| 500 | 5 | 588.3 | 621.1 | 1.18 | 10000 | Met |
| 2000 | 3 | 2358.5 | 2364.8 | 1.18 | 10000 | Met |
| 5000 | 3 | 5804 | 5849.2 | 1.16 | 10000 | Met |

### D. Load test (15 s per level, no thinking time)

| Mix | Users | Requests | Req/s | Failed | p95 | Result at 25 users |
|---|---|---|---|---|---|---|
| Reads | 1 | 2069 | 137.9 | 0 | 14.5 | |
| Reads | 10 | 6115 | 407.7 | 0 | 50.1 | |
| Reads | 25 | 6360 | 424 | 0 | 129.7 | **Met** (0 failed, p95 ≤ 1000) |
| Reads | 50 | 6597 | 439.8 | 0 | 255.2 | |
| Reads | 100 | 6805 | 453.7 | 0 | 508.2 | |
| ML | 1 | 718 | 47.9 | 0 | 31 | |
| ML | 10 | 1563 | 104.2 | 0 | 156.3 | |
| ML | 25 | 1600 | 106.7 | 0 | 379.6 | **Met** (0 failed, p95 ≤ 1000) |
| ML | 50 | 1660 | 110.7 | 0 | 697 | |

Summary: 25 of 26 single-request targets met (only live Gemini chat missed); both load targets met.

## 5. Lighthouse

`node evaluation/performance/lighthouse_final.mjs` (`lighthouse_final.json`): production build (`NODE_ENV=production`, Express :5070), 3 runs per row, median by performance score. ms values below are rounded to 0.1 ms from the JSON.

**Compression.** In production Caddy compresses every response (`encode zstd gzip`, `deploy/Caddyfile`). Locally, Express sends files uncompressed (main script 232,650 bytes). To measure what a visitor would get, the main run put a small gzip proxy in front of :5070 (`evaluation/performance/gzip_proxy.js`, main script 73,414 bytes). The run without compression is kept for comparison (`final_raw/lighthouse_final_uncompressed.json`).

**Home page method.** The sign-in token is held in memory only, so reloading signs the user out and a normal page-load audit cannot reach Home. Home was audited as a Lighthouse user flow on the demo account: a timespan from pressing Sign in until Home shows its greeting plus 3 s (performance score, TBT, CLS), then a snapshot of Home (Accessibility, Best Practices). A timespan has no LCP or FCP, so the two page types are not directly comparable.

| Page | Device | Performance | Accessibility | Best Practices | LCP | FCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Sign-in (gzip) | Mobile | 95 | 100 | 100 | 2522.6 | 2131.7 | 18.0 | 0.009 |
| Sign-in (gzip) | Desktop | 100 | 100 | 100 | 569.2 | 481.8 | 0 | 0.003 |
| Sign-in → Home (gzip) | Mobile | 52 | 100 | 100 | n/a | n/a | 1228.5 | 0.095 |
| Sign-in → Home (gzip) | Desktop | 46 | 100 | 100 | n/a | n/a | 1321.4 | 0.060 |
| Sign-in (no compression) | Mobile | 77 | 100 | 100 | 4306.8 | 3615.0 | 18 | 0.009 |
| Sign-in (no compression) | Desktop | 99 | 100 | 100 | 857.6 | 711.8 | 0 | 0.003 |
| Sign-in → Home (no compression) | Mobile | 69 | 100 | 100 | n/a | n/a | 593.0 | 0.095 |
| Sign-in → Home (no compression) | Desktop | 50 | 100 | 100 | n/a | n/a | 881.5 | 0.001 |

Performance scores of the three Home runs (score / TBT ms, gzip): mobile 52/1228, 50/1457, 52/1254; desktop 62/482, 46/1482, 46/1321. The Home figures vary a lot between runs.

Against the Core Web Vitals "good" limits (LCP ≤ 2,500 ms, CLS ≤ 0.1) and Lighthouse's TBT ≤ 200 ms:

| Check | Value | Result |
|---|---|---|
| Sign-in mobile LCP ≤ 2500 ms | 2522.6 | **Not met** (by 22.6 ms; UI3.6 run was 2526 ms) |
| Sign-in desktop LCP ≤ 2500 ms | 569.2 | Met |
| Sign-in TBT ≤ 200 ms | 18.0 / 0 | Met |
| Sign-in CLS ≤ 0.1 | 0.009 / 0.003 | Met |
| Sign-in → Home TBT ≤ 200 ms | 1228.5 / 1321.4 | **Not met** |
| Sign-in → Home CLS ≤ 0.1 | 0.095 / 0.060 | Met |
| Accessibility and Best Practices, all 4 pages × 2 devices | 100 in every run | No failed audit |

Home's TBT is measured during the move from sign-in to Home. That move loads the signed-in app shell, Home's data, and the mascot's three.js scene once the browser is idle, all inside the timespan. This is the first Lighthouse measurement of a signed-in page; earlier reports timed signed-in pages once by hand.

## 6. Machine-learning models

Each training script was run again on the same data with the same seed and settings, writing its model to a scratch folder so the deployed models were not replaced. **All four metrics files came out identical to the deployed ones** (every field except the training timestamp), so the figures below describe the models the app serves. Charts were regenerated in `ml-service/notebooks/outputs/` (`category_logreg_evaluation.png`, `category_rf_evaluation.png`, `loan_xgb_evaluation.png`, `insurance_lr_evaluation.png`, `gold_arima_evaluation.png`). Console output: `final_raw/ml_*.txt`.

### 6.1 Transaction categoriser (Module 1)

Data: 4,344 labelled Malaysian rows (644 merchants/payees) + 3,000 public US rows (300 per category). Merchant-grouped 5-fold CV (every score on merchants not seen in training).

| Method, grouped CV (n = 4,344) | Accuracy | Macro-F1 |
|---|---|---|
| Keyword rules | 0.4477 | 0.502 |
| Random Forest, Malaysian data only | 0.5336 | 0.548 |
| Random Forest + US data | 0.584 | 0.5901 |
| Logistic Regression + US data | 0.6515 | 0.6534 |
| Random Forest + rules (hybrid, threshold 0.6) | 0.6826 | 0.6796 |
| **Logistic Regression + rules (deployed, threshold 0.6)** | **0.7208** | **0.7136** |

Test sets (accuracy):

| Test set | n | Rules | LogReg alone | LogReg + rules | RF alone | RF + rules |
|---|---|---|---|---|---|---|
| Unseen merchants, hand-labelled | 43 | 0.3488 | 0.6977 | 0.7209 | 0.6047 | 0.6512 |
| Sample statements | 23 | 0.9565 | 0.9565 | 0.9565 | 0.8696 | 0.9565 |
| Real Bank Islam statement (private) | 43 | 0.8605 | 0.7907 | 0.9767 | 0.7209 | 0.907 |
| All | 109 | 0.6789 | 0.789 | 0.8716 | 0.7064 | 0.8165 |

Deployed hybrid per category, grouped CV (support = n rows):

| Category | n | Precision | Recall | F1 |
|---|---|---|---|---|
| Food & Dining | 600 | 0.718 | 0.817 | 0.764 |
| Groceries | 360 | 0.734 | 0.681 | 0.706 |
| Transport | 444 | 0.605 | 0.718 | 0.657 |
| Shopping | 504 | 0.547 | 0.653 | 0.595 |
| Utilities | 336 | 0.604 | 0.682 | 0.641 |
| Healthcare | 348 | 0.942 | 0.747 | 0.833 |
| Entertainment | 444 | 0.607 | 0.619 | 0.613 |
| Education | 348 | 0.882 | 0.687 | 0.772 |
| Personal Transfer | 600 | 0.963 | 0.947 | 0.955 |
| Others | 360 | 0.766 | 0.492 | 0.599 |

The confusion matrix (row-normalised, out-of-fold) is in `category_logreg_evaluation.png` (RF version: `category_rf_evaluation.png`).

### 6.2 Loan default (Module 3)

Lending Club 2007–2016, 396,022 loans, charged-off rate 19.61%. Stratified split: train 277,215, validation 59,403, test 59,404 (seed 42).

| Model | Test ROC-AUC | Other test metrics |
|---|---|---|
| Logistic Regression baseline | 0.671 | (only ROC-AUC is recorded for the baseline) |
| XGBoost with `scale_pos_weight` 4.1 (compared) | 0.6978 | Brier 0.2188 |
| **XGBoost, deployed** (best iteration 978, validation AUC 0.6980) | **0.6973** | PR-AUC 0.3558, Brier 0.1449 |

Deployed model at the F1-optimal threshold 0.2054 (test n = 59,404): precision 0.3163, recall 0.604, F1 0.4152; confusion matrix TN 32,542 · FP 15,211 · FN 4,614 · TP 7,037.

Risk bands (cut-offs Low < 0.147 ≤ Medium < 0.294 ≤ High), test set:

| Band | Applicants (n) | Actual default rate |
|---|---|---|
| Low | 25,087 | 0.097979 |
| Medium | 23,309 | 0.211206 |
| High | 11,008 | 0.387900 |

### 6.3 Insurance risk (Module 5)

Medical Cost Personal dataset: 1,338 rows, 1,337 after dropping 1 duplicate; target = charges above the median USD 9,386.16 (positive rate 0.500). Train 1,069, test 268.

| Model (test n = 268) | Accuracy | ROC-AUC |
|---|---|---|
| Majority class | 0.5 | 0.5 |
| Smoker-only rule | 0.7575 | 0.7575 |
| Decision tree, depth 3 | 0.9328 | 0.9494 |
| **Logistic Regression, deployed** | **0.8993** | **0.9532** |

Deployed LR on test: precision 0.8905, recall 0.9104, F1 0.9004, Brier 0.0766; TN 119 · FP 15 · FN 12 · TP 122. 5-fold CV on train (n = 1,069): ROC-AUC 0.9457 ± 0.0103, accuracy 0.9046.

| Tier (test) | Share of people | Actual higher-cost rate |
|---|---|---|
| Low (< 0.30) | 0.399 | 0.075 |
| Medium | 0.172 | 0.261 |
| High (≥ 0.70) | 0.429 | 0.991 |

Odds ratios per unit: age 1.1681, BMI 1.0222, smoker 2619.2101, children 1.1342. Mean |SHAP| (log-odds): smoker 2.7585, age 1.8594, children 0.1192, BMI 0.1072.

### 6.4 Gold price forecast (Module 4)

**Data frozen at Jan 2000 – Sep 2026** (321 months; World Bank gold USD/oz × FRED USD/MYR ÷ 31.1035 = RM per gram; last value RM 565.05/g). The BNM monthly auto-refit was off, and the training script does not read BNM months. Model ARIMA(2,1,0) with drift on log price; implied drift 11.02% per year. Rolling-origin backtest over the last 60 months, refit each month.

| Horizon | Forecasts (n) | ARIMA MAE / RMSE / MAPE | Drift MAE / RMSE / MAPE | Naive MAE / RMSE / MAPE | ARIMA 80% interval coverage |
|---|---|---|---|---|---|
| 1 month | 59 | 10.79 / 15.58 / 2.59% | 10.89 / 15.8 / 2.61% | 11.27 / 16.52 / 2.74% | 0.763 |
| 3 months | 57 | 23 / 32.9 / 5.35% | 22.96 / 32.61 / 5.36% | 25.66 / 35.53 / 6.11% | 0.737 |
| 6 months | 54 | 35.69 / 49.8 / 8.08% | 35.51 / 49.85 / 8.05% | 44.75 / 58.3 / 10.41% | 0.611 |
| 12 months | 48 | 53.28 / 70.93 / 11.57% | 53.05 / 70.44 / 11.54% | 81.75 / 98.67 / 18.38% | 0.646 |

MAE and RMSE in RM per gram.

## 7. Advisor grounding (Module 2)

`node evaluation/advisor/run.js` (`advisor_results_final.json`): 16 questions × 3 set-ups, real Gemini, its own Express on :5071.

| Set-up | Answered | Figures | Grounded | Derived | Unsupported | Replies with an unsupported figure | Expected figure present | Regenerated | Median time |
|---|---|---|---|---|---|---|---|---|---|
| Baseline prompt | 16 / 16 | 194 | 80.9% | 13.4% | 5.7% | 5 / 16 | 5 / 10 | 0 | 2153 ms |
| Computed context | 16 / 16 | 122 | 95.1% | 4.9% | 0% | 0 / 16 | 10 / 10 | 0 | 1433 ms |
| Computed + validator | 16 / 16 | 131 | 96.2% | 3.8% | 0% | 0 / 16 | 10 / 10 | 0 | 1719 ms |

Percentages are of the "Figures" column (n given). The run records the model list, not which model answered each reply. Given the 429 seen from `gemini-3.5-flash` on the same day (section 4), the replies most likely came from `gemini-3.5-flash-lite`. The earlier run (Nov 4) had 6 / 16 baseline replies with an unsupported figure.

## 8. Behaviour and PDF import

### 8.1 Recurring payments, forecast, anomalies (Berka PKDD'99, 4,500 accounts)

`node evaluation/behaviour/run.js` (`behaviour_results_final.json`). Results are identical to the earlier `behaviour_results.json` apart from the run time (32.5 s vs 21.1 s).

| Recurring detection | Window | Accounts | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| FinSight detector | 6 months | 4,478 | 5,815 | 27 | 88 | 0.9954 | 0.9851 | 0.9902 |
| "Paid 3+ times" baseline | 6 months | 4,478 | 5,848 | 4,763 | 55 | 0.5511 | 0.9907 | 0.7082 |
| FinSight detector | 12 months | 4,490 | 5,827 | 2 | 117 | 0.9997 | 0.9803 | 0.9899 |
| "Paid 3+ times" baseline | 12 months | 4,490 | 5,910 | 5,024 | 34 | 0.5405 | 0.9943 | 0.7003 |

| Next-month forecast, median MASE | 6-month history (n = 49,947) | 12-month history (n = 45,140) |
|---|---|---|
| Naive | 0.749 | 0.7 |
| 3-month mean | 0.737 | 0.709 |
| SES | 0.657 | 0.614 |
| Recurring + SES | 0.659 | 0.617 |
| **Recurring + SES on usual spending (deployed)** | **0.582** | **0.545** |
| Deployed 80% range coverage | 0.694 | 0.793 |

| Anomaly rule (n = 4,227 injected) | Detection ×2 | ×3 | ×5 | Flag rate on real transactions |
|---|---|---|---|---|
| **Z > 2.5 (deployed)** | 0.2834 | 0.3627 | 0.5597 | 0.0278 / 0.0257 / 0.0222 |
| MAD > 3.5 | 0.3225 | 0.4346 | 0.6361 | 0.1244 |
| MAD > 2.5 | 0.3653 | 0.5354 | 0.9851 | 0.1498 |

### 8.2 PDF e-statements (real, private)

`node evaluation/pdf/run.js "../Real Bank csv"` (`pdf_import_results_final.{json,md}`). Only counts and checks are recorded.

| Bank | Month | Rows found | Rows not matching the balance | Closing balance | Bank totals out / in | Card holds left out | Imported | Read time |
|---|---|---|---|---|---|---|---|---|
| AEON Bank | 2026-09 | 12 | 0 | match | match / match | 0 | 12 | 1987 ms (first file, includes loading pdf.js) |
| AEON Bank | 2026-10 | 13 | 0 | match | match / match | 0 | 13 | 53 ms |
| Bank Islam | 2026-07 | 75 | 0 | n/a | match / match | 0 | 75 | 223 ms |
| Maybank | 2026-06 | 142 | 0 | match | match / match | 9 | 124 | 208 ms |

4 of 11 PDFs read; **7 are password-locked** (3 Bank Islam, 4 CIMB) and no password was given, so they were not re-checked in this run. Totals: 242 rows found, 0 not matching the running balance (242 / 242); closing balance 3 / 3 where printed; bank totals 4 / 4. The earlier run (Nov 4–5) read the locked CIMB and Bank Islam files with their passwords: `pdf_import_results.md`.

## 9. Defects and findings in this run

**No test failed, so no code was changed** (unit 109/109, functional 153/153 and 147/147). Three findings are recorded in `defect_log.md` and left as they are because the app is frozen:

1. **Live Gemini chat p95 27,139.9 ms (target 10,000 ms).** The first model in the list hung until the 25 s per-model timeout, then the next model answered. Provider and free-tier quota, not app code; the fallback worked. A later look could use a shorter timeout for the first model, or put `gemini-3.5-flash-lite` first.
2. **Sign-in → Home TBT 1,228.5 ms mobile / 1,321.4 ms desktop (target 200 ms).** First measurement of a signed-in page; the mascot's three.js scene and the app shell load inside the measured window.
3. **Local servers do not compress files.** Not a production defect (Caddy compresses), but any measurement without a compressing proxy understates the site: sign-in mobile score 77 without compression vs 95 with.

Not measured in this run: the 7 locked PDFs (passwords needed), and Lighthouse on any signed-in page other than Home.
