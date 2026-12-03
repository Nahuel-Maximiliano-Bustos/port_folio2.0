// Configuration for the frontend
export const API_URL = import.meta.env.VITE_API_URL || '';

// Keep authentication redirects inside /admin/ scope when running as an installed standalone PWA
export const getAdminLoginPath = () => {
  if (typeof window === 'undefined') return '/login';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true;
  return isStandalone ? '/admin/login' : '/login';
};
