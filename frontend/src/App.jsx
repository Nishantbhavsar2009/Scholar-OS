import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import Layout from '@/components/Layout';
import CommandPalette from '@/components/CommandPalette';
import Dashboard from '@/pages/Dashboard';
import Tasks from '@/pages/Tasks';
import Kanban from '@/pages/Kanban';
import CalendarPage from '@/pages/Calendar';
import Timeline from '@/pages/Timeline';
import Eisenhower from '@/pages/Eisenhower';
import Pomodoro from '@/pages/Pomodoro';
import Habits from '@/pages/Habits';
import Exams from '@/pages/Exams';
import MacroStudio from '@/pages/MacroStudio';
import Stats from '@/pages/Stats';
import SettingsPage from '@/pages/Settings';

export default function App() {
    return (
        <div className="min-h-screen bg-cream">
            <CommandPalette />
            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        background: '#F9F7F2',
                        border: '1px solid rgba(83, 125, 150, 0.2)',
                        color: '#132A2F',
                    },
                }}
            />
            <Layout>
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/tasks" element={<Tasks />} />
                    <Route path="/kanban" element={<Kanban />} />
                    <Route path="/calendar" element={<CalendarPage />} />
                    <Route path="/timeline" element={<Timeline />} />
                    <Route path="/eisenhower" element={<Eisenhower />} />
                    <Route path="/pomodoro" element={<Pomodoro />} />
                    <Route path="/habits" element={<Habits />} />
                    <Route path="/exams" element={<Exams />} />
                    <Route path="/macros" element={<MacroStudio />} />
                    <Route path="/stats" element={<Stats />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Routes>
            </Layout>
        </div>
    );
}
