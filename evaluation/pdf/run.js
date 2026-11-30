/**
 * PDF e-statement reader check (Chapter 4). Reads every PDF under a folder of real statements
 * with server/src/services/pdfStatement.js and prints ONLY counts and pass/fail checks:
 * bank, months covered, rows found, rows that match the running balance, closing balance and
 * bank-total checks, card holds left out, read time. No descriptions, names or amounts.
 * Locked PDFs are listed as locked unless a password is given in PDF_PASSWORDS (env only, never
 * written to a file): a JSON object { "<file name>": "<password>" }.
 *   node evaluation/pdf/run.js "../Real Bank csv"   -> evaluation/results/pdf_import_results_final.{json,md}
 */
const fs = require('fs');
const path = require('path');
const { parsePdfStatement } = require('../../server/src/services/pdfStatement');

const DIR = process.argv[2];
if (!DIR) throw new Error('Pass the folder of real statements');
const passwords = process.env.PDF_PASSWORDS ? JSON.parse(process.env.PDF_PASSWORDS) : {};

const pdfs = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.pdf$/i.test(e.name)) pdfs.push(p);
  }
})(DIR);

(async () => {
  const out = [];
  for (const file of pdfs.sort()) {
    const name = path.basename(file);
    const buf = fs.readFileSync(file);
    const t0 = process.hrtime.bigint();
    try {
      const r = await parsePdfStatement(buf, passwords[name]);
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      const c = r.checks;
      const months = [...new Set(r.rows.map((x) => x.txn_date.slice(0, 7)))].sort();
      const found = c.money_out.count + c.money_in.count;
      out.push({
        bank: r.bank.name,
        months: months.length ? `${months[0]} to ${months[months.length - 1]}` : null,
        rows_found: found,
        rows_checked: c.rows_checked,
        rows_not_matching: c.rows_not_matching,
        closing_matches: c.closing_matches,
        bank_total_out_matches: c.bank_total_out ? c.bank_total_out.matches : null,
        bank_total_in_matches: c.bank_total_in ? c.bank_total_in.matches : null,
        card_holds_left_out: c.card_holds_left_out,
        rows_imported: r.rows.length,
        read_ms: Math.round(ms),
      });
    } catch (e) {
      out.push({ bank: path.basename(path.dirname(file)), status: e.code || 'ERROR' });
    }
  }
  const ok = out.filter((x) => x.rows_found != null);
  const sum = (k) => ok.reduce((s, x) => s + x[k], 0);
  const summary = {
    pdfs: out.length,
    read: ok.length,
    locked: out.filter((x) => /PASSWORD/.test(x.status || '')).length,
    rows_found: sum('rows_found'),
    rows_not_matching: sum('rows_not_matching'),
    closing_checked: ok.filter((x) => x.closing_matches !== null).length,
    closing_matched: ok.filter((x) => x.closing_matches === true).length,
    bank_totals_checked: ok.filter((x) => x.bank_total_out_matches !== null || x.bank_total_in_matches !== null).length,
    bank_totals_matched: ok.filter((x) => (x.bank_total_out_matches ?? true) && (x.bank_total_in_matches ?? true) && (x.bank_total_out_matches !== null || x.bank_total_in_matches !== null)).length,
  };
  const res = path.join(__dirname, '..', 'results');
  fs.writeFileSync(path.join(res, 'pdf_import_results_final.json'), JSON.stringify({ date: new Date().toISOString(), summary, statements: out }, null, 2));
  const yn = (v) => (v === null ? 'n/a' : v ? 'match' : 'NO MATCH');
  const L = [
    '# PDF e-statement reader: final run',
    '',
    `Run ${new Date().toISOString().slice(0, 10)} with \`node evaluation/pdf/run.js\` on Zeeq's own statements (private, not in the project). Only counts and checks are recorded.`,
    '',
    '| Bank | Months | Rows found | Rows not matching the balance | Closing balance | Bank total out | Bank total in | Card holds left out | Rows imported | Read time |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...out.map((x) => (x.rows_found == null ? `| ${x.bank} | locked or unreadable (${x.status}) | | | | | | | | |` : `| ${x.bank} | ${x.months} | ${x.rows_found} | ${x.rows_not_matching} | ${yn(x.closing_matches)} | ${yn(x.bank_total_out_matches)} | ${yn(x.bank_total_in_matches)} | ${x.card_holds_left_out} | ${x.rows_imported} | ${x.read_ms} ms |`)),
    '',
    `Read ${summary.read} of ${summary.pdfs} PDFs (${summary.locked} locked, no password given). Rows found ${summary.rows_found}, rows not matching the running balance ${summary.rows_not_matching}. Closing balance matched ${summary.closing_matched}/${summary.closing_checked}; bank totals matched ${summary.bank_totals_matched}/${summary.bank_totals_checked}.`,
  ];
  fs.writeFileSync(path.join(res, 'pdf_import_results_final.md'), L.join('\n') + '\n');
  console.log(L.join('\n'));
})();
