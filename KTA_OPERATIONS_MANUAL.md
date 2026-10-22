# Kushwaha Tent Agency ERP — Operations Manual

**Business:** Kushwaha Tent Agency  
**Location:** Hajipur, Vaishali District, Bihar  
**Product Lines:** Waterproof Shamianas, Marquee Tents, Industrial Air Coolers, Banquet Chairs, Halogen & LED Focus Lights, Decorative Fabrics  
**Primary Godowns:** GDN-HAJIPUR (Central Warehouse), GDN-VAISHALI, GDN-PATNA-NORTH, GDN-MUZAFFARPUR  

---

## 1. Quick Access & Credentials

- **Live Production URL:** [https://frontend-liard-delta-44.vercel.app](https://frontend-liard-delta-44.vercel.app)
- **Production Backend API:** [https://kta-erp-backend-d7xj.onrender.com](https://kta-erp-backend-d7xj.onrender.com)
- **Default Administrator Login:**
  - **Username:** `admin`
  - **Password:** `AdminPassword123!`

---

## 2. Navigating the Real Vyapar Business Data

The ERP is populated with real business records extracted from `Kushwaha_Tent_Agency_Vyapar_Data.xlsx`:

### A. Dashboard (`/dashboard`)
- **Total Invoiced Turnover:** `₹1,53,03,831.01` (1.53 Crore) across 178 sales transactions.
- **Total Receipts/Collections:** `₹1,06,01,865.00` received from parties.
- **Receivables Outstanding:** `₹47,01,966.01` remaining balance due.
- **Category Breakdown:** Tents, Cooling, Furniture, and Lighting.
- **Warehouse Overview:** Current stock distribution across Hajipur and regional godowns.

### B. Sales Invoices (`/sales`)
- Complete listing of all **178 real sales invoices**.
- Searchable by customer name (e.g., *Rajiv tent house*, *Raja tent house*), invoice number, or date.
- Status filters: `PAID`, `PARTIALLY_PAID`, and `UNPAID`.
- Click any invoice to inspect individual line items with unit prices and quantities.

### C. Parties & Customer Ledgers (`/customers`)
- **37 active business customers** in Bihar.
- Contact numbers, GSTIN details, and current ledger balances.
- Real-time receivables tracking per party.

### D. Inventory & Godowns (`/inventory`, `/godowns`)
- **107 catalog products** with sales prices and purchase costs.
- Negative stock quantities from Vyapar are accurately preserved as physical overdrafts rather than zeroed out.
- Central godown defaults to `GDN-HAJIPUR`.

---

## 3. Importing Future Vyapar Excel Workbooks (`/import-excel`)

When you export updated data from Vyapar in the future:
1. Navigate to `/import-excel` in your browser.
2. Drag and drop the exported `.xlsx` workbook into the drop zone.
3. The system parses all 7 sheets:
   - `Executive Summary`
   - `Sales Invoices`
   - `Invoice Line Items`
   - `Payments & Receipts`
   - `Parties Ledger`
   - `Item Master & Stock`
   - `All Transactions Register`
4. Review the **Reconciliation Summary** before committing:
   - Verify total turnover, invoice counts, and warning flags.
5. Select the import mode:
   - **Append / Update Existing:** Adds new records without deleting previous data.
   - **Replace Demo Data:** Replaces legacy sample records with the fresh workbook data.
6. Click **Execute Import** to commit the transaction atomically.

---

## 4. Running the System Locally

If you wish to run the system offline on your local Windows PC:
- Double-click `RUN_PROJECT_NOW.bat` in the project folder.
- Both Spring Boot (`localhost:8080`) and Vite Frontend (`localhost:5173`) will launch automatically in separate terminal windows.
- To run diagnostics, double-click `diagnose_all.bat`.

---

## 5. Synchronizing Updates to the Cloud

To push local changes and documentation updates to the live Vercel and Render servers:
- Double-click `PUSH_TO_GITHUB.bat`.
- The script pushes commits to GitHub `origin/main`, which triggers automatic cloud redeployment.
