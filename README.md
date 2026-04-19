# 💰 ĐDH · Finance / FP&A Dashboard

Bộ công cụ phân tích tài chính doanh nghiệp (CFO dashboard) cho công ty giả lập **Đông Dương Holdings (ĐDH)** — thay thế Power BI.

> ⚠️ **Dữ liệu**: P&L · Cash Flow · Balance Sheet của dataset này là **dữ liệu giả lập do Claude tự tạo** (seed 2024). Công ty "Đông Dương Holdings" là **fictional**. Cấu trúc chart of accounts và dashboard dùng được cho công ty thật.

---

## 📦 Files

| File | Vai trò |
|------|---------|
| `dashboard_finance.html` | Dashboard với 4 KPI + 6 biểu đồ + P&L statement + BU cards |
| `google_apps_script_finance.gs` | API đọc dữ liệu từ Google Sheets |
| `finance_data.xlsx` | Dữ liệu (6 sheets star schema) |
| `README_FINANCE.md` | File này |

---

## 🏢 Về công ty giả lập — Đông Dương Holdings (ĐDH)

| Thông tin | Giá trị |
|-----------|---------|
| Ngành | Diversified Holdings (tập đoàn đa ngành) |
| Founded | 2015-03-10 |
| HQ | TP. Hồ Chí Minh |
| **Doanh thu 15 tháng** | **3,379.2 tỷ VND** |
| **EBITDA margin** | **21.5%** |
| **Lợi nhuận ròng** | **493.0 tỷ VND** (14.6% margin) |
| Tiền mặt cuối kỳ | 684.5 tỷ VND |
| Tổng tài sản (03/2025) | 1,915 tỷ VND |
| Business Units | 4 + Corporate |

### 4 Business Units

| BU | Tên (VN) | Doanh thu/tháng base | GP margin | Growth |
|----|----------|---------------------|-----------|--------|
| BU01 | Bán lẻ (Retail) | ~90 tỷ | 32% | +1.2%/tháng |
| BU02 | Ẩm thực (F&B) | ~45 tỷ | 62% | +0.8%/tháng |
| BU03 | Bất động sản | ~35 tỷ | 72% | +0.5%/tháng |
| BU04 | Dịch vụ số (Digital) | ~28 tỷ | 75% | +2.5%/tháng |
| CORP | Văn phòng tập đoàn | 0 | — | — |

---

## 🗄️ Database Schema (Star Schema · 6 sheets)

```
   ┌──────────────────┐     ┌──────────────────────┐
   │  dim_accounts    │     │ dim_business_units   │
   │  (27 accounts)   │     │ (5 BUs)              │
   │  - account_type  │     │ - bu_id              │
   │  - category      │     │ - bu_name            │
   │  - subcategory   │     │ - manager            │
   └────────┬─────────┘     └──────────┬───────────┘
            │                          │
            │ 1:N                      │ 1:N
            └──────────┬───────────────┘
                       ▼
            ┌─────────────────────────┐
            │  fact_monthly_pl        │ ← Main P&L fact (645 rows)
            │  - month × bu × account │
            │  - amount_vnd           │
            │  - budget_vnd           │ ← Budget vs Actual
            └─────────────────────────┘

            ┌─────────────────────────┐      ┌─────────────────────────┐
            │  fact_cash_flow         │      │  fact_balance_sheet      │
            │  (99 rows)              │      │  (195 rows · 15 months)  │
            │  - Operating/           │      │  - Current/Non-current   │
            │    Investing/Financing  │      │    Assets                │
            │  - subcategory          │      │  - Current/LT Liab       │
            │  - amount_vnd           │      │  - Equity                │
            └─────────────────────────┘      └─────────────────────────┘

                        ┌──────────────────────┐
                        │   summary_by_bu      │
                        │  Pre-aggregated      │
                        │  - Revenue, GP, OP   │
                        │  - Margins, Variance │
                        └──────────────────────┘
```

### Chi tiết 6 sheets

#### 1. `dim_accounts` (27 rows)
Chart of Accounts theo chuẩn doanh nghiệp VN.

| Column | Mô tả |
|--------|-------|
| account_id | PK: ACC001-ACC042 |
| account_name | Tên tiếng Việt (VD: "Doanh thu bán hàng") |
| account_type | Revenue / COGS / OpEx / Finance / Tax |
| category | Nhóm phụ: Chi phí nhân sự, Mặt bằng, Marketing... |
| subcategory | Ghi chú chi tiết |
| is_pl | Có thuộc P&L không |
| is_cash | Có phát sinh tiền mặt không (cho CF) |

Account types:
- **Revenue**: 5 accounts (Doanh thu bán hàng, dịch vụ, cho thuê, tài chính, khác)
- **COGS**: 4 accounts (Giá vốn, Nguyên vật liệu, Vận hành BĐS, Dịch vụ trực tiếp)
- **OpEx**: 15 accounts (Lương, Thuê, Điện nước, Marketing, IT, Logistics...)
- **Finance**: 2 accounts (Lãi vay, Thu nhập lãi)
- **Tax**: 1 account (CIT)

#### 2. `dim_business_units` (5 rows)
`bu_id | bu_name | bu_name_vi | manager`

#### 3. `fact_monthly_pl` (645 rows) — **Main fact**
Granularity: tháng × BU × account.

| Column | Mô tả |
|--------|-------|
| month | 2024-01 đến 2025-03 |
| bu_id | FK dim_business_units |
| account_id | FK dim_accounts |
| amount_vnd | Số thực tế (VND) |
| budget_vnd | Budget dự kiến (VND) |

→ Cho phép tính **Budget vs Actual variance** cho mọi tổ hợp.

#### 4. `fact_cash_flow` (99 rows)
Cash Flow Statement theo tháng.

| Column | Mô tả |
|--------|-------|
| month | 2024-01 đến 2025-03 |
| category | Hoạt động kinh doanh / đầu tư / tài chính |
| subcategory | VD: Lợi nhuận ròng, Khấu hao, Vay mới, Trả nợ, Cổ tức |
| amount_vnd | Dương = dòng vào, Âm = dòng ra |

#### 5. `fact_balance_sheet` (195 rows = 15 tháng × 13 khoản mục)
Monthly snapshots.

Cấu trúc BCĐKT VN:
- **Tài sản ngắn hạn**: Tiền, Phải thu, Tồn kho, TS ngắn hạn khác
- **Tài sản dài hạn**: TSCĐ (net), TS vô hình, Đầu tư dài hạn
- **Nợ ngắn hạn**: Phải trả, Vay NH, Nợ NH khác
- **Nợ dài hạn**: Vay DH, Nợ DH khác
- **Vốn chủ sở hữu**

→ **Balance check**: Assets = Liabilities + Equity (0.00% gap)

#### 6. `summary_by_bu` (5 rows)
Pre-aggregated cho quick display.
`bu_id | bu_name | revenue | budget_revenue | variance_pct | cogs | gross_profit | gp_margin_pct | opex | operating_profit | op_margin_pct`

---

## 🚀 Cách dùng

### Option 1: Standalone (không setup)
Mở `dashboard_finance.html` bằng browser → chạy ngay với toàn bộ dữ liệu 15 tháng.

### Option 2: Kết nối Google Sheets
1. Upload `finance_data.xlsx` → Google Sheets → **Save as Google Sheets**
2. Extensions → Apps Script → paste `google_apps_script_finance.gs`
3. Deploy → Web app → Execute as Me / Access **Anyone**
4. Copy URL → dán vào dashboard → Refresh

---

## 📊 KPI & Biểu đồ

### 4 KPI Cards (trên cùng)

| KPI | Công thức | Ý nghĩa |
|-----|-----------|---------|
| **Doanh thu** | SUM(amount) của revenue accounts | Kèm % variance vs budget |
| **Lợi nhuận ròng** | Revenue – COGS – OpEx + Interest Income – Interest Exp + Other Inc – Tax | Kèm NP margin % và PBT |
| **EBITDA margin** | (OP + Depreciation) / Revenue × 100 | Kèm giá trị EBITDA và OP tuyệt đối |
| **Tiền mặt cuối kỳ** | Cash balance từ Balance Sheet gần nhất | Kèm cash ratio (cash/total assets) |

### 6 Biểu đồ

#### 1. Xu hướng P&L theo tháng (line chart, 4 lines)
- **Doanh thu** (fill): accent color
- **Lợi nhuận gộp**: gold
- **EBITDA**: teal (dashed)
- **Lợi nhuận ròng**: sage

Thấy rõ trend: seasonality Tết, growth trend, margin compression/expansion

#### 2. Doanh thu theo BU (doughnut)
4 operating BUs với % contribution (Retail dẫn đầu ~50%, F&B ~20%, BĐS ~15%, Digital ~15%)

#### 3. Phân tích chi phí hoạt động (horizontal bar)
OpEx breakdown theo category:
- Chi phí nhân sự (largest)
- Mặt bằng
- Marketing
- IT & Công nghệ
- Logistics
- Quản lý (travel, professional fees)
- Khấu hao
- Khác

→ Identify cost pool lớn nhất → focus optimization

#### 4. Budget vs Actual theo BU (grouped bar)
Mỗi BU 2 cột: Actual vs Budget → visual variance
Hover: xem % variance chi tiết

#### 5. Dòng tiền theo tháng (stacked bar)
3 categories:
- **Hoạt động kinh doanh** (sage - positive)
- **Hoạt động đầu tư** (red - usually negative, CapEx)
- **Hoạt động tài chính** (gold - vay/trả nợ/cổ tức)

→ Theo dõi cash flow health monthly

#### 6. Cơ cấu bảng cân đối (stacked horizontal bar)
2 thanh:
- **Tài sản** = TS ngắn hạn + TS dài hạn
- **Nguồn vốn** = Nợ NH + Nợ DH + VCSH

→ Phát hiện mất cân đối về cấu trúc vốn (debt/equity ratio)

### 📋 Báo cáo KQKD (P&L Statement table)

Format chuẩn ngành kế toán VN:
```
Doanh thu thuần                        [số]    [budget]   [variance %]   100%
  (–) Giá vốn hàng bán                 ([số])  ([budget])  [variance]    %
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Lợi nhuận gộp                          [số]                              GP%
  (–) Chi phí hoạt động                ([số])  ([budget])  [variance]    %
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EBITDA                                 [số]                              EBITDA%
  (–) Khấu hao
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Lợi nhuận HĐKD (EBIT)                  [số]                              OP%
  (+) Thu nhập tài chính
  (–) Chi phí lãi vay
  (+) Thu nhập khác
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Lợi nhuận trước thuế (PBT)             [số]                              PBT%
  (–) Thuế TNDN                        ([số])
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LỢI NHUẬN RÒNG                         [số]                              NP%
```

### 🎴 BU Summary Cards (4 cards)

Mỗi card hiển thị:
- Tên BU + Manager
- Doanh thu
- GP Margin %
- Operating Profit
- Variance vs Budget (color coded)

### Bộ lọc

- **Business Unit**: Toàn công ty / BU cụ thể / Corporate only
- **Khoảng thời gian**: Toàn bộ 15 tháng / YTD 2025 / Năm 2024 / Q4 2024 / Tháng gần nhất

Filter áp dụng cho: KPIs, P&L Trend chart, BU Revenue chart, OpEx, Budget chart, P&L Statement, BU Cards.

---

## 🎯 Use cases thực tế cho CFO/Finance

### 1. Monthly Board Meeting
- Lọc period = "Tháng gần nhất"
- Xem tổng quan: Revenue, NI, EBITDA, Cash
- Check variance vs budget (xanh/đỏ badges)
- Dùng P&L statement như slide chính

### 2. Quarterly Review
- Lọc period = "Q4 2024" hoặc "YTD 2025"
- So sánh BU nào đạt/vượt budget, BU nào miss
- Identify category chi phí lớn nhất cần control

### 3. Cash Management
- Xem CF chart: operating có dương ổn định không?
- Nếu investing âm lớn → đang đầu tư CapEx nặng
- Nếu financing dương → đang vay thêm; âm → trả nợ/cổ tức

### 4. Budget Review (cuối quý)
- Chart "Budget vs Actual theo BU"
- BU nào revenue dưới budget → investigate root cause
- BU nào OpEx vượt budget → control cost

### 5. Capital Structure Analysis
- Xem BS composition chart
- Debt-to-Equity ratio = Nợ / VCSH
- Quá nhiều debt (>60% total liab)? Refinance?
- Quá nhiều cash (>15% total assets)? Invest hoặc trả cổ tức?

### 6. Profitability Deep Dive
- Filter từng BU → xem P&L statement
- GP margin thấp → vấn đề COGS
- OP margin thấp nhưng GP ok → vấn đề OpEx bloat
- EBITDA ok nhưng NI thấp → chi phí lãi cao → refinance?

---

## 📈 Key Financial Ratios (có thể compute từ data)

| Ratio | Công thức | Benchmark |
|-------|-----------|-----------|
| Gross Margin | GP / Revenue | Holdings: 40-55% |
| EBITDA Margin | EBITDA / Revenue | 15-25% |
| Net Margin | Net Income / Revenue | 8-15% |
| Current Ratio | Current Assets / Current Liab | >1.5 khỏe |
| Quick Ratio | (Cash + AR) / Current Liab | >1.0 |
| Debt-to-Equity | Total Debt / Equity | <1.0 bảo thủ |
| ROE | NI / Equity | 15-20% tốt |
| ROA | NI / Total Assets | 8-12% tốt |

Dashboard hiện tại hiển thị: **GP margin, EBITDA margin, OP margin, NP margin** — 4 ratios quan trọng nhất.

---

## ⚠️ Lưu ý khi áp dụng cho dữ liệu thật

1. **Chart of accounts**: Phải chuẩn hóa (theo Thông tư 200 hoặc chuẩn công ty) trước khi map vào `dim_accounts`
2. **Intercompany eliminations**: Nếu có giao dịch giữa các BU, cần eliminate trước khi report — dashboard hiện không xử lý
3. **Consolidation**: Nếu có công ty con, cần consolidate consolidated financials vs parent-only
4. **FX translation**: Hiện chỉ VND. Nếu có USD hoặc revenue ngoại tệ, cần convert ở nguồn
5. **Accruals vs Cash**: P&L là accrual basis (ghi nhận khi phát sinh), Cash Flow là cash basis — dashboard này thể hiện đúng
6. **Audit**: Dashboard phân tích, KHÔNG thay thế audit. Số liệu cần kiểm toán trước khi công bố
7. **Bảo mật**: Dữ liệu tài chính là **nhạy cảm nhất** — KHÔNG public Apps Script URL

---

## 📊 So sánh với ERP / FP&A tools

| Tool | Function | Cost | vs Dashboard này |
|------|----------|------|------------------|
| SAP FP&A | Full ERP | $$$$$ | ❌ Overkill cho SME |
| Oracle NetSuite | Cloud ERP | $$$$ | ❌ |
| Anaplan | Planning & FP&A | $$$$ | ❌ |
| Workday Adaptive | Budgeting | $$$ | Some overlap |
| Jedox | FP&A | $$ | Some overlap |
| **Excel + PowerBI** | Manual | $ | Equivalent but Windows-only |
| **Dashboard này** | Reporting | Free | **Good for SME** |

Dashboard phù hợp cho: công ty SME 50-500 tỷ doanh thu, đội finance 3-10 người, muốn có CFO dashboard professional mà không tốn license SAP/Oracle.

---

**Tóm lại**: Dashboard Finance/FP&A hoàn chỉnh với 4 KPI + 6 biểu đồ + P&L statement format chuẩn + 4 BU cards. Bao gồm P&L trend, BU revenue mix, OpEx breakdown, Budget vs Actual variance, Cash Flow monthly, Balance Sheet composition. Balance Sheet luôn balance (Assets = Liab + Equity · 0% gap). Dữ liệu hoàn toàn giả lập, cấu trúc áp dụng được cho công ty thật.
