"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { useStudyStore } from "@/store/useStudyStore";
import {
  calculatePlanReadiness,
  calculateTopicReadiness,
  calculateGradeForecast,
  getDueFlashcards,
  getWeakestTopicSummary,
  getNextRecommendedStep,
  type DueFlashcard,
} from "@/lib/study/algorithms";
import type { MockExam, StudyStep } from "@/lib/study/schema";
import { PlanSidebar } from "@/components/study/PlanSidebar";
import {
  StudyPathView,
  type StudyPathTopicItem,
  type NextUpStepInfo,
} from "@/components/study/StudyPathView";
import { ReadinessWheel } from "@/components/study/ReadinessWheel";
import {
  ProgressBentoGrid,
  type KnowledgeGapView,
} from "@/components/study/ProgressBentoGrid";
import { AntigravityBridgeModal } from "@/components/study/AntigravityBridgeModal";
import { StudyStepModal } from "@/components/study/StudyStepModal";

const TOPIC_ICON_CYCLE = [
  "scale",
  "landmark",
  "calculator",
  "coins",
  "bar-chart-3",
  "briefcase",
  "file-spreadsheet",
  "building-2",
  "shield-check",
  "trending-up",
  "percent",
  "award",
];

export default function PlanWorkspacePage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const activePlan = useStudyStore((s) => s.activePlan);
  const progress = useStudyStore((s) => s.progress);
  const activeTab = useStudyStore((s) => s.activeTab);
  const sprintMode8020 = useStudyStore((s) => s.sprintMode8020);
  const activeTopicId = useStudyStore((s) => s.activeTopicId);
  const activeStepId = useStudyStore((s) => s.activeStepId);
  const isLoadingPlan = useStudyStore((s) => s.isLoadingPlan);
  const error = useStudyStore((s) => s.error);

  const loadPlan = useStudyStore((s) => s.loadPlan);
  const setActiveTab = useStudyStore((s) => s.setActiveTab);
  const toggleSprintMode8020 = useStudyStore((s) => s.toggleSprintMode8020);
  const openStep = useStudyStore((s) => s.openStep);
  const closeStep = useStudyStore((s) => s.closeStep);
  const dispatchProgressAction = useStudyStore((s) => s.dispatchProgressAction);
  const updatePlanMeta = useStudyStore((s) => s.updatePlanMeta);

  const [antigravityOpen, setAntigravityOpen] = useState(false);
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(null);
  const [reviewCards, setReviewCards] = useState<DueFlashcard[] | null>(null);
  const [activeMockExam, setActiveMockExam] = useState<MockExam | null>(null);

  useEffect(() => {
    if (slug) {
      void loadPlan(slug);
    }
  }, [slug, loadPlan]);

  const plan = activePlan && activePlan.slug === slug ? activePlan : null;

  const orderedTopics = useMemo(
    () => (plan ? [...plan.topics].sort((a, b) => a.order - b.order) : []),
    [plan]
  );

  const overallReadiness = useMemo(
    () => (plan && progress ? calculatePlanReadiness(plan, progress) : 0),
    [plan, progress]
  );

  const dueFlashcards = useMemo(
    () => (plan && progress ? getDueFlashcards(plan, progress) : []),
    [plan, progress]
  );

  const forecast = useMemo(
    () =>
      plan && progress
        ? calculateGradeForecast(plan, progress)
        : { projectedGrade: null, statusText: "", daysRemaining: null },
    [plan, progress]
  );

  const weakestTopic = useMemo(
    () => (plan && progress ? getWeakestTopicSummary(plan, progress) : null),
    [plan, progress]
  );

  const recommended = useMemo(
    () => (plan && progress ? getNextRecommendedStep(plan, progress) : null),
    [plan, progress]
  );

  const pathTopics: StudyPathTopicItem[] = useMemo(() => {
    if (!plan || !progress) return [];
    const currentTopicId = recommended?.topicId ?? orderedTopics[0]?.id ?? null;

    return orderedTopics.map((topic, idx) => {
      const readiness = calculateTopicReadiness(topic, progress);
      const allStepsDone =
        topic.steps.length > 0 &&
        topic.steps.every((st) => progress.completedStepIds.includes(st.id));

      const status: "active" | "completed" | "pending" = allStepsDone
        ? "completed"
        : topic.id === currentTopicId
          ? "active"
          : "pending";

      return {
        id: topic.id,
        order: topic.order,
        title: topic.title,
        subtitle: topic.description,
        iconName: TOPIC_ICON_CYCLE[idx % TOPIC_ICON_CYCLE.length],
        status,
        readinessPercent: readiness,
        steps: topic.steps.map((step) => ({
          id: step.id,
          type: step.type,
          title: step.title,
          estimatedMinutes: step.estimatedMinutes,
          completed: progress.completedStepIds.includes(step.id),
          isCurrent:
            recommended?.topicId === topic.id &&
            recommended?.step.id === step.id,
        })),
      };
    });
  }, [plan, progress, orderedTopics, recommended]);

  const wheelTopics = useMemo(
    () =>
      pathTopics.map((t) => ({
        id: t.id,
        order: t.order,
        title: t.title,
        readinessPercent: t.readinessPercent,
      })),
    [pathTopics]
  );

  const nextUpInfo: NextUpStepInfo | null = useMemo(() => {
    if (!recommended || !plan) return null;
    const topic = plan.topics.find((t) => t.id === recommended.topicId);
    return {
      topicId: recommended.topicId,
      topicOrder: topic?.order ?? 1,
      topicTitle: recommended.topicTitle,
      stepId: recommended.step.id,
      stepType: recommended.step.type,
      stepTitle: recommended.step.title,
      estimatedMinutes: recommended.step.estimatedMinutes,
    };
  }, [recommended, plan]);

  const gapsForGrid: KnowledgeGapView[] = useMemo(() => {
    if (!plan || !progress) return [];
    const topicMap = new Map(plan.topics.map((t) => [t.id, t.title]));
    return progress.knowledgeGaps.map((g) => ({
      id: g.id,
      topicId: g.topicId,
      topicTitle: topicMap.get(g.topicId) ?? g.conceptTag,
      concept: `${g.conceptTag}: ${g.prompt}`,
      source: g.userAnswer ? `Tu respuesta: ${g.userAnswer}` : undefined,
      resolved: g.resolved,
      createdAt: g.createdAt,
    }));
  }, [plan, progress]);

  const resolvedActiveStep: { topicId: string; step: StudyStep } | null =
    useMemo(() => {
      if (!plan || !activeTopicId || !activeStepId) return null;
      const topic = plan.topics.find((t) => t.id === activeTopicId);
      const step = topic?.steps.find((s) => s.id === activeStepId);
      if (!topic || !step) return null;
      return { topicId: topic.id, step };
    }, [plan, activeTopicId, activeStepId]);

  const bestMockScore = useMemo(() => {
    if (!progress || progress.mockAttempts.length === 0) return null;
    return Math.max(...progress.mockAttempts.map((a) => a.scoreOutOf10));
  }, [progress]);

  const handleExportJson = () => {
    if (!plan || !progress) return;
    const payload = {
      plan,
      progress,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.slug}-astra-local.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Plan y progreso exportados en JSON");
  };

  const handleJumpToTopic = (topicId: string) => {
    setFocusedTopicId(topicId);
    setActiveTab("path");
  };

  const handleStartReview = () => {
    if (dueFlashcards.length === 0) {
      toast.info("No tienes flashcards pendientes ahora mismo");
      return;
    }
    closeStep();
    setActiveMockExam(null);
    setReviewCards(dueFlashcards);
  };

  const handleStartMockExam = () => {
    if (!plan) return;
    const firstMock = plan.mockExams[0] ?? null;
    if (!firstMock) {
      toast.info("Este plan no incluye simulacros todavía");
      return;
    }
    closeStep();
    setReviewCards(null);
    setActiveMockExam(firstMock);
  };

  const handleCloseStudyModal = () => {
    closeStep();
    setReviewCards(null);
    setActiveMockExam(null);
  };

  if (isLoadingPlan && !plan) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] px-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#2B4EFF]" />
        <p className="mt-3 text-sm font-medium text-zinc-500">
          Cargando plan de estudio...
        </p>
      </div>
    );
  }

  if (error && !plan) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] px-4">
        <div className="apple-card flex max-w-md flex-col items-center p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h1 className="mt-4 text-lg font-bold text-[#141416]">
            No pudimos cargar este plan
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">{error}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#141416] px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a mis planes
          </Link>
        </div>
      </div>
    );
  }

  if (!plan || !progress) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-7 px-4 py-6 sm:px-6 lg:grid-cols-[310px_1fr] lg:px-8">
        {/* Left Sticky Sidebar */}
        <PlanSidebar
          subject={plan.subject}
          title={plan.title}
          readinessPercent={overallReadiness}
          examDate={plan.examDate ?? ""}
          targetGrade={plan.targetGrade}
          activeView={activeTab}
          sprintMode8020={sprintMode8020}
          sources={plan.sources.map((src) => ({
            id: src.id,
            name: src.title,
            pages: src.pages,
            type: src.type,
            priority: src.priority,
            chaptersToRead: src.chaptersToRead,
            whyRead: src.whyRead,
            url: src.url,
          }))}
          curatedResources={plan.curatedResources ?? []}
          onChangeView={setActiveTab}
          onToggleSprintMode8020={toggleSprintMode8020}
          onOpenResourceHunt={() => setAntigravityOpen(true)}
          onExportJson={handleExportJson}
          onUpdateMeta={(updates) => {
            void updatePlanMeta(plan.slug, {
              title: updates.title,
              examDate: updates.examDate || null,
              targetGrade: updates.targetGrade,
            });
          }}
        />

        {/* Right Main Column */}
        <main className="min-w-0">
          {activeTab === "path" ? (
            <StudyPathView
              topics={pathTopics}
              nextUp={nextUpInfo}
              focusedTopicId={focusedTopicId}
              sprintMode8020={sprintMode8020}
              onSelectStep={(topicId, stepId) => {
                setReviewCards(null);
                setActiveMockExam(null);
                openStep(topicId, stepId);
              }}
              onContinueNext={() => {
                if (!nextUpInfo) return;
                setReviewCards(null);
                setActiveMockExam(null);
                openStep(nextUpInfo.topicId, nextUpInfo.stepId);
              }}
              onOpenAntigravity={() => setAntigravityOpen(true)}
            />
          ) : (
            <div className="pb-12">
              <ReadinessWheel
                overallReadiness={overallReadiness}
                topics={wheelTopics}
                onJumpToTopic={handleJumpToTopic}
              />

              <ProgressBentoGrid
                planTitle={plan.title}
                subject={plan.subject}
                gaps={gapsForGrid}
                weakestTopicTitle={weakestTopic?.topicTitle ?? null}
                dueFlashcardsCount={dueFlashcards.length}
                projectedGrade={forecast.projectedGrade ?? 0}
                targetGrade={plan.targetGrade}
                daysRemaining={forecast.daysRemaining}
                mockExamCount={progress.mockAttempts.length}
                bestMockScore={bestMockScore}
                hasMockExams={plan.mockExams.length > 0}
                onResolveGap={(gapId) => {
                  void dispatchProgressAction({
                    action: "resolve_gap",
                    gapId,
                    resolved: true,
                  });
                }}
                onStartReview={handleStartReview}
                onStartMockExam={handleStartMockExam}
              />
            </div>
          )}
        </main>
      </div>

      {/* Antigravity Bridge Modal */}
      <AntigravityBridgeModal
        open={antigravityOpen}
        planSlug={plan.slug}
        planTitle={plan.title}
        subject={plan.subject}
        topics={orderedTopics.map((t) => ({
          id: t.id,
          order: t.order,
          title: t.title,
        }))}
        pendingGaps={gapsForGrid
          .filter((g) => !g.resolved)
          .map((g) => ({
            id: g.id,
            topicTitle: g.topicTitle,
            concept: g.concept,
          }))}
        onClose={() => setAntigravityOpen(false)}
      />

      {/* Interactive Learning Engines Modal (owned by ui-learners) */}
      <StudyStepModal
        plan={plan}
        progress={progress}
        activeStep={resolvedActiveStep}
        reviewCards={reviewCards}
        activeMockExam={activeMockExam}
        onClose={handleCloseStudyModal}
      />
    </div>
  );
}
