export const ROUTE_KEYS = ['home','profile','bucketlist','schedule','challenge','reading','playlist','agency','finance','workout','style','code','settings'];
export function routeFromHash(hash = window.location.hash) {
  const route = String(hash || '').replace(/^#/, '');
  return ROUTE_KEYS.includes(route) ? route : 'home';
}
