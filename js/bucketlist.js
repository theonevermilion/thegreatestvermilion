export function filterBucketlist(items, filter = 'all') {
  if (filter === 'todo') return items.filter(item => item.status === 'todo');
  if (filter === 'completed') return items.filter(item => item.status === 'completed');
  if (filter === 'high') return items.filter(item => item.priority === 'High');
  if (filter === 'in-progress') return items.filter(item => item.status === 'in-progress');
  return items;
}
export function bucketlistStats(items) {
  const completed = items.filter(item => item.status === 'completed').length;
  const inProgress = items.filter(item => item.status === 'in-progress').length;
  return { total: items.length, completed, inProgress, remaining: items.length - completed, percent: items.length ? Math.round(completed / items.length * 100) : 0 };
}
