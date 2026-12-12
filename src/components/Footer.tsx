import { Logo } from './Logo';
import { Link } from './Link';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-500">
            Research, made navigable. One place to explore topics, find opportunities, work with AI, and learn from a
            community of researchers.
          </p>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/explore" className="hover:text-sky-700">Topic explorer</Link></li>
            <li><Link to="/assistant" className="hover:text-sky-700">AI assistant</Link></li>
            <li><Link to="/workspace" className="hover:text-sky-700">Planner and focus</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Opportunities</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/opportunities" className="hover:text-sky-700">Competitions</Link></li>
            <li><Link to="/opportunities" className="hover:text-sky-700">Summer programs</Link></li>
            <li><Link to="/opportunities" className="hover:text-sky-700">Internships and journals</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Community</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/community" className="hover:text-sky-700">Feed</Link></li>
            <li><Link to="/mentors" className="hover:text-sky-700">Mentor directory</Link></li>
            <li><Link to="/community" className="hover:text-sky-700">Share your work</Link></li>
            <li><Link to="/auth?mode=signup" className="hover:text-sky-700">Create an account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-6 text-center text-xs text-slate-400">
        OPEN · built for every level of research
      </div>
    </footer>
  );
}
