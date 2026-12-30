<!--
Author: CodeBridges
Date: 2026-12-18
Task: Public README Sanitization
-->

# CodeBridges Web Client

The modern, responsive web application and Point-of-Sale (POS) interface for **CodeBridges**, a multi-tenant Enterprise Resource Planning (ERP) and operations management platform.

---

## Overview

CodeBridges Web Client delivers a unified workspace for business owners, managers, accountants, HR teams, warehouse staff, and cashiers—with full **English and Khmer (`EN` / `KM`)** language support and a fast, touch-friendly interface.

---

## Key Modules & Features

- **Point of Sale (POS) & Cashier**
  - Fast touch POS terminal with barcode scanning, product variants, discounts, and split tenders.
  - Dedicated **Kitchen Display System (KDS)** and **Customer-Facing Display (CFD)**.
  - Shift management, register control, and dual-currency (USD / KHR) cash drawer reconciliation.
- **Unified Payments (Bakong KHQR)**
  - Organization-wide payment gateway configuration with real-time dynamic USD/KHR QR generation and payment verification.
- **Inventory & Supply Chain**
  - Multi-warehouse stock tracking, stocktake audits, transfers, fulfillment, purchase orders, supplier profiles, and expiry alerts.
- **Human Resource Management (HRM)**
  - Employee directory, department hierarchies, shift rosters, attendance tracking, leave approvals, payroll processing, document vault, and self-service portal.
- **Financial & Accounting**
  - Chart of accounts, double-entry journal vouchers, customer invoices, vendor bills, bank reconciliation, budgets, fixed assets, and financial reports.
- **CRM & Loyalty**
  - Customer profiles, loyalty tracking, gift cards, store credit, and transaction history.
- **Meetings & Boardrooms**
  - Room scheduling, equipment reservations, agendas, meeting minutes, and approval workflows.
- **Organization & Subscription Management**
  - Multi-branch administration, role-based access control, custom domain management, modular feature toggles, and subscription billing oversight.

---

## Design & User Experience

- **Fluid, Responsive Interface**: Clean, touch-ready layouts designed for both desktop workstations and POS tablets.
- **Bilingual Experience**: Seamless switching between English and Khmer across navigation, forms, and reports.
- **Role-Aware Navigation**: Adaptive workspaces and launchpad views showing only the modules and actions available to each user.
- **Real-Time Live Data**: Powered directly by the CodeBridges backend platform with strict multi-tenant isolation.
- **Hardened Browser Security**: In-memory access tokens (never stored in `localStorage`), `HttpOnly` `SameSite=Lax` (`__Host-` on HTTPS) refresh cookies with rotation and reuse revocation, CSRF protection (`X-XSRF-TOKEN`), CSP/XSS headers, and explicit CORS allowlists. See [docs/AUTH_COOKIE_SECURITY.md](docs/AUTH_COOKIE_SECURITY.md).

---

## Documentation & Support

For user guides, module documentation, and release notes, please refer to the official CodeBridges documentation.

Internal setup, branching workflows, and developer details are maintained separately and are not published in this repository.

---

## License

Copyright © CodeBridges. All rights reserved unless otherwise specified in the repository license.
