import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { API_URL } from '../config.js';

export default function PageTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Only track public routes (ignore admin routes)
    if (pathname.startsWith('/admin') || pathname.startsWith('/login')) {
      return;
    }

    fetch(`${API_URL}/api/metrics/visit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: pathname }),
    }).catch(err => console.error('Metrics error:', err));
  }, [pathname]);

  return null;
}
