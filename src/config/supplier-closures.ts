/**
 * Days our supplier (Plamod) is closed, on top of its usual Saturday/Sunday closure.
 * The shop collects from Plamod every business day; closure days are skipped when counting the
 * business days to the ship / pickup date (see src/lib/ready-date.ts).
 *
 * Dates are Vancouver calendar days, "YYYY-MM-DD", both ends included.
 * Delete past entries on the next change.
 */
export interface SupplierClosure {
  from: string;
  to: string;
  label: string;
}

export const SUPPLIER_CLOSURES: SupplierClosure[] = [
  { from: "2026-12-23", to: "2026-12-27", label: "Plamod Christmas closure" },
  { from: "2027-01-01", to: "2027-01-03", label: "Plamod New Year closure" },
];
