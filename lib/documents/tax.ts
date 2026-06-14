import type { LineItem, TaxSummary } from "@/lib/documents/types";

export function calculateTax(lineItems: LineItem[]): TaxSummary {
  const byRate = new Map<number, { taxable: number; tax: number }>();
  let subtotal = 0;

  for (const item of lineItems) {
    const lineSubtotal = Math.round(item.quantity * item.unit_price);
    const tax = Math.round(lineSubtotal * (item.tax_rate / 100));
    subtotal += lineSubtotal;

    const existing = byRate.get(item.tax_rate) ?? { taxable: 0, tax: 0 };
    existing.taxable += lineSubtotal;
    existing.tax += tax;
    byRate.set(item.tax_rate, existing);
  }

  const taxBreakdown = [...byRate.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rate, values]) => ({
      rate,
      taxable: values.taxable,
      tax: values.tax,
    }));

  const taxTotal = taxBreakdown.reduce((sum, row) => sum + row.tax, 0);

  return {
    subtotal,
    taxTotal,
    total: subtotal + taxTotal,
    taxBreakdown,
  };
}
