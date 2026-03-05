import { useState } from 'react';
import { GraduationCap, Calendar, BookOpen, CheckCircle2 } from 'lucide-react';
import { differenceInDays } from 'date-fns';

const MOCK_EXAMS = [
    {
        id: 1,
        name: 'SAT 2025',
        date: '2025-04-20',
        subject: 'SAT Prep',
        color: 'bg-teal',
        chapters: [
            { title: 'Math: Algebra & Functions', done: true },
            { title: 'Math: Geometry & Trig', done: true },
            { title: 'Math: Statistics & Prob', done: false },
            { title: 'Verbal: Reading Comp', done: false },
            { title: 'Verbal: Grammar & Vocab', done: false },
            { title: 'Mock Test 1', done: false },
            { title: 'Mock Test 2', done: false },
        ],
    },
    {
        id: 2,
        name: 'AP Computer Science',
        date: '2025-05-12',
        subject: 'CS',
        color: 'bg-steel',
        chapters: [
            { title: 'OOP Concepts', done: true },
            { title: 'Recursion', done: true },
            { title: 'Data Structures', done: true },
            { title: 'Algorithms', done: false },
            { title: 'Practice FRQs', done: false },
        ],
    },
    {
        id: 3,
        name: 'Physics Final',
        date: '2025-05-20',
        subject: 'Physics',
        color: 'bg-coral',
        chapters: [
            { title: 'Mechanics Review', done: true },
            { title: 'Wave Optics', done: false },
            { title: 'Thermodynamics', done: false },
            { title: 'Electricity', done: false },
        ],
    },
];

export default function Exams() {
    const [exams, setExams] = useState(MOCK_EXAMS);
    const [expandedId, setExpandedId] = useState(MOCK_EXAMS[0]?.id);

    function toggleChapter(examId, chapterIdx) {
        setExams((prev) => prev.map((exam) => {
            if (exam.id !== examId) return exam;
            const chapters = [...exam.chapters];
            chapters[chapterIdx] = { ...chapters[chapterIdx], done: !chapters[chapterIdx].done };
            return { ...exam, chapters };
        }));
    }

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-4xl">
            <div className="flex items-center gap-3 mb-8">
                <GraduationCap size={28} className="text-teal" />
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Exam Planner</h1>
                    <p className="text-sm text-muted mt-0.5">{exams.length} upcoming exams</p>
                </div>
            </div>

            {/* Exam Cards */}
            <div className="space-y-4">
                {exams.map((exam) => {
                    const daysLeft = differenceInDays(new Date(exam.date), new Date());
                    const completed = exam.chapters.filter((c) => c.done).length;
                    const total = exam.chapters.length;
                    const pct = Math.round((completed / total) * 100);
                    const isExpanded = expandedId === exam.id;

                    return (
                        <div key={exam.id} className="card overflow-hidden">
                            {/* Header */}
                            <button
                                onClick={() => setExpandedId(isExpanded ? null : exam.id)}
                                className="w-full p-5 flex items-center gap-4 text-left hover:bg-cream-dark/30 transition-colors"
                            >
                                {/* Countdown Chip */}
                                <div className={`w-16 h-16 rounded-xl ${exam.color} text-white
                                flex flex-col items-center justify-center flex-shrink-0`}>
                                    <span className="text-xl font-extrabold font-tabular">{daysLeft}</span>
                                    <span className="text-[9px] font-semibold uppercase">days</span>
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-base font-bold text-ink">{exam.name}</h3>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="text-xs text-muted flex items-center gap-1">
                                            <Calendar size={12} /> {new Date(exam.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                        <span className="text-xs text-muted flex items-center gap-1">
                                            <BookOpen size={12} /> {completed}/{total} chapters
                                        </span>
                                    </div>
                                    {/* Progress Bar */}
                                    <div className="mt-2 w-full h-2 bg-cream-dark rounded-full overflow-hidden">
                                        <div className={`h-full ${exam.color} rounded-full transition-all duration-500`}
                                            style={{ width: `${pct}%` }} />
                                    </div>
                                </div>

                                <span className="text-sm font-bold font-tabular text-teal flex-shrink-0">{pct}%</span>
                            </button>

                            {/* Chapters Checklist */}
                            {isExpanded && (
                                <div className="px-5 pb-5 pt-0 border-t border-border/30 animate-slide-up">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-muted mt-4 mb-3">
                                        Study Chapters
                                    </p>
                                    <div className="space-y-2">
                                        {exam.chapters.map((ch, i) => (
                                            <button
                                                key={i}
                                                onClick={() => toggleChapter(exam.id, i)}
                                                className="w-full flex items-center gap-3 p-2 rounded-lg
                                   hover:bg-cream-dark/50 transition-colors text-left"
                                            >
                                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0
                          ${ch.done ? `${exam.color} border-transparent` : 'border-border'}`}>
                                                    {ch.done && <CheckCircle2 size={12} className="text-white" />}
                                                </div>
                                                <span className={`text-sm font-medium ${ch.done ? 'text-muted line-through' : 'text-ink'}`}>
                                                    {ch.title}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
