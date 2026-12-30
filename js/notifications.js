export function buildNotifications(state) {
  const items = [...(state.notifications || []).filter(item => !item.dismissed)];
  const unfinished = (state.bucketlist || []).filter(item => item.status !== 'completed').length;
  const dismissed = new Set((state.notifications || []).filter(item => item.dismissed).map(item => item.id));
  const todayKey = new Date().toLocaleDateString('en-CA');
  const challengeDone = (state.challenges || []).some(item => item.date === todayKey && item.completed);
  if (unfinished > 0 && !dismissed.has('dynamic_bucket')) items.unshift({ id: 'dynamic_bucket', title: `${unfinished} goals still in progress`, message: 'Choose one small action and move it forward.', icon: '✦', dynamic: true });
  if (!challengeDone && !dismissed.has('dynamic_challenge')) items.push({ id: 'dynamic_challenge', title: 'Your challenge is waiting', message: 'Spend a focused block learning something new.', icon: '⚡', dynamic: true });
  return items;
}
