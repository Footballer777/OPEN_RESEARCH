import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Router } from '@/components/Router';
import { AuthProvider } from '@/context/AuthContext';
import { HomePage } from '@/pages/HomePage';
import { ExplorePage } from '@/pages/ExplorePage';
import { OpportunitiesPage } from '@/pages/OpportunitiesPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { MentorsPage } from '@/pages/MentorsPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import { AuthPage } from '@/pages/AuthPage';

function renderPage(path: string) {
  const [pathname, search] = path.split('?');
  const params = new URLSearchParams(search ?? '');

  switch (pathname) {
    case '/':
      return <HomePage />;
    case '/explore': {
      const q = params.get('q') ?? '';
      const level = params.get('level') ?? 'high school';
      return <ExplorePage key={q + level} initialQuery={q} initialLevel={level} />;
    }
    case '/opportunities':
      return <OpportunitiesPage />;
    case '/assistant':
      return <AssistantPage />;
    case '/community':
      return <CommunityPage />;
    case '/mentors':
      return <MentorsPage />;
    case '/workspace':
      return <WorkspacePage />;
    case '/auth': {
      const mode = params.get('mode') === 'signup' ? 'signup' : 'signin';
      return <AuthPage key={mode} initialMode={mode} />;
    }
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1">
          <Router render={renderPage} />
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
