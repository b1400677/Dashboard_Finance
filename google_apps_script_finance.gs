/**
 * ============================================================
 *  ĐDH · FINANCE / FP&A DASHBOARD – Apps Script Web API
 * ============================================================
 *
 *  Đọc dữ liệu finance từ Google Sheet, trả JSON cho dashboard.
 *
 *  SHEETS MONG ĐỢI (đúng 6 sheet, đúng tên):
 *   1. dim_accounts            (Chart of Accounts)
 *   2. dim_business_units       (BU master)
 *   3. fact_monthly_pl          (P&L fact)
 *   4. fact_cash_flow           (Cash Flow Statement)
 *   5. fact_balance_sheet       (Balance Sheet snapshots)
 *   6. summary_by_bu            (Pre-aggregated)
 *
 *  HƯỚNG DẪN DEPLOY — xem README_FINANCE.md
 *  ============================================================
 */

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const payload = {
      dim_accounts:          readSheet(ss, 'dim_accounts'),
      dim_business_units:    readSheet(ss, 'dim_business_units'),
      fact_monthly_pl:       readSheet(ss, 'fact_monthly_pl'),
      fact_cash_flow:        readSheet(ss, 'fact_cash_flow'),
      fact_balance_sheet:    readSheet(ss, 'fact_balance_sheet'),
      summary_by_bu:         readSheet(ss, 'summary_by_bu'),
      meta: {
        source: 'google_sheets_live',
        spreadsheet_name: ss.getName(),
        company: 'Đông Dương Holdings',
        last_updated: new Date().toISOString(),
        total_records: 0
      }
    };

    payload.meta.total_records = payload.fact_monthly_pl.length;

    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        error: true,
        message: err.message,
        stack: err.stack
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}


function readSheet(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error('Không tìm thấy sheet: "' + sheetName + '". Kiểm tra lại tên sheet.');
  }

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values[0].map(h => String(h).trim());
  const rows = values.slice(1);

  return rows.map(row => {
    const obj = {};
    headers.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) {
        v = Utilities.formatDate(v, 'UTC', 'yyyy-MM-dd');
      }
      if (v === null || v === undefined) v = '';
      obj[key] = v;
    });
    return obj;
  });
}


/**
 * Test function — chạy trong Apps Script editor để verify
 */
function testReadData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ['dim_accounts', 'dim_business_units', 'fact_monthly_pl',
                  'fact_cash_flow', 'fact_balance_sheet', 'summary_by_bu'];
  sheets.forEach(name => {
    try {
      const data = readSheet(ss, name);
      Logger.log('✓ ' + name + ': ' + data.length + ' rows');
      if (data.length > 0) Logger.log('  Columns: ' + Object.keys(data[0]).join(', '));
    } catch (err) {
      Logger.log('✗ ' + name + ': ' + err.message);
    }
  });
}


/**
 * Compute key financial metrics for quick review
 */
function computeFinancialSummary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const accounts = readSheet(ss, 'dim_accounts');
  const pl = readSheet(ss, 'fact_monthly_pl');
  const bs = readSheet(ss, 'fact_balance_sheet');

  const accMap = {};
  accounts.forEach(a => { accMap[a.account_id] = a; });

  const revAccs = new Set(['ACC001', 'ACC002', 'ACC003']);
  const cogsAccs = new Set(['ACC010', 'ACC011', 'ACC012', 'ACC013']);

  let rev = 0, cogs = 0, opex = 0, dep = 0, intExp = 0, tax = 0;
  pl.forEach(r => {
    const amt = Number(r.amount_vnd || 0);
    if (revAccs.has(r.account_id)) rev += amt;
    else if (cogsAccs.has(r.account_id)) cogs += amt;
    else if (accMap[r.account_id]?.account_type === 'OpEx') {
      opex += amt;
      if (r.account_id === 'ACC033') dep += amt;
    }
    else if (r.account_id === 'ACC040') intExp += amt;
    else if (r.account_id === 'ACC042') tax += amt;
  });

  const gp = rev - cogs;
  const op = gp - opex;
  const ebitda = op + dep;

  Logger.log('=== FINANCE SUMMARY ===');
  Logger.log('Revenue:           ' + (rev/1e9).toFixed(2) + ' tỷ VND');
  Logger.log('Gross Profit:      ' + (gp/1e9).toFixed(2) + ' tỷ VND  (GM ' + (gp/rev*100).toFixed(1) + '%)');
  Logger.log('EBITDA:            ' + (ebitda/1e9).toFixed(2) + ' tỷ VND  (' + (ebitda/rev*100).toFixed(1) + '%)');
  Logger.log('Operating Profit:  ' + (op/1e9).toFixed(2) + ' tỷ VND  (' + (op/rev*100).toFixed(1) + '%)');

  // Balance sheet check
  const latestMonth = bs.reduce((m, r) => r.month > m ? r.month : m, '');
  let assets = 0, liabEq = 0;
  bs.filter(r => r.month === latestMonth).forEach(r => {
    const amt = Number(r.amount_vnd || 0);
    if (r.category === 'Tài sản ngắn hạn' || r.category === 'Tài sản dài hạn') assets += amt;
    else liabEq += amt;
  });
  Logger.log('Balance Sheet @ ' + latestMonth + ':');
  Logger.log('  Total Assets:    ' + (assets/1e9).toFixed(2) + ' tỷ');
  Logger.log('  Liab + Equity:   ' + (liabEq/1e9).toFixed(2) + ' tỷ');
  Logger.log('  Gap:             ' + ((Math.abs(assets-liabEq)/assets)*100).toFixed(2) + '%  ' + (Math.abs(assets-liabEq)/assets < 0.001 ? '✓ BALANCED' : '✗ UNBALANCED'));
}
