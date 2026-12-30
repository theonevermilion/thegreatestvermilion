export function calculateFinance(transactions, month = '') {
  const filtered = transactions.filter(item => !month || String(item.date).startsWith(month));
  const income = filtered.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expense = filtered.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const savings = income - expense;
  return { filtered, income, expense, savings, rate: income > 0 ? Math.round(savings / income * 100) : 0 };
}

export function getMonthlyTotals(transactions, year = 2027) {
  return Array.from({ length: 12 }, (_, month) => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const report = calculateFinance(transactions, prefix);
    return { month, income: report.income, expense: report.expense, savings: report.savings };
  });
}
