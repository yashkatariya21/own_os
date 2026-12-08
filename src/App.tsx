import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppShell from './shell/AppShell';
import { useApp } from './state/store';
import { scheduleInsights } from './intel/insights';
import DashboardPage from './pages/DashboardPage';
import QuestsPage from './pages/QuestsPage';
import HabitsPage from './pages/HabitsPage';
import JournalPage from './pages/JournalPage';
import NotesPage from './pages/NotesPage';
import SkillsPage from './pages/SkillsPage';
import AchievementsPage from './pages/AchievementsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import StoryPage from './pages/StoryPage';
import ProjectsPage from './pages/ProjectsPage';
import AIPage from './pages/AIPage';
import GrowthCornerPage from './pages/GrowthCornerPage';
import SettingsPage from './pages/SettingsPage';
import AgentsPage from './pages/AgentsPage';

export default function App() {
  const hydrate = useApp((s) => s.hydrate);
  const hydrated = useApp((s) => s.hydrated);
  const bootError = useApp((s) => s.bootError);

  useEffect(() => {
    // Hard timeout: never trap the user on the boot screen
    const t = setTimeout(() => {
      if (!useApp.getState().hydrated) {
        console.error('[growthos] hydrate timed out');
        useApp.setState({ hydrated: true, bootError: 'Boot timed out — started in reduced mode' });
      }
    }, 8000);
    void hydrate().catch((err) => {
      console.error('[growthos] hydrate rejected:', err);
      useApp.setState({
        hydrated: true,
        bootError: err instanceof Error ? err.message : String(err),
      });
    });
    return () => clearTimeout(t);
  }, [hydrate]);

  useEffect(() => {
    if (hydrated) {
      scheduleInsights();
      // Agentic OS: hydrate agency state, then run the organization
      void import('./intelligence/agency/store').then(({ useAgency }) => {
        void useAgency.getState().hydrateAgency();
        const t = setTimeout(() => void useAgency.getState().runOrg(true), 2000);
        const iv = setInterval(() => void useAgency.getState().runOrg(false), 30 * 60 * 1000);
        return () => { clearTimeout(t); clearInterval(iv); };
      });
    }
  }, [hydrated]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="ambient" />
        <div className="text-center relative">
          <div className="stat-num text-4xl mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>GrowthOS</div>
          <div className="text-sm animate-pulse" style={{ color: 'var(--text-2)' }}>Booting your civilization…</div>
        </div>
      </div>
    );
  }

  return (
    <>
      {bootError && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 panel px-4 py-2 text-xs" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
          Storage notice: {bootError} — data may not persist until resolved.
        </div>
      )}
      <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/quests" element={<QuestsPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/story" element={<StoryPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/ai" element={<AIPage />} />
          <Route path="/growth-corner" element={<GrowthCornerPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </AppShell>
      </BrowserRouter>
    </>
  );
}
