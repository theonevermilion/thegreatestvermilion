export function agencyMetrics(agency) {
  const tasks = agency.tasks || [];
  const average = tasks.length ? Math.round(tasks.reduce((sum, item) => sum + Number(item.progress || 0), 0) / tasks.length) : 0;
  const byCategory = ['Brand', 'Website', 'Portfolio', 'Client', 'Revenue'].map(category => {
    const related = tasks.filter(item => item.category.toLowerCase() === category.toLowerCase());
    return { category, progress: related.length ? Math.round(related.reduce((sum, item) => sum + Number(item.progress || 0), 0) / related.length) : 0 };
  });
  return { average, byCategory };
}
