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

export default function App() {
  const hydrate = useApp((s) => s.hydrate);
  const hydrated = useApp((s) => s.hydrated);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated) scheduleInsights(useApp.getState());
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
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
