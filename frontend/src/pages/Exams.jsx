import { useState, useEffect } from 'react';
import { GraduationCap, Calendar, BookOpen, CheckCircle2, Plus, Edit3, Trash2, X, ChevronDown, ChevronRight } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { db } from '@/lib/db';
import { toast } from 'sonner';

const COLORS = [
    { label: 'Teal', value: 'bg-teal' },
    { label: 'Steel', value: 'bg-steel' },
    { label: 'Coral', value: 'bg-coral' },
    { label: 'Purple', value: 'bg-purple-500' },
    { label: 'Amber', value: 'bg-amber-500' },
    { label: 'Sky', value: 'bg-sky-500' },
];

const emptyForm = { name: '', date: '', subject: '', color: 'bg-teal', chapters: [], chapterInput: '' };

export default function Exams() {
    const [exams, setExams] = useState([]);
    const [expandedId, setExpandedId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ ...emptyForm });

    useEffect(() => { loadExams(); }, []);

    async function loadExams() {
        const all = await db.exams.toArray();
        // Sort by date ascending
        all.sort((a, b) => new Date(a.date) - new Date(b.date));
        setExams(all);
        if (all.length > 0 && !expandedId) setExpandedId(all[0].id);
    }

    function openCreateForm() {
        setForm({ ...emptyForm });
        setEditingId(null);
        setShowForm(true);
    }

    function openEditForm(exam) {
        setForm({
            name: exam.name,
            date: exam.date,
            subject: exam.subject || '',
            color: exam.color || 'bg-teal',
            chapters: exam.chapters || [],
            chapterInput: '',
        });
        setEditingId(exam.id);
        setShowForm(true);
    }

    function addChapter() {
        const title = form.chapterInput.trim();
        if (!title) return;
        setForm(f => ({
            ...f,
            chapters: [...f.chapters, { title, done: false }],
            chapterInput: '',
        }));
    }

    function removeChapter(idx) {
        setForm(f => ({
            ...f,
            chapters: f.chapters.filter((_, i) => i !== idx),
        }));
    }

    function handleChapterKeyDown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addChapter();
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!form.name.trim() || !form.date) {
            toast.error('Name and date are required');
            return;
        }

        const data = {
            name: form.name.trim(),
            date: form.date,
            subject: form.subject.trim() || 'General',
            color: form.color,
            chapters: form.chapters,
        };

        if (editingId) {
            await db.exams.update(editingId, data);
            toast.success('Exam updated');
        } else {
            await db.exams.add(data);
            toast.success('Exam created');
        }

        setShowForm(false);
        setEditingId(null);
        setForm({ ...emptyForm });
        loadExams();
    }

    async function deleteExam(id) {
        await db.exams.delete(id);
        toast.success('Exam deleted');
        loadExams();
    }

    async function toggleChapter(examId, chapterIdx) {
        const exam = exams.find(e => e.id === examId);
        if (!exam) return;
        const chapters = [...exam.chapters];
        chapters[chapterIdx] = { ...chapters[chapterIdx], done: !chapters[chapterIdx].done };
        await db.exams.update(examId, { chapters });
        loadExams();
    }

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-4xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <GraduationCap size={28} className="text-teal" />
                    <div>
                        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Exam Planner</h1>
                        <p className="text-sm text-muted mt-0.5">{exams.length} exam{exams.length !== 1 ? 's' : ''}</p>
                    </div>
                </div>
                <button onClick={openCreateForm}
                    className="h-10 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                     hover:bg-teal/90 active:scale-95 transition-all shadow-sm
                     flex items-center gap-2">
                    <Plus size={16} /> New Exam
                </button>
            </div>

            {/* ─── Create / Edit Form ─── */}
            {showForm && (
                <form onSubmit={handleSubmit} className="card p-5 mb-6 animate-slide-up">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-ink">
                            {editingId ? 'Edit Exam' : 'New Exam'}
                        </h3>
                        <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-cream-dark">
                            <X size={14} className="text-muted" />
                        </button>
                    </div>

                    {/* Name */}
                    <input autoFocus type="text" value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Exam name (e.g. SAT 2026, Physics Final)…"
                        className="w-full h-10 px-3 rounded-lg bg-cream border border-border
                       text-sm focus:ring-2 focus:ring-teal/20 focus:border-teal mb-4" />

                    {/* Row: Date + Subject + Color */}
                    <div className="grid grid-cols-3 gap-3 mb-4">
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Exam Date
                            </label>
                            <input type="date" value={form.date}
                                onChange={(e) => setForm({ ...form, date: e.target.value })}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Subject
                            </label>
                            <input type="text" value={form.subject}
                                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                                placeholder="e.g. Math, CS, Physics"
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Color
                            </label>
                            <div className="flex gap-1.5 h-9 items-center">
                                {COLORS.map(c => (
                                    <button key={c.value} type="button"
                                        onClick={() => setForm({ ...form, color: c.value })}
                                        className={`w-6 h-6 rounded-full ${c.value} transition-all
                                          ${form.color === c.value ? 'ring-2 ring-offset-2 ring-teal scale-110' : 'opacity-60 hover:opacity-100'}`}
                                        title={c.label} />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Chapters / Topics */}
                    <div className="mb-4">
                        <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                            Study Chapters / Topics
                        </label>
                        {form.chapters.length > 0 && (
                            <div className="space-y-1 mb-2">
                                {form.chapters.map((ch, i) => (
                                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-cream-dark/30">
                                        <BookOpen size={12} className="text-muted flex-shrink-0" />
                                        <span className="text-sm text-ink flex-1">{ch.title}</span>
                                        <button type="button" onClick={() => removeChapter(i)}
                                            className="text-muted hover:text-coral transition-colors p-0.5">
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="flex gap-2">
                            <input type="text" value={form.chapterInput}
                                onChange={(e) => setForm({ ...form, chapterInput: e.target.value })}
                                onKeyDown={handleChapterKeyDown}
                                placeholder="Add chapter and press Enter…"
                                className="flex-1 h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                            <button type="button" onClick={addChapter}
                                className="h-9 px-3 rounded-lg bg-cream-dark text-ink text-sm font-medium
                           hover:bg-cream-dark/80 transition-all">
                                Add
                            </button>
                        </div>
                    </div>

                    {/* Submit */}
                    <div className="flex gap-3">
                        <button type="submit"
                            className="h-9 px-5 rounded-btn bg-teal text-white text-sm font-semibold
                         hover:bg-teal/90 active:scale-95 transition-all">
                            {editingId ? 'Save Changes' : 'Create Exam'}
                        </button>
                        <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                            className="h-9 px-4 rounded-btn bg-cream-dark text-ink text-sm font-medium
                         hover:bg-cream-dark/80 active:scale-95 transition-all">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* ─── Exam Cards ─── */}
            <div className="space-y-4">
                {exams.map((exam) => {
                    const daysLeft = differenceInDays(new Date(exam.date), new Date());
                    const chapters = exam.chapters || [];
                    const completed = chapters.filter((c) => c.done).length;
                    const total = chapters.length;
                    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                    const isExpanded = expandedId === exam.id;
                    const isPast = daysLeft < 0;

                    return (
                        <div key={exam.id} className={`card overflow-hidden group ${isPast ? 'opacity-60' : ''}`}>
                            {/* Header */}
                            <div className="flex items-center">
                                <button
                                    onClick={() => setExpandedId(isExpanded ? null : exam.id)}
                                    className="flex-1 p-5 flex items-center gap-4 text-left hover:bg-cream-dark/30 transition-colors"
                                >
                                    {/* Countdown Chip */}
                                    <div className={`w-16 h-16 rounded-xl ${exam.color || 'bg-teal'} text-white
                                    flex flex-col items-center justify-center flex-shrink-0`}>
                                        <span className="text-xl font-extrabold font-tabular">
                                            {isPast ? '—' : daysLeft}
                                        </span>
                                        <span className="text-[9px] font-semibold uppercase">
                                            {isPast ? 'past' : 'days'}
                                        </span>
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-base font-bold text-ink">{exam.name}</h3>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-xs text-muted flex items-center gap-1">
                                                <Calendar size={12} /> {new Date(exam.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                            {total > 0 && (
                                                <span className="text-xs text-muted flex items-center gap-1">
                                                    <BookOpen size={12} /> {completed}/{total} chapters
                                                </span>
                                            )}
                                        </div>
                                        {/* Progress Bar */}
                                        {total > 0 && (
                                            <div className="mt-2 w-full h-2 bg-cream-dark rounded-full overflow-hidden">
                                                <div className={`h-full ${exam.color || 'bg-teal'} rounded-full transition-all duration-500`}
                                                    style={{ width: `${pct}%` }} />
                                            </div>
                                        )}
                                    </div>

                                    {total > 0 && (
                                        <span className="text-sm font-bold font-tabular text-teal flex-shrink-0">{pct}%</span>
                                    )}
                                </button>

                                {/* Actions */}
                                <div className="flex gap-1 pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => openEditForm(exam)}
                                        className="text-muted hover:text-steel transition-colors p-1.5"
                                        title="Edit exam">
                                        <Edit3 size={14} />
                                    </button>
                                    <button onClick={() => deleteExam(exam.id)}
                                        className="text-muted hover:text-coral transition-colors p-1.5"
                                        title="Delete exam">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>

                            {/* Chapters Checklist */}
                            {isExpanded && chapters.length > 0 && (
                                <div className="px-5 pb-5 pt-0 border-t border-border/30 animate-slide-up">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-muted mt-4 mb-3">
                                        Study Chapters
                                    </p>
                                    <div className="space-y-2">
                                        {chapters.map((ch, i) => (
                                            <button
                                                key={i}
                                                onClick={() => toggleChapter(exam.id, i)}
                                                className="w-full flex items-center gap-3 p-2 rounded-lg
                                   hover:bg-cream-dark/50 transition-colors text-left"
                                            >
                                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0
                          ${ch.done ? `${exam.color || 'bg-teal'} border-transparent` : 'border-border'}`}>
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

                {exams.length === 0 && (
                    <div className="text-center py-16">
                        <GraduationCap size={40} className="mx-auto text-muted/30 mb-4" />
                        <p className="text-muted text-sm">No exams yet</p>
                        <button onClick={openCreateForm}
                            className="mt-3 text-teal text-sm font-medium hover:underline">
                            Create your first exam
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
