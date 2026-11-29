import { Debt } from '../types';

export interface PersonDebtSummary {
  borrowed: number;
  borrowedReturned: number;
  lent: number;
  lentReceived: number;
  net: number;
}

/**
 * Aggregate debt entries per person.
 *
 * Preserves the original page logic exactly:
 * - `borrow`/`lend` rows with status `returned` are legacy repayment entries.
 * - `return` rows are repayment entries counted toward `borrowedReturned`.
 * - `net` = (lent - lentReceived) - (borrowed - borrowedReturned),
 *   i.e. positive means the person owes the user money.
 */
export const computePersonSummary = (debts: Debt[]): Record<string, PersonDebtSummary> => {
  const summary: Record<string, PersonDebtSummary> = {};

  debts.forEach((debt) => {
    if (!summary[debt.personName]) {
      summary[debt.personName] = {
        borrowed: 0,
        borrowedReturned: 0,
        lent: 0,
        lentReceived: 0,
        net: 0,
      };
    }

    const person = summary[debt.personName];

    if (debt.type === 'borrow') {
      if (debt.status === 'returned') {
        person.borrowedReturned += debt.amount;
      } else {
        person.borrowed += debt.amount;
        if (debt.returnedAmount > 0) {
          person.borrowedReturned += debt.returnedAmount;
        }
      }
    } else if (debt.type === 'lend') {
      if (debt.status === 'returned') {
        person.lentReceived += debt.amount;
      } else {
        person.lent += debt.amount;
        if (debt.returnedAmount > 0) {
          person.lentReceived += debt.returnedAmount;
        }
      }
    } else if (debt.type === 'return') {
      person.borrowedReturned += debt.amount;
    }

    const owedToYou = person.lent - person.lentReceived;
    const youOwe = person.borrowed - person.borrowedReturned;
    person.net = owedToYou - youOwe;
  });

  return summary;
};

/** Outstanding amount still owed on a debt entry (0 for settled/legacy repayments). */
export const debtRemaining = (debt: Debt): number => {
  if (debt.status === 'returned') return 0;
  return debt.amount - (debt.returnedAmount || 0);
};

/** Amount already repaid on a debt entry. */
export const debtRepaid = (debt: Debt): number => {
  if (debt.status === 'returned') return debt.amount;
  return debt.returnedAmount || 0;
};

export type DebtKind = 'borrow' | 'lend' | 'repayment';

/** Effective kind shown to the user: legacy `returned` borrow/lend rows read as repayments. */
export const debtKind = (debt: Debt): DebtKind => {
  if (debt.status === 'returned' && (debt.type === 'borrow' || debt.type === 'lend')) {
    return 'repayment';
  }
  return debt.type === 'borrow' ? 'borrow' : debt.type === 'lend' ? 'lend' : 'repayment';
};

export const DEBT_KIND_LABELS: Record<DebtKind, string> = {
  borrow: 'Borrowed',
  lend: 'Lent',
  repayment: 'Repayment',
};

export const DEBT_STATUS_LABELS: Record<Debt['status'], string> = {
  pending: 'Pending',
  partially_returned: 'Partially returned',
  returned: 'Returned',
};
