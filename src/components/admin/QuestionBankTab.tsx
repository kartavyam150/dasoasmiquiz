import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FileSpreadsheet,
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
  bulkDeleteQuestions,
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
  downloadQuestionImportTemplate,
  exportQuestionsToExcel,
  normalizeQuestionText,
  parseQuestionsExcel,
  parseQuestionsImport,
  validateQuestionInput,
} from '../../utils/quizUtils';

const QUESTIONS_PAGE_SIZE = 15;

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
  const [page, setPage] = useState(1);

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

  // Delete confirmation (single & bulk)
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    ids: string[];
    label: string;
  } | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Seeding 60 sample questions
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Bulk import state
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importTotalRows, setImportTotalRows] = useState(0);
  const [importPreview, setImportPreview] = useState<QuestionInput[]>([]);
  const [importRowNumbers, setImportRowNumbers] = useState<number[]>([]);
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

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStartIdx = (currentPage - 1) * QUESTIONS_PAGE_SIZE;
  const paginatedQuestions = useMemo(
    () => filteredQuestions.slice(pageStartIdx, pageStartIdx + QUESTIONS_PAGE_SIZE),
    [filteredQuestions, pageStartIdx]
  );

  const sampleQuestions = useMemo(
    () => questions.filter((q) => q.text.trim().startsWith('[Sample]')),
    [questions]
  );

  const existingNormalizedSet = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of questions) {
      const key = normalizeQuestionText(q.text);
      if (key && !map.has(key)) {
        map.set(key, q);
      }
    }
    return map;
  }, [questions]);

  const editorDuplicate = useMemo(() => {
    const key = normalizeQuestionText(form.text);
    if (!key || key.length < 5) return null;
    const match = existingNormalizedSet.get(key);
    if (!match) return null;
    if (editingQuestion && match.id === editingQuestion.id) return null;
    return match;
  }, [form.text, existingNormalizedSet, editingQuestion]);

  const importAnalysis = useMemo(() => {
    const uniqueQuestions: QuestionInput[] = [];
    const duplicates: { rowNum: number; text: string; reason: string }[] = [];
    const seenInFile = new Map<string, number>();

    importPreview.forEach((candidate, idx) => {
      const rowNum = importRowNumbers[idx] ?? idx + 2;
      const key = normalizeQuestionText(candidate.text);
      if (existingNormalizedSet.has(key)) {
        duplicates.push({
          rowNum,
          text: candidate.text,
          reason: 'already exists in the question bank',
        });
      } else if (seenInFile.has(key)) {
        duplicates.push({
          rowNum,
          text: candidate.text,
          reason: `repeats row ${seenInFile.get(key)} in this file`,
        });
      } else {
        seenInFile.set(key, rowNum);
        uniqueQuestions.push(candidate);
      }
    });

    return {
      uniqueQuestions,
      duplicates,
      uniqueActiveCount: uniqueQuestions.filter((q) => q.isActive).length,
    };
  }, [importPreview, importRowNumbers, existingNormalizedSet]);

  const validSelectedIds = useMemo(() => {
    const existing = new Set(questions.map((q) => q.id));
    return Array.from(selectedIds).filter((id) => existing.has(id));
  }, [questions, selectedIds]);

  const allFilteredSelected =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((q) => selectedIds.has(q.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const q of filteredQuestions) next.delete(q.id);
      } else {
        for (const q of filteredQuestions) next.add(q.id);
      }
      return next;
    });
  };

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
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      setFeedback({ tone: 'success', message: 'Question deleted.' });
      await onRefresh();
    } catch (error) {
      setFeedback({ tone: 'error', message: getFriendlyFirebaseError(error) });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget || bulkDeleteTarget.ids.length === 0) return;
    setBulkDeleting(true);
    setFeedback(null);
    try {
      const count = await bulkDeleteQuestions(bulkDeleteTarget.ids);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of bulkDeleteTarget.ids) next.delete(id);
        return next;
      });
      setBulkDeleteTarget(null);
      setFeedback({
        tone: 'success',
        message: `Deleted ${count} ${count === 1 ? 'question' : 'questions'}.`,
      });
      await onRefresh();
    } catch (error) {
      setBulkDeleteTarget(null);
      setFeedback({ tone: 'error', message: getFriendlyFirebaseError(error) });
    } finally {
      setBulkDeleting(false);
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
    const lowerName = file.name.toLowerCase();
    const isLegacyXls = lowerName.endsWith('.xls');
    const isExcel = lowerName.endsWith('.xlsx');

    if (isLegacyXls) {
      setImportTotalRows(0);
      setImportPreview([]);
      setImportRowNumbers([]);
      setImportErrors([
        'Legacy .xls files are no longer supported. Please save the file as .xlsx or .csv and upload again.',
      ]);
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (isExcel) {
        const buffer = reader.result as ArrayBuffer;
        const parsed = await parseQuestionsExcel(buffer);
        setImportTotalRows(parsed.totalRows);
        setImportPreview(parsed.questions);
        setImportRowNumbers(parsed.rowNumbers);
        setImportErrors(parsed.errors);
      } else {
        const content = String(reader.result ?? '');
        const parsed = parseQuestionsImport(content, file.name);
        setImportTotalRows(parsed.totalRows);
        setImportPreview(parsed.questions);
        setImportRowNumbers(parsed.rowNumbers);
        setImportErrors(parsed.errors);
      }
    };

    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleCommitImport = async () => {
    const toImport = importAnalysis.uniqueQuestions;
    if (toImport.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const skippedCount = importAnalysis.duplicates.length;
      const count = await bulkImportQuestions(toImport);
      setImportOpen(false);
      setImportFileName('');
      setImportTotalRows(0);
      setImportPreview([]);
      setImportRowNumbers([]);
      setImportErrors([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback({
        tone: 'success',
        message:
          skippedCount > 0
            ? `Imported ${count} new questions (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'}).`
            : `Successfully imported ${count} questions into the question bank.`,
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
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Question Bank
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {activeCount} active
              <span className="mx-1.5" aria-hidden="true">·</span>
              {questions.length - activeCount} inactive
              <span className="mx-1.5" aria-hidden="true">·</span>
              {questions.length} total
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sampleQuestions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setBulkDeleteTarget({
                    ids: sampleQuestions.map((q) => q.id),
                    label: `all ${sampleQuestions.length} [Sample] questions`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Sample Questions ({sampleQuestions.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSeedConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Load 60 Sample Questions
            </button>
            <button
              type="button"
              onClick={() => void exportQuestionsToExcel(filteredQuestions)}
              disabled={filteredQuestions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => {
                setImportFileName('');
                setImportTotalRows(0);
                setImportPreview([]);
                setImportErrors([]);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Bulk Import
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Question
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 pt-3 border-t border-border">
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search question text, option, or category…"
              className="w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-1 rounded-lg bg-surface-muted p-1">
            {(['all', 'active', 'inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Question List */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        {filteredQuestions.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-ink">
              {questions.length === 0 ? 'No questions yet' : 'No questions match your filters'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {questions.length === 0
                ? 'Add a question manually, import an Excel/CSV/JSON file, or load the 60 sample questions to get started.'
                : 'Try adjusting your search or filter selection.'}
            </p>
            {questions.length === 0 && (
              <button
                type="button"
                onClick={() => setSeedConfirmOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover"
              >
                <Database className="h-3.5 w-3.5" />
                Load 60 Sample Questions
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Selection Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/60 px-5 py-2.5">
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAllFiltered}
                  aria-label="Select all visible questions"
                  className="h-4 w-4 rounded border-border-strong accent-accent"
                />
                <span>
                  {validSelectedIds.length > 0
                    ? `${validSelectedIds.length} selected`
                    : `Select all (${filteredQuestions.length})`}
                </span>
              </label>

              {validSelectedIds.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-muted"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBulkDeleteTarget({
                        ids: validSelectedIds,
                        label: `${validSelectedIds.length} selected ${validSelectedIds.length === 1 ? 'question' : 'questions'}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#991B1B] px-3 py-1 text-xs font-medium text-white hover:bg-[#7F1D1D]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Selected ({validSelectedIds.length})
                  </button>
                </div>
              )}
            </div>

            <div className="divide-y divide-border">
              {paginatedQuestions.map((q) => {
                const isSelected = selectedIds.has(q.id);
                return (
                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    key={q.id}
                    className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between transition-colors ${
                      isSelected ? 'bg-accent-soft/60' : 'hover:bg-surface-muted/60'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(q.id)}
                        aria-label={`Select question: ${q.text}`}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-accent"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink leading-snug">
                          {q.text}
                        </p>
                        <p className="mt-1.5 text-xs text-ink-muted">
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
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(q)}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          q.isActive
                            ? 'border-border-strong bg-surface text-ink hover:bg-surface-muted'
                            : 'border-border bg-surface-muted text-ink-secondary hover:bg-border'
                        }`}
                      >
                        {q.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(q)}
                        aria-label="Edit question"
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-secondary hover:bg-surface-muted hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(q)}
                        aria-label="Delete question"
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-ink-secondary">
              <span className="tabular-nums">
                Showing {pageStartIdx + 1}–
                {Math.min(pageStartIdx + QUESTIONS_PAGE_SIZE, filteredQuestions.length)} of{' '}
                {filteredQuestions.length} · Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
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
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-border">
              <h2
                id="question-editor-title"
                className="text-base font-semibold text-ink"
              >
                {editingQuestion ? 'Edit Question' : 'Add Question'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <StatusBanner tone="error" message={formError} className="mt-4" />
            )}

            <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink">
                  Question text
                </label>
                <textarea
                  rows={3}
                  value={form.text}
                  onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                  placeholder="Enter the question prompt…"
                  className={`mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink ${
                    editorDuplicate ? 'border-[#D97706]' : 'border-border-strong'
                  }`}
                />
                {editorDuplicate && (
                  <p className="mt-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs text-[#92400E]">
                    Duplicate found — this question already exists in the question bank
                    {editorDuplicate.category ? ` (${editorDuplicate.category})` : ''}.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx}>
                    <label className="flex items-center justify-between text-xs font-medium text-ink">
                      <span>Option {String.fromCharCode(65 + idx)}</span>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, correctIndex: idx }))}
                        className={`text-xs ${
                          form.correctIndex === idx
                            ? 'font-semibold text-[#166534]'
                            : 'text-ink-muted hover:text-ink'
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
                      className={`mt-1 block w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink ${
                        form.correctIndex === idx
                          ? 'border-[#166534]'
                          : 'border-border-strong'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-ink">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    value={form.category ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="Science, History…"
                    className="mt-1 block w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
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
                    className="mt-1 block w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                  >
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                      className="h-4 w-4 rounded border-border-strong accent-accent"
                    />
                    Active in daily pool
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Explanation (optional, shown when answer review is ON)
                </label>
                <textarea
                  rows={2}
                  value={form.explanation ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
                  placeholder="Brief explanation of why this answer is correct…"
                  className="mt-1 block w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-60"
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
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-border">
              <h2 id="bulk-import-title" className="text-base font-semibold text-ink">
                Bulk Import Questions (Excel, CSV, or JSON)
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-border bg-canvas p-4 text-xs leading-relaxed text-ink-secondary">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">Supported formats</p>
                    <p className="mt-1">
                      <strong>Excel (.xlsx) &amp; CSV columns:</strong>{' '}
                      <code className="font-mono text-ink">
                        text, optionA, optionB, optionC, optionD, correctIndex, category, difficulty, explanation, isActive
                      </code>
                    </p>
                    <p className="mt-1">
                      <strong>JSON:</strong> Array of objects with{' '}
                      <code className="font-mono text-ink">
                        text, options (4 strings), correctIndex (0-3), category?, difficulty?, explanation?, isActive?
                      </code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void downloadQuestionImportTemplate()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Template
                  </button>
                </div>
                <p className="mt-2 text-ink-muted">
                  The Excel template includes one example question and an <span className="font-medium text-ink">Instructions</span> sheet detailing every column.
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv,.json,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-ink-secondary file:mr-4 file:rounded-lg file:border file:border-border-strong file:bg-surface file:px-4 file:py-2 file:text-xs file:font-medium file:text-ink hover:file:bg-surface-muted"
                />
              </div>

              {/* Upload Overview Card */}
              {importFileName && (
                <div className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center gap-2 text-xs text-ink-secondary">
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate font-medium text-ink">{importFileName}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-border pt-3">
                    <div>
                      <p className="text-[11px] text-ink-muted">Rows detected</p>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-ink tabular-nums">
                        {importTotalRows}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-muted">New to add</p>
                      <p
                        className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                          importAnalysis.uniqueQuestions.length > 0
                            ? 'text-[#166534]'
                            : 'text-ink-muted'
                        }`}
                      >
                        {importAnalysis.uniqueQuestions.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-muted">Duplicates</p>
                      <p
                        className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                          importAnalysis.duplicates.length > 0
                            ? 'text-[#92400E]'
                            : 'text-ink'
                        }`}
                      >
                        {importAnalysis.duplicates.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-muted">Issues</p>
                      <p
                        className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                          importErrors.length > 0 ? 'text-[#991B1B]' : 'text-ink'
                        }`}
                      >
                        {importErrors.length}
                      </p>
                    </div>
                  </div>
                  {importAnalysis.uniqueQuestions.length > 0 && (
                    <p className="mt-3 border-t border-border pt-2.5 text-xs text-ink-muted tabular-nums">
                      {importAnalysis.uniqueActiveCount} active ·{' '}
                      {importAnalysis.uniqueQuestions.length - importAnalysis.uniqueActiveCount}{' '}
                      inactive
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      First: <span className="text-ink">“{importAnalysis.uniqueQuestions[0].text}”</span>
                    </p>
                  )}
                  {sampleQuestions.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-ink-secondary">
                      <span>
                        <strong>{sampleQuestions.length}</strong> sample{' '}
                        {sampleQuestions.length === 1 ? 'question is' : 'questions are'} currently in the bank.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setImportOpen(false);
                          setBulkDeleteTarget({
                            ids: sampleQuestions.map((q) => q.id),
                            label: `${sampleQuestions.length} sample questions`,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-medium text-[#991B1B] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Delete Sample Questions ({sampleQuestions.length})
                      </button>
                    </div>
                  )}
                </div>
              )}

              {importAnalysis.duplicates.length > 0 && (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
                  <p className="font-semibold">
                    {importAnalysis.duplicates.length} duplicate{' '}
                    {importAnalysis.duplicates.length === 1 ? 'question' : 'questions'} found — check the row{' '}
                    {importAnalysis.duplicates.length === 1 ? 'number' : 'numbers'} below:
                  </p>
                  <ul className="mt-2 list-disc pl-5 space-y-1 max-h-36 overflow-y-auto">
                    {importAnalysis.duplicates.map((dup, idx) => (
                      <li key={`${dup.rowNum}-${idx}`}>
                        <strong>Row {dup.rowNum}:</strong> Duplicate found —{' '}
                        <span>“{dup.text}”</span> ({dup.reason}).
                      </li>
                    ))}
                  </ul>
                </div>
              )}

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

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCommitImport}
                  disabled={
                    importAnalysis.uniqueQuestions.length === 0 ||
                    importErrors.length > 0 ||
                    importing
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50"
                >
                  {importing && <Loader2 className="h-4 w-4 animate-spin" />}
                  {importAnalysis.uniqueQuestions.length === 0
                    ? importAnalysis.duplicates.length > 0
                      ? 'No new questions to add'
                      : 'Import Questions'
                    : importAnalysis.duplicates.length > 0
                      ? `Add ${importAnalysis.uniqueQuestions.length} without duplicates`
                      : `Import ${importAnalysis.uniqueQuestions.length} Questions`}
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
        confirmLabel="Delete question"
        cancelLabel="Keep question"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(bulkDeleteTarget)}
        title={`Delete ${bulkDeleteTarget?.label ?? 'questions'}?`}
        description="This permanently removes the selected questions from your bank. Past participant entries retain their stored question IDs."
        confirmLabel={bulkDeleteTarget ? `Delete ${bulkDeleteTarget.ids.length} questions` : 'Delete'}
        cancelLabel="Keep questions"
        destructive
        busy={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteTarget(null)}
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
