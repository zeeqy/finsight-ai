# PDF e-statement reader: final run

Run 2026-11-30 with `node evaluation/pdf/run.js` on Zeeq's own statements (private, not in the project). Only counts and checks are recorded.

| Bank | Months | Rows found | Rows not matching the balance | Closing balance | Bank total out | Bank total in | Card holds left out | Rows imported | Read time |
|---|---|---|---|---|---|---|---|---|---|
| AEON Bank | 2026-09 to 2026-09 | 12 | 0 | match | match | match | 0 | 12 | 1987 ms |
| AEON Bank | 2026-10 to 2026-10 | 13 | 0 | match | match | match | 0 | 13 | 53 ms |
| statement bank islam | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| Bank Islam | 2026-07 to 2026-07 | 75 | 0 | n/a | match | match | 0 | 75 | 223 ms |
| statement bank islam | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| statement bank islam | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| statement cimb | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| statement cimb | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| statement cimb | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| statement cimb | locked or unreadable (PDF_PASSWORD_REQUIRED) | | | | | | | | |
| Maybank | 2026-06 to 2026-06 | 142 | 0 | match | match | match | 9 | 124 | 208 ms |

Read 4 of 11 PDFs (7 locked, no password given). Rows found 242, rows not matching the running balance 0. Closing balance matched 3/3; bank totals matched 4/4.
