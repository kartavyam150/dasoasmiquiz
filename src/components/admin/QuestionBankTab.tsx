import { useMemo, useRef, useState } from 'react';
import {
  Database,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { StatusBanner } from '../StatusBanner';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import {
  bulkImportQuestions,
  createQuestion,
  deleteQuestion,
  seedSampleQuestions,
  toggleQuestionActive,
  updateQuestion,
} from '../../services/adminService';
import {
  DIFFICULTY_OPTIONS,
  type DifficultyLevel,
  type Question,
  type QuestionInput,
} from '../../types/quiz';
import {
  parseQuestionsImport,
  validateQuestionInput,
} from '../../utils/quizUtils';

interface QuestionBankTabProps {
  questions: Question[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: QuestionInput = {
  text: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  category: '',
  difficulty: 'Easy',
  explanation: '',
  isActive: true,
};

export function QuestionBankTab({ questions, onRefresh }: QuestionBankTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  // Add / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [form, setForm] = useState<QuestionInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Seeding 60 sample questions
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Bulk import state
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState<QuestionInput[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      if (q.category?.trim()) set.add(q.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (statusFilter === 'active' && !q.isActive) return false;
      if (statusFilter === 'inactive' && q.isActive) return false;
      if (categoryFilter !== 'all' && (q.category ?? '') !== categoryFilter) return false;
      if (!needle) return true;
      return (
        q.text.toLowerCase().includes(needle) ||
        (q.category ?? '').toLowerCase().includes(needle) ||
        q.options.some((opt) => opt.toLowerCase().includes(needle))
      );
    });
  }, [questions, search, statusFilter, categoryFilter]);

  const activeCount = useMemo(
    () => questions.filter((q) => q.isActive).length,
    [questions]
  );

  const openAddModal = () => {
    setEditingQuestion(null);
    setForm({ ...EMPTY_FORM, options: ['', '', '', ''] });
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion(q);
    setForm({
      text: q.text,
      options: [...q.options] as [string, string, string, string],
      correctIndex: q.correctIndex,
      category: q.category ?? '',
      difficulty: q.difficulty ?? 'Easy',
      explanation: q.explanation ?? '',
      isActive: q.isActive,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const err = validateQuestionInput(form);
    if (err) {
      setFormError(err);
      return;
    }

    setSaving(true);
    try {
      if (editingQuestion) {
        await updateQuestion(editingQuestion.id, form, editingQuestion.createdAt);
        setFeedback({ tone: 'success', message: 'Question updated.' });
      } else {
        await createQuestion(form);
        setFeedback({ tone: 'success', message: 'New question added to the bank.' });
      }
      setEditorOpen(false);
      await onRefresh();
    } catch (error) {
      setFormError(getFriendlyFirebaseError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (q: Question) => {
    setFeedback(null);
    try {
      await toggleQuestionActive(q.id, !q.isActive);
      await onRefresh();
    } catch (error) {
      setFeedback({ tone: 'error', message: getFriendlyFirebaseError(error) });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteQuestion(deleteTarget.id);
      setDeleteTarget(null);
      setFeedback({ tone: 'success', message: 'Question deleted.' });
      await onRefresh();
    } catch (error) {
      setFeedback({ tone: 'error', message: getFriendlyFirebaseError(error) });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmSeed = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const count = await seedSampleQuestions();
      setSeedConfirmOpen(false);
      setFeedback({
        tone: 'success',
        message: `Added ${count} sample general-knowledge questions. Each is prefixed with [Sample] so you can edit or remove them anytime.`,
      });
      await onRefresh();
    } catch (error) {
      setSeedConfirmOpen(false);
      setFeedback({ tone: 'error', message: getFriendlyFirebaseError(error) });
    } finally {
      setSeeding(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const parsed = parseQuestionsImport(content, file.name);
      setImportPreview(parsed.questions);
      setImportErrors(parsed.errors);
    };
    reader.readAsText(file);
  };

  const handleCommitImport = async () => {
    if (importPreview.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const count = await bulkImportQuestions(importPreview);
      setImportOpen(false);
      setImportFileName('');
      setImportPreview([]);
      setImportErrors([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback({
        tone: 'success',
        message: `Successfully imported ${count} questions into the question bank.`,
      });
      await onRefresh();
    } catch (error) {
      setImportErrors([getFriendlyFirebaseError(error)]);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E4E7EC] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Question Bank
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
              {activeCount} active
              <span className="mx-1.5" aria-hidden="true">·</span>
              {questions.length - activeCount} inactive
              <span className="mx-1.5" aria-hidden="true">·</span>
              {questions.length} total
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSeedConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F0F2F5] whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Load 60 Sample Questions
            </button>
            <button
              type="button"
              onClick={() => {
                setImportFileName('');
                setImportPreview([]);
                setImportErrors([]);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F0F2F5] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Bulk Import
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162C47] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Question
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 pt-3 border-t border-[#E4E7EC]">
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search question text, option, or category…"
              className="w-full rounded-lg border border-[#CBD2DB] bg-white pl-9 pr-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#111827]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-1 rounded-lg bg-[#F0F2F5] p-1">
            {(['all', 'active', 'inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Question List */}
      <div className="rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        {filteredQuestions.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#111827]">
              {questions.length === 0 ? 'No questions yet' : 'No questions match your filters'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {questions.length === 0
                ? 'Add a question manually, import a CSV/JSON file, or load the 60 sample questions to get started.'
                : 'Try adjusting your search or filter selection.'}
            </p>
            {questions.length === 0 && (
              <button
                type="button"
                onClick={() => setSeedConfirmOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162C47]"
              >
                <Database className="h-3.5 w-3.5" />
                Load 60 Sample Questions
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E4E7EC]">
            {filteredQuestions.map((q) => (
              <div
                key={q.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between hover:bg-[#F9FAFB] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111827] leading-snug">
                    {q.text}
                  </p>
                  <p className="mt-1.5 text-xs text-[#6B7280]">
                    {[
                      q.category,
                      q.difficulty,
                      `Answer: ${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
                      q.isActive ? 'Active' : 'Inactive',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(q)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      q.isActive
                        ? 'border-[#CBD2DB] bg-white text-[#111827] hover:bg-[#F0F2F5]'
                        : 'border-[#E4E7EC] bg-[#F0F2F5] text-[#4B5563] hover:bg-[#E4E7EC]'
                    }`}
                  >
                    {q.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    aria-label="Edit question"
                    className="rounded-md border border-[#E4E7EC] bg-white p-1.5 text-[#4B5563] hover:bg-[#F0F2F5] hover:text-[#111827]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(q)}
                    aria-label="Delete question"
                    className="rounded-md border border-[#E4E7EC] bg-white p-1.5 text-[#6B7280] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="question-editor-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#E4E7EC] bg-white p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
              <h2
                id="question-editor-title"
                className="text-base font-semibold text-[#111827]"
              >
                {editingQuestion ? 'Edit Question' : 'Add Question'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F0F2F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <StatusBanner tone="error" message={formError} className="mt-4" />
            )}

            <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#111827]">
                  Question text
                </label>
                <textarea
                  rows={3}
                  value={form.text}
                  onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                  placeholder="Enter the question prompt…"
                  className="mt-1.5 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3.5 py-2.5 text-sm text-[#111827]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx}>
                    <label className="flex items-center justify-between text-xs font-medium text-[#111827]">
                      <span>Option {String.fromCharCode(65 + idx)}</span>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, correctIndex: idx }))}
                        className={`text-xs ${
                          form.correctIndex === idx
                            ? 'font-semibold text-[#166534]'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        {form.correctIndex === idx ? 'Correct answer' : 'Mark correct'}
                      </button>
                    </label>
                    <input
                      type="text"
                      value={form.options[idx]}
                      onChange={(e) => {
                        const next = [...form.options] as [
                          string,
                          string,
                          string,
                          string,
                        ];
                        next[idx] = e.target.value;
                        setForm((f) => ({ ...f, options: next }));
                      }}
                      className={`mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#111827] ${
                        form.correctIndex === idx
                          ? 'border-[#166534]'
                          : 'border-[#CBD2DB]'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#111827]">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    value={form.category ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="Science, History…"
                    className="mt-1 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#111827]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111827]">
                    Difficulty (optional)
                  </label>
                  <select
                    value={form.difficulty ?? 'Easy'}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        difficulty: e.target.value as DifficultyLevel,
                      }))
                    }
                    className="mt-1 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#111827]"
                  >
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-sm text-[#111827] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                      className="h-4 w-4 rounded border-[#CBD2DB] accent-[#1E3A5F]"
                    />
                    Active in daily pool
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827]">
                  Explanation (optional, shown when answer review is ON)
                </label>
                <textarea
                  rows={2}
                  value={form.explanation ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
                  placeholder="Brief explanation of why this answer is correct…"
                  className="mt-1 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#111827]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E4E7EC]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingQuestion ? 'Save Changes' : 'Add Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {importOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-import-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#E4E7EC] bg-white p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
              <h2 id="bulk-import-title" className="text-base font-semibold text-[#111827]">
                Bulk Import Questions (JSON or CSV)
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F0F2F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] p-4 text-xs leading-relaxed text-[#4B5563]">
                <p className="font-medium text-[#111827]">Supported formats</p>
                <p className="mt-1">
                  <strong>JSON:</strong> Array of objects with{' '}
                  <code className="font-mono text-[#111827]">
                    text, options (4 strings), correctIndex (0-3), category?, difficulty?, explanation?, isActive?
                  </code>
                </p>
                <p className="mt-1">
                  <strong>CSV header:</strong>{' '}
                  <code className="font-mono text-[#111827]">
                    text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive
                  </code>
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-[#4B5563] file:mr-4 file:rounded-lg file:border file:border-[#CBD2DB] file:bg-white file:px-4 file:py-2 file:text-xs file:font-medium file:text-[#111827] hover:file:bg-[#F0F2F5]"
                />
                {importFileName && (
                  <p className="mt-2 text-xs text-[#6B7280]">
                    Selected: <span className="font-medium text-[#111827]">{importFileName}</span>
                  </p>
                )}
              </div>

              {importErrors.length > 0 && (
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
                  <p className="font-semibold">
                    {importErrors.length} validation {importErrors.length === 1 ? 'issue' : 'issues'} found:
                  </p>
                  <ul className="mt-2 list-disc pl-5 space-y-1 max-h-40 overflow-y-auto">
                    {importErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {importPreview.length > 0 && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-xs text-[#166534]">
                  <p className="font-semibold">
                    {importPreview.length} valid {importPreview.length === 1 ? 'question' : 'questions'} ready to import.
                  </p>
                  <p className="mt-1 text-[#166534]/90">
                    First item: “{importPreview[0].text}”
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E4E7EC]">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCommitImport}
                  disabled={importPreview.length === 0 || importErrors.length > 0 || importing}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#162C47] disabled:opacity-50"
                >
                  {importing && <Loader2 className="h-4 w-4 animate-spin" />}
                  Import {importPreview.length > 0 ? `${importPreview.length} Questions` : ''}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete question?"
        description="This permanently removes the question from your bank. Past participant entries retain their stored question IDs."
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={seedConfirmOpen}
        title="Load 60 sample questions?"
        description="This adds 60 clearly marked [Sample] general-knowledge questions across Science, Geography, History, Technology, Arts, and Sports so you can test multi-day uniqueness immediately."
        confirmLabel="Load 60 questions"
        busy={seeding}
        onConfirm={handleConfirmSeed}
        onCancel={() => setSeedConfirmOpen(false)}
      />
    </div>
  );
}
