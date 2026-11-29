import { debtAPI } from '../services/api';
import { Debt, User } from '../types';
import { computePersonSummary, debtKind, DEBT_KIND_LABELS, DEBT_STATUS_LABELS, debtRepaid, debtRemaining } from './debts';
import { formatCurrency, formatDate } from './format';

const PAGE_LIMIT = 100;

/** Fetch every debt record the user is authorized to see, paging through the API. */
export const fetchAllDebts = async (): Promise<Debt[]> => {
  const all: Debt[] = [];
  let page = 1;
  let pages = 1;

  do {
    const response = await debtAPI.getDebts({ page, limit: PAGE_LIMIT });
    const batch: Debt[] = response.data.debts || response.data || [];
    all.push(...batch);
    pages = response.data.pagination?.pages ?? 1;
    page += 1;
  } while (page <= pages);

  return all;
};

export interface DebtExportRecord {
  id: string;
  title: string;
  amount: number;
  kind: string;
  type: Debt['type'];
  personName: string;
  date: string;
  dueDate: string | null;
  status: Debt['status'];
  statusLabel: string;
  returnedAmount: number;
  remainingAmount: number;
  payments: Array<{ amount: number; date: string; note: string | null }>;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DebtExportPayload {
  app: 'expense-tracker';
  exportedAt: string;
  currency: string;
  recordCount: number;
  totals: {
    borrowed: number;
    lent: number;
    repaid: number;
    outstanding: number;
  };
  personSummary: ReturnType<typeof computePersonSummary>;
  debts: DebtExportRecord[];
}

const toExportRecord = (debt: Debt): DebtExportRecord => ({
  id: debt._id,
  title: debt.title,
  amount: debt.amount,
  kind: DEBT_KIND_LABELS[debtKind(debt)],
  type: debt.type,
  personName: debt.personName,
  date: debt.date,
  dueDate: debt.dueDate ?? null,
  status: debt.status,
  statusLabel: DEBT_STATUS_LABELS[debt.status],
  returnedAmount: debtRepaid(debt),
  remainingAmount: debtRemaining(debt),
  payments: (debt.payments ?? []).map((payment) => ({
    amount: payment.amount,
    date: payment.date,
    note: payment.note ?? null,
  })),
  notes: debt.notes ?? null,
  createdAt: debt.createdAt,
  updatedAt: debt.updatedAt,
});

export const buildDebtExport = (debts: Debt[], user: User | null): DebtExportPayload => {
  const records = debts.map(toExportRecord);

  return {
    app: 'expense-tracker',
    exportedAt: new Date().toISOString(),
    currency: user?.currency || 'USD',
    recordCount: records.length,
    totals: {
      borrowed: records
        .filter((r) => r.type === 'borrow' && r.status !== 'returned')
        .reduce((sum, r) => sum + r.amount, 0),
      lent: records
        .filter((r) => r.type === 'lend' && r.status !== 'returned')
        .reduce((sum, r) => sum + r.amount, 0),
      repaid: records.reduce((sum, r) => sum + r.returnedAmount, 0),
      outstanding: records.reduce((sum, r) => sum + r.remainingAmount, 0),
    },
    personSummary: computePersonSummary(debts),
    debts: records,
  };
};

const exportDateStamp = (): string => new Date().toISOString().slice(0, 10);

export const debtJsonFilename = (): string =>
  `expense-tracker-debts-${exportDateStamp()}.json`;

export const debtPdfFilename = (): string =>
  `expense-tracker-debts-${exportDateStamp()}.pdf`;

const triggerDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const downloadDebtJson = (debts: Debt[], user: User | null): void => {
  const payload = buildDebtExport(debts, user);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, debtJsonFilename());
};

interface DebtPdfMeta {
  userName?: string;
  currency: string;
}

/**
 * Generate an A4 PDF report entirely in the browser.
 * jspdf and jspdf-autotable are loaded lazily so they stay out of the
 * initial bundle and no debt data ever leaves the device.
 */
export const downloadDebtPdf = async (debts: Debt[], meta: DebtPdfMeta): Promise<void> => {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const currency = meta.currency;
  const money = (value: number) => formatCurrency(value, currency);
  const exportedAt = new Date();
  const personSummary = computePersonSummary(debts);
  const outstandingTotal = debts.reduce((sum, d) => sum + debtRemaining(d), 0);
  const repaidTotal = debts.reduce((sum, d) => sum + debtRepaid(d), 0);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;

  // Header band
  doc.setFillColor(49, 28, 46); // dark plum
  doc.rect(0, 0, pageWidth, 120, 'F');
  doc.setTextColor(214, 104, 97); // coral
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Debt Report', margin, 52);
  doc.setTextColor(235, 230, 235);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Exported ${formatDate(exportedAt)}${meta.userName ? ` · ${meta.userName}` : ''}`, margin, 72);
  doc.text(`Currency: ${currency} · ${debts.length} record${debts.length === 1 ? '' : 's'}`, margin, 88);

  let y = 150;

  // Summary section
  doc.setTextColor(30, 25, 35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Summary by person', margin, y);
  y += 8;

  const summaryRows = Object.entries(personSummary).map(([person, data]) => [
    person,
    money(data.borrowed),
    money(data.borrowedReturned),
    money(data.lent),
    money(data.lentReceived),
    `${data.net >= 0 ? '+' : '-'}${money(Math.abs(data.net))}`,
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Person', 'Borrowed', 'Returned', 'Lent', 'Received', 'Net']],
    body: summaryRows.length
      ? summaryRows
      : [['No debts recorded', '', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [106, 53, 75], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 24;

  // Totals
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `Totals — outstanding ${money(outstandingTotal)} · repaid ${money(repaidTotal)}`,
    margin,
    y
  );
  y += 18;

  // Detail table
  doc.setFontSize(12);
  doc.text('Records', margin, y);
  y += 8;

  const detailRows = debts.map((debt) => [
    debt.title,
    debt.personName,
    DEBT_KIND_LABELS[debtKind(debt)],
    money(debt.amount),
    money(debtRepaid(debt)),
    money(debtRemaining(debt)),
    DEBT_STATUS_LABELS[debt.status],
    formatDate(debt.date),
    debt.dueDate ? formatDate(debt.dueDate) : '—',
  ]);

  const paymentRows = debts.flatMap((debt) =>
    (debt.payments ?? []).map((payment) => [
      debt.title,
      debt.personName,
      debtKind(debt) === 'borrow' ? 'Paid' : 'Received',
      formatDate(payment.date),
      money(payment.amount),
      payment.note ?? '—',
    ])
  );

  const hasPayments = paymentRows.length > 0;

  autoTable(doc, {
    startY: y,
    head: [['Title', 'Person', 'Kind', 'Amount', 'Repaid', 'Remaining', 'Status', 'Date', 'Due']],
    body: detailRows.length ? detailRows : [['No debts recorded', '', '', '', '', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [49, 28, 46], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 110 },
      1: { cellWidth: 80 },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
    margin: { left: margin, right: margin, bottom: 60 },
    didDrawPage: (data) => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(120, 110, 125);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 24,
        { align: 'center' }
      );
      doc.text('Personal expense tracker — private backup', margin, doc.internal.pageSize.getHeight() - 24);
    },
  });

  if (hasPayments) {
    let paymentsY = (doc as any).lastAutoTable.finalY + 24;
    if (paymentsY > doc.internal.pageSize.getHeight() - 120) {
      doc.addPage();
      paymentsY = margin + 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 25, 35);
    doc.text('Repayment history', margin, paymentsY);
    paymentsY += 8;

    autoTable(doc, {
      startY: paymentsY,
      head: [['Debt', 'Person', 'Direction', 'Date', 'Amount', 'Note']],
      body: paymentRows,
      theme: 'grid',
      headStyles: { fillColor: [106, 53, 75], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        0: { cellWidth: 110 },
        1: { cellWidth: 80 },
        4: { halign: 'right' },
      },
      margin: { left: margin, right: margin, bottom: 60 },
      didDrawPage: (data) => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(120, 110, 125);
        doc.text(
          `Page ${data.pageNumber} of ${pageCount}`,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 24,
          { align: 'center' }
        );
      },
    });
  }

  doc.save(debtPdfFilename());
};
