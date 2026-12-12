import { useEffect, useState } from 'react';

export function Router({ render }: { render: (path: string) => React.ReactNode }) {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handler = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  return <>{render(path)}</>;
}
