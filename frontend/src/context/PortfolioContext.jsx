import { createContext, useContext, useState, useEffect } from 'react';
import { API_URL } from '../config.js';

const PortfolioContext = createContext();

export function usePortfolio() {
  return useContext(PortfolioContext);
}

const getInitialSnapshot = () => {
  if (typeof window === 'undefined' || !window.__INITIAL_PORTFOLIO__) return null;
  const snap = window.__INITIAL_PORTFOLIO__;
  if (snap && typeof snap === 'object' && snap.content && Array.isArray(snap.projects)) {
    return snap;
  }
  return null;
};

export function PortfolioProvider({ children }) {
  const initial = getInitialSnapshot();
  const [content, setContent] = useState(() => initial?.content || {});
  const [projects, setProjects] = useState(() =>
    initial ? initial.projects.filter(p => p.is_active !== 0) : []
  );
  const [isLoading, setIsLoading] = useState(() => !initial);

  useEffect(() => {
    let active = true;
    async function fetchData() {
      try {
        const [contentRes, projectsRes] = await Promise.all([
          fetch(`${API_URL}/api/cms/content/public`),
          fetch(`${API_URL}/api/cms/projects`)
        ]);
        if (!active) return;

        if (contentRes.ok) {
          const contentData = await contentRes.json();
          setContent(contentData);
        }

        if (projectsRes.ok) {
          const projectsData = await projectsRes.json();
          setProjects(projectsData.filter(p => p.is_active !== 0)); // Only active projects publicly
        }
      } catch (err) {
        console.error('Error fetching public portfolio content:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    fetchData();
    return () => { active = false; };
  }, []);

  return (
    <PortfolioContext.Provider value={{ content, projects, isLoading }}>
      {children}
    </PortfolioContext.Provider>
  );
}
