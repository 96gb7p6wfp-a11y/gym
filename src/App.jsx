import { keepRecoveryPoint } from './recovery-points';
import { pilot } from './pilot';
import { PilotTools } from './PilotTools';
import { backupAfterWorkout } from './folder-backup';
import { unusualEntry } from './workout-safety';
import { useWideLayout } from './useAdaptiveLayout';
import { TrainingPlanWorkspace } from './TrainingPlanWorkspace';
import { rebaseObjectChanges } from './profile-updates';
import { markSetInput, carryForwardAfterCompletion } from './set-autofill';
import { effectiveTrainingGuidance, effectiveMasterProgram } from './training-guidance';
import { compareWorkoutPrescriptions, getWorkoutPrescription, isGentleV9MatchPrimer } from './training-prescription';
import { WorkoutPrescriptionSummary } from './WorkoutPrescriptionSummary';
import { SetupRecovery } from './SetupRecovery';
import { TrainingGuidanceForm } from './TrainingGuidanceForm';
import { DayPrescriptionReset } from './DayPrescriptionReset';
import { resolveV10Base } from './volleyball-v10-plan';
import { selectV10Work, v10RecoveryAdvice } from './v10-recovery';
import { selectEliteWork } from './elite-program';
import { upgradeToV12, upgradeToV9, upgradeToV10 } from './master-program-upgrade';
import { getV9DraftDisposition } from './v9-upcoming-workouts';
import { SprintPerformance } from './SprintPerformance';
import { PreWorkoutCheck } from './PreWorkoutCheck';
import { coachSession, easeRemainingWork } from './adaptive-coach';
import { readPreparation, rememberPreparation } from './preparation-resume';
import { estimatedMinutes, fitWorkoutWindow, adaptStrengthDose, withPreWorkoutReadiness, preWorkoutReadinessStatus, preWorkoutRecovery, reduceUnprogrammedWorkout } from './pre-workout';
import { SundayMatchSchedule } from './SundayMatchSchedule';
import { getCalendarMatch, getCoachRecords, getDailyReadiness, getCoachReadinessStatus, getCoachPhase, migrateLegacyMatchSchedule, saveCalendarMatch, sundayForDate } from './coach-schedule';
import { resolveV9PlanningBase } from './volleyball-master-plan';
import { hasDeliberatePlannedLoad } from './workout-input-steps';
import { CompletedHistoryProjection, PreviousPerformanceIndex } from './history-cache';
import './personal-coach.css';
import './v16.css';
import { createNewProfile, createStarterPlan, DEFAULT_TRAINING_PREFERENCES, presentationMode } from './onboarding';
import { Onboarding } from './Onboarding';
import HistorySearch from './HistorySearch';
import { BackupReminder } from './DataSettings';
import { SupportPrivacy } from './SupportPrivacy';
import { berlinDate, calendarDayIndex } from "./calendar-date";
import { upgradeMasterProgram, restorePreviousMasterProgram, reviewMasterProgramUpgrade } from "./master-program-upgrade";
import { TrainingPlanStatus } from "./TrainingPlanStatus";
import { findSessionDraft, getPreparationStatus, putSessionDraft, resetDraftPreparation, resolveSessionDraft } from "./workout-drafts";
import { useRestAudio } from "./useRestAudio";
import { useRestDeadline } from "./useRestDeadline";
import { recordedExerciseChartValue } from "./exercise-chart";
import { initialSetDraft, changeDraftEquipment, nextSetIndex } from "./workout-reuse";
import { targetSetTransition } from "./set-completion";
import { readCompletionReceipt, saveCompletionReceipt, readRestOwner, saveRestOwner } from "./completion-receipt";
import { WORKOUT_CONTINUITY_KEY, getWorkoutContinuityOwner, readWorkoutContinuity, saveWorkoutContinuity, claimWorkoutContinuity, clearWorkoutContinuity } from './workout-continuity';
import { DEFAULT_REST_VOLUME } from "./rest-audio";
import { TimerSoundSettings } from "./TimerSoundSettings";
import { PwaUpdateControl } from "./PwaUpdateControl";
import { AppUpdateNotice } from "./AppUpdateNotice";
import { restAfterCompletedSet } from "./training-flow";
import { TrainingExposureFields } from "./TrainingExposureFields";
import './workout-flow.css';
import { MobilitySettings, MobilityTools, movementSafety } from './MobilityTools';
import { enabledMovements, markMovement, mobilityInfo, stabilityRoutine, v10Cooldown } from './v10-mobility';
import { Wind, Search, History, Pill, SlidersHorizontal, MessageSquareWarning } from "lucide-react";
import { exercisePerformanceIdentity, areComparableExercises } from "./performance-insights";
import { WorkoutCompletion } from "./WorkoutCompletion";
import { getQuickWarmup, getSessionPreparation } from "./session-preparation";
import './session-extras.css';
import { WeeklyPlanTools } from "./WeeklyPlanTools";
import { AppearanceSettings } from "./ThemeSettings";
import { useAppearance } from "./theme";
import { usePerformanceData } from "./usePerformanceData";
import { resetRecommendedPlan } from "./workout-customization";
import { findLibraryExercise } from "./exercise-library";
import { getSessionPurpose } from "./training-purpose";
import { TodayView } from "./TodayView";
import { FocusedWorkout } from "./FocusedWorkout";
import { ProgressOverview } from "./ProgressOverview";
import { ExerciseGuide } from './ExerciseGuideTrigger';
import { RemindersPanel } from "./RemindersPanel";
import { shortSessionName, workoutTitle } from "./presentation";
import { formatPreviousSet, previousPerformance } from "./previous-performance";
import { applyMasterReadiness, applyMasterClearance, applyTrainingGuidance, createVolleyballMasterPlan, getMasterProgramWeek, programmePhase, masterWeekStart, masterScheduledEvents, masterPlannedMinutes, resolveMasterProgramPlan, createRecommendedMasterPlan, isMasterReadinessRequired, masterJumpContacts } from './volleyball-master-plan';
import { PageHeader, SessionMarker, SessionLines, BottomNavigation, SegmentedControl, MenuRow } from "./components/design";
import { House, Ellipsis, UserRound, ArrowLeft, Upload, ShieldCheck } from "lucide-react";
import { DataSettings } from "./DataSettings";
import { ExtraActivities } from "./ExtraActivities";
import { ActivityHistory } from "./ActivityHistory";
import { DailyGuidance } from "./DailyGuidance";
import { ShortRoutine } from "./ShortRoutine";
import { AthleteSchedule } from './AthleteSchedule';
import { changedWeek, courtAt, dayChange, nearMatch, moveDate, schoolWeek, arrangeAthleteWeek, calendarMinutes, initialCalendar } from './athlete-calendar';
import { TrainingSchedule } from "./TrainingSchedule";
import { WeeklyPerformance } from "./WeeklyPerformance";
import { DecimalWeightInput } from "./DecimalWeightInput";
import { isValidWorkoutWeight } from "./workout-weight";
import { applyTimedSetAction, recordedTimedSetSeconds } from "./timed-sets";
import { estimateActivity } from "./activities";
import { requestLocal, requestLocalSync, STORAGE_KEY } from "./storage";
import { adjustRestDeadline } from './rest-deadline';
import * as React from "react";
import { toast, Toaster } from "sonner";
import { Timer } from "lucide-react";
import { Dumbbell } from "lucide-react";
import { RotateCcwClock } from "lucide-react";
import { ChartColumn } from "lucide-react";
import { Utensils } from "lucide-react";
import { ListChecks } from "lucide-react";
import { Settings2 } from "lucide-react";
import * as ReactJSX from "react/jsx-runtime";
import { CheckCheck } from "lucide-react";
import { ChevronLeft } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { Check } from "lucide-react";
import { Clock3 } from "lucide-react";
import { Play } from "lucide-react";
import { Pause } from "lucide-react";
import { Pencil } from "lucide-react";
import { Zap } from "lucide-react";
import { Flame } from "lucide-react";
import { Plus } from "lucide-react";
import { X } from "lucide-react";
import { Activity } from "lucide-react";
import { Leaf } from "lucide-react";
import {
  DEFAULT_PROFILE,
  EXERCISE_LIBRARY,
  ProfileSchema,
  ExerciseSchema,
  SessionSchema,
  WEEKDAYS,
  addDays,
  bestMeasurement,
  completedSets,
  createSession,
  dateKey,
  elapsedTime,
  estimatedCalories,
  formatDate,
  formatDuration,
  formatElapsedTime,
  getCalories,
  measurementLabel,
  previousExercise,
  sessionDuration,
  startOfWeek,
  stopSessionTimers,
  topSet,
} from "./domain";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./components/ui";

// Load infrequent screens and the chart engine when opened. The service worker
// still precaches every generated chunk for first-use offline navigation.
function deferredScreen(loader, label) {
  const Screen = React.lazy(loader);
  return function DeferredScreen(props) {
    return <React.Suspense fallback={<p className="small-note screen-loading" role="status">{label}</p>}><Screen {...props} /></React.Suspense>;
  };
}
// A lazy component rendered with open={false} would still load its chunk.
// Keep closed, root-mounted sheets out of startup without creating new state.
function deferredDialog(loader, label) {
  const Screen = deferredScreen(loader, label);
  return function DeferredDialog(props) {
    return props.open ? <Screen {...props} /> : null;
  };
}
const SettingsExperience = deferredScreen(() => import('./SettingsExperience').then(module => ({ default: module.SettingsExperience })), 'Loading preferences…');
const V10ProgramUpgrade = deferredDialog(() => import('./V10Program').then(module => ({ default: module.V10ProgramUpgrade })), 'Loading programme…');
const V10Settings = deferredScreen(() => import('./V10Program').then(module => ({ default: module.V10Settings })), 'Loading programme…');
const V9ProgramUpgrade = deferredDialog(() => import('./V9ProgramUpgrade').then(module => ({ default: module.V9ProgramUpgrade })), 'Loading training plan…');
const WorkoutPlanPreview = deferredDialog(() => import('./WorkoutPlanPreview').then(module => ({ default: module.WorkoutPlanPreview })), 'Loading workout…');
const WarmupFlow = deferredDialog(() => import('./WarmupFlow').then(module => ({ default: module.WarmupFlow })), 'Loading preparation…');
const WorkoutBuilder = deferredDialog(() => import('./WorkoutBuilder').then(module => ({ default: module.WorkoutBuilder })), 'Loading workout builder…');
const WorkoutCustomizer = deferredScreen(() => import('./WorkoutCustomizer').then(module => ({ default: module.WorkoutCustomizer })), 'Loading session controls…');
const WorkoutPreview = deferredScreen(() => import('./WorkoutPreview').then(module => ({ default: module.WorkoutPreview })), 'Loading exercises…');
const ExerciseLibrarySheet = deferredDialog(() => import('./ExerciseLibrarySheet').then(module => ({ default: module.ExerciseLibrarySheet })), 'Loading exercise library…');
const VolleyballMasterProgram = deferredScreen(() => import('./VolleyballMasterProgram').then(module => ({ default: module.VolleyballMasterProgram })), 'Loading program settings…');
const MasterProgramReadiness = deferredScreen(() => import('./VolleyballMasterProgram').then(module => ({ default: module.MasterProgramReadiness })), 'Loading training options…');
const ProgressJumpEntry = deferredScreen(() => import('./PerformanceDetails').then(module => ({ default: module.JumpEntrySheet })), 'Opening jump log…');
const PerformanceDetails = deferredScreen(() => import('./PerformanceDetails').then(module => ({ default: module.PerformanceDetails })), 'Loading performance…');
const WeeklyReport = deferredScreen(() => import('./WeeklyReport').then(module => ({ default: module.WeeklyReport })), 'Loading report…');
const ActivityImport = deferredScreen(() => import('./ActivityImport').then(module => ({ default: module.ActivityImport })), 'Loading import…');
const NutritionView = deferredScreen(() => import('./NutritionView').then(module => ({ default: module.NutritionView })), 'Loading nutrition…');
const TrainingJourney = deferredScreen(() => import('./TrainingJourney'), 'Loading your journey…');
const StrengthChart = deferredScreen(() => import('./StrengthChart'), 'Loading chart…');

async function requestTracker(payload) {
  return requestLocal("/api/tracker", payload);
}
function GymApp({
  initialDate = berlinDate(),
  initialNow = Date.now(),
} = {}) {
  const wideLayout = useWideLayout();
  let [profile, setProfile] = React.useState(createNewProfile);
  const profileRef = React.useRef(profile);
  const profileSaveQueue = React.useRef(Promise.resolve());
  const pendingProfileSaves = React.useRef(0);
  const masterSettings = React.useMemo(() => effectiveMasterProgram(profile), [profile.masterProgram, profile.trainingGuidance]);
  const trainingGuidance = effectiveTrainingGuidance(profile);
  const athleteMode = presentationMode(profile) === `athlete`;
  const establishedProfile = !profile.onboarding || profile.onboarding.installation === `existing`;
  const [preferencesOpen, setPreferencesOpen] = React.useState(false);
  const [supportOpen, setSupportOpen] = React.useState(false);
  let [sessions, setSessions] = React.useState([]);
  let [activityRecords, setActivityRecords] = React.useState([]);
  let [reportNutrition, setReportNutrition] = React.useState(undefined);
  let [reportNutritionError, setReportNutritionError] = React.useState(``);
  let [loaded, setLoaded] = React.useState(!1);
  useAppearance(loaded ? (profile.appearance ?? 'system') : undefined);
  const performance = usePerformanceData(loaded);
  const [repeatDay, setRepeatDay] = React.useState(null);
  const [directSwap, setDirectSwap] = React.useState(null);
  const [exerciseActionKey, setExerciseActionKey] = React.useState(null);
  const [customBuilder, setCustomBuilder] = React.useState(null);
  const [resetPlanOpen, setResetPlanOpen] = React.useState(false);
  const [dayResetContext, setDayResetContext] = React.useState(null);
  const [programUpgradeOpen, setProgramUpgradeOpen] = React.useState(false);
  const [v9UpgradeOpen, setV9UpgradeOpen] = React.useState(false);
  const [v10Review, setV10Review] = React.useState(null);
  const v10 = masterSettings?.revision === '10';
  const elite = !!masterSettings?.eliteV12;
  const adaptivePlan = elite || !!masterSettings?.adaptiveV11;
  const dateSchedule = v10 || masterSettings?.revision === '9';
  const v9ReviewVersion = React.useRef(null);
  const [workoutChooserOpen, setWorkoutChooserOpen] = React.useState(false);
  const [jumpEntryOpen, setJumpEntryOpen] = React.useState(false);
  const [performanceAction, setPerformanceAction] = React.useState(undefined);
  const [completedCelebrationId, setCompletedCelebrationId] = React.useState(null);
  let [saving, setSaving] = React.useState(!1);
  let [loadError, setLoadError] = React.useState(``);
  const [previewContext, setPreviewContext] = React.useState(null);
  const [todayActivitiesOpen, setTodayActivitiesOpen] = React.useState(false);
  const [paused, setPaused] = React.useState(readPreparation);
  const [warmupContext, setWarmupContext] = React.useState(null);
  const [preWorkoutContext, setPreWorkoutContext] = React.useState(null);
  const checkingWorkoutRef = React.useRef(false);
  const [protectedPreparation, setProtectedPreparation] = React.useState(null);
  const startingMainRef = React.useRef(false);
  const [stretchContext, setStretchContext] = React.useState(null);
  let [tab, setTabState] = React.useState(`today`);
  let [progressView, setProgressView] = React.useState(`overview`);
  const [progressMetric, setProgressMetric] = React.useState(undefined);
  const [progressReturn, setProgressReturn] = React.useState(null);
  let [progressReportWeek, setProgressReportWeek] = React.useState(() => dateKey(startOfWeek(new Date(`${initialDate}T12:00:00`))));
  let [moreView, setMoreView] = React.useState(`menu`);
  const setTab = React.useCallback((next) => {
    if (next === `nutrition`) { setMoreView(`nutrition`); setTabState(`more`); }
    else setTabState(next);
  }, []);
  React.useEffect(() => { window.scrollTo({ top: 0, behavior: `instant` }); }, [tab, moreView, progressView]);
  let [routineDate, setRoutineDate] = React.useState(initialDate);
  let [nutritionAction, setNutritionAction] = React.useState(null);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  let [importOpen, setImportOpen] = React.useState(false);
  let [weekStart, setWeekStart] = React.useState(() =>
    startOfWeek(new Date(`${initialDate}T12:00:00`)),
  );
  let [selectedDay, setSelectedDay] = React.useState(
    () => (new Date(`${initialDate}T12:00:00`).getDay() + 6) % 7,
  );
  let [now, setNow] = React.useState(initialNow);
  const today = berlinDate(now);
  let [restEndsAt, setRestDeadline] = useRestDeadline();
  const restDeadlineRef = React.useRef(restEndsAt); restDeadlineRef.current = restEndsAt;
  const continuityOwner = React.useRef(null);
  if (!continuityOwner.current) { try { continuityOwner.current = getWorkoutContinuityOwner(window.sessionStorage); } catch { /* Optional tab identity. */ } }
  const [savedWorkoutControls, setSavedWorkoutControls] = React.useState(null);
  const [restFinished, setRestFinished] = React.useState(null);
  React.useEffect(() => {
    if (!restFinished || restFinished.hidden || restFinished.skipped || restFinished.awaitingSound || restFinished.needsAudioTap) return;
    // Hide only the visual receipt. Keep the resolved owner for completion
    // intent and never dismiss a notice while its control has keyboard focus.
    const hide = window.setTimeout(() => {
      if (!document.activeElement?.closest('.rest-finished') && document.visibilityState === 'visible')
        setRestFinished(previous => previous === restFinished ? { ...previous, hidden: true } : previous);
    }, 7500);
    return () => window.clearTimeout(hide);
  }, [restFinished]);
  const restOwner = React.useRef(readRestOwner());
  const consumedCompletionIntents = React.useRef(new Set());
  const lastSetReceipt = React.useRef(null);
  const receiptLoaded = React.useRef(false);
  if (!receiptLoaded.current) { lastSetReceipt.current = readCompletionReceipt(); receiptLoaded.current = true; }
  function persistWorkoutControls() {
    try {
      if (continuityOwner.current) saveWorkoutContinuity(window.localStorage, {
        ownerId: continuityOwner.current, deadline: restDeadlineRef.current,
        restOwner: restOwner.current, receipt: lastSetReceipt.current,
      });
    } catch { /* Optional controls never block authoritative workout saving. */ }
  }
  function setRestEndsAt(deadline, owner = restOwner.current) {
    restOwner.current = deadline === null ? null : owner; saveRestOwner(restOwner.current);
    setNow(Date.now());
    restDeadlineRef.current = deadline; setRestFinished(null); setRestDeadline(deadline);
    persistWorkoutControls();
  }
  function adjustRestBy(seconds) {
    void restAudio.unlock();
    setRestEndsAt(adjustRestDeadline(restDeadlineRef.current, seconds));
  }
  function resumeWorkoutControls() {
    try {
      if (!continuityOwner.current) return;
      const record = claimWorkoutContinuity(window.localStorage, continuityOwner.current);
      if (!record) { setSavedWorkoutControls(null); return; }
      lastSetReceipt.current = record.receipt; saveCompletionReceipt(record.receipt);
      setRestEndsAt(record.deadline, record.restOwner);
      setSavedWorkoutControls(null);
    } catch { toast('Your workout remains saved. The previous rest controls could not be restored.'); }
  }
  let [restSeconds, setRestSeconds] = React.useState(90);
  // Only an expired or deliberately skipped rest releases the next set.
  // Clearing a timer during Undo, restore or ownership transfer does not.
  function finishRest(result = null, deadline = restDeadlineRef.current) {
    if (deadline !== restDeadlineRef.current) return;
    const owner = restOwner.current;
    setRestEndsAt(null);
    setRestFinished({ owner, skipped: !result, resumed: result?.resumed,
      needsAudioTap: result && !result.resumed && profile.timerSoundEnabled !== false && !result.audible });
  }
  const restAudio = useRestAudio({ enabled: profile.timerSoundEnabled !== false, volume: profile.timerSoundVolume ?? DEFAULT_REST_VOLUME, endsAt: restEndsAt,
    onElapsed: deadline => {
      if (deadline === restDeadlineRef.current && restOwner.current) {
        setRestFinished({ owner: restOwner.current, awaitingSound: true });
      }
    },
    onComplete: finishRest });
  const reviewWorkout = React.useRef(null);
  let [finishOpen, setFinishOpen] = React.useState(!1);
  let [finishMinutes, setFinishMinutes] = React.useState(``);
  let [watchCalories, setWatchCalories] = React.useState(``);
  let [finishSaving, setFinishSaving] = React.useState(!1);
  const finishingWorkoutRef = React.useRef(false);
  const [finishError, setFinishError] = React.useState('');
  let [discardOpen, setDiscardOpen] = React.useState(!1);
  let [settingsOpen, setSettingsOpen] = React.useState(!1);
  const [settingsSection, setSettingsSection] = React.useState(null);
  const [guidanceOpen, setGuidanceOpen] = React.useState(false);
  const [guidanceDirty, setGuidanceDirty] = React.useState(false);
  const [recoveryOpen, setRecoveryOpen] = React.useState(false);
  let [settingsDraft, setSettingsDraft] = React.useState({
    bodyWeight: DEFAULT_PROFILE.bodyWeight,
    restSeconds: 90,
  });
  let [installOpen, setInstallOpen] = React.useState(!1);
  let [editingDay, setEditingDay] = React.useState(null);
  let [planDraft, setPlanDraft] = React.useState(null);
  let [extraSessionVisible, setExtraSessionVisible] = React.useState(!1);
  let [editingExtraSession, setEditingExtraSession] = React.useState(!1);
  let [profileSaving, setProfileSaving] = React.useState(!1);
  let [selectedHistory, setSelectedHistory] = React.useState(null);
  let [deleteCandidate, setDeleteCandidate] = React.useState(null);
  let [mutatingRecordId, setMutatingRecordId] = React.useState(null);
  let [recentlyDeletedOpen, setRecentlyDeletedOpen] = React.useState(!1);
  let [editingHistoryId, setEditingHistoryId] = React.useState(null);
  const editingIdRef = React.useRef(editingHistoryId); editingIdRef.current = editingHistoryId;
  let [progressExerciseKey, setProgressExerciseKey] =
    React.useState(`chest-press`);
  let sessionsRef = React.useRef([]);
  let sessionVersionsRef = React.useRef(new Map());
  let profileVersionRef = React.useRef(0);
  let pendingWritesRef = React.useRef(new Map());
  let activeWriteRef = React.useRef(null);
  let saveTimeoutRef = React.useRef(null);
  let writeFailedRef = React.useRef(!1);
  let mountedRef = React.useRef(!0);
  let recordMutationRef = React.useRef(!1);
  async function loadWorkouts() {
    setLoadError(``);
    try {
      let e = await requestTracker();
      let t = ProfileSchema.parse(e.profile);
      let n = e.sessions.map(
        (e) => (
          sessionVersionsRef.current.set(e.session.id, e.version),
          SessionSchema.parse(e.session)
        ),
      );
      setProfile(t);
      profileRef.current = t;
      profileVersionRef.current = e.profileVersion;
      setSessions(n);
      setActivityRecords(e.activities ?? []);
      sessionsRef.current = n;
      setLoaded(!0);
      let i = n.find((e) => e.status === `active`);
      const stillCompleted = target => target && i?.id === target.sessionId
        && i.exercises.some(exercise => exercise.key === target.exerciseKey
          && exercise.logs.some(log => log.id === target.setId && log.done));
      if (restOwner.current && !stillCompleted(restOwner.current)) {
        restOwner.current = null; saveRestOwner(null);
        restDeadlineRef.current = null; setRestDeadline(null);
      }
      if (lastSetReceipt.current && !stillCompleted(lastSetReceipt.current)) {
        lastSetReceipt.current = null; saveCompletionReceipt(null);
      }
      i &&
        (setSelectedDay(i.day),
        setWeekStart(startOfWeek(new Date(`${i.date}T12:00:00`))));
      setRestSeconds(t.restSeconds);
      try {
        const controls = readWorkoutContinuity(window.localStorage);
        const raw = JSON.parse(window.localStorage.getItem(WORKOUT_CONTINUITY_KEY) ?? 'null');
        if (raw?.ownerId === continuityOwner.current && !controls) {
          // Owned controls from before a restore cannot attach to coincidentally
          // matching session IDs. Pre-feature tab-only timers have no record.
          restOwner.current = null; saveRestOwner(null);
          lastSetReceipt.current = null; saveCompletionReceipt(null);
          restDeadlineRef.current = null; setRestDeadline(null);
        }
        setSavedWorkoutControls(i && controls?.sessionId === i.id && restDeadlineRef.current === null && !lastSetReceipt.current ? controls : null);
      } catch { /* Saved workouts do not depend on auxiliary timer recovery. */ }
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : `Your workouts couldn’t load.`,
      );
    }
  }
  function flushPendingWritesNow() {
    if (saveTimeoutRef.current) { clearTimeout(saveTimeoutRef.current); saveTimeoutRef.current = null; }
    if (activeWriteRef.current) return false;
    if (!pendingWritesRef.current.size) {
      if (!writeFailedRef.current && mountedRef.current) setLoadError('');
      return !writeFailedRef.current;
    }
    activeWriteRef.current = true; setSaving(true); writeFailedRef.current = false;
    try {
      for (; pendingWritesRef.current.size;) {
        const [id, session] = pendingWritesRef.current.entries().next().value;
        pendingWritesRef.current.delete(id);
        try {
          const result = requestLocalSync('/api/tracker', { action: 'session', session,
            expectedVersion: sessionVersionsRef.current.get(id) ?? 0 });
          sessionVersionsRef.current.set(id, result.version);
          persistWorkoutControls();
        } catch (error) {
          if (!pendingWritesRef.current.has(id)) pendingWritesRef.current.set(id, session);
          writeFailedRef.current = true;
          if (mountedRef.current) setLoadError(error instanceof Error ? error.message : 'Your workout could not save.');
          return false;
        }
      }
      if (mountedRef.current) setLoadError('');
      return true;
    } finally { activeWriteRef.current = null; if (mountedRef.current) setSaving(false); }
  }
  async function flushPendingWrites() { return flushPendingWritesNow(); }
  async function flushAllWrites() { await profileSaveQueue.current; return flushPendingWrites(); }
  async function replaceLocalData(replace, { preserveRest = false } = {}) {
    await profileSaveQueue.current;
    if (!(await flushPendingWrites())) throw new Error('Your workout could not save. Retry saving before replacing local data.');
    // A confirmed restore/reset must not be overwritten by the unload flush.
    const queued = new Map(pendingWritesRef.current);
    pendingWritesRef.current.clear();
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    try {
      replace();
      try { if (continuityOwner.current) clearWorkoutContinuity(window.localStorage, continuityOwner.current); } catch { /* Optional metadata. */ }
      if (!preserveRest) setRestEndsAt(null);
      window.location.reload();
    } catch (error) {
      for (const [id, session] of queued) pendingWritesRef.current.set(id, session);
      if (queued.size) saveTimeoutRef.current = setTimeout(() => void flushPendingWrites(), 450);
      throw error;
    }
  }
  function queueSession(e, t = !1) {
    sessionsRef.current = [
      e,
      ...sessionsRef.current.filter((t) => t.id !== e.id),
    ];
    setSessions(sessionsRef.current);
    pendingWritesRef.current.set(e.id, e);
    setSaving(!0);
    saveTimeoutRef.current && clearTimeout(saveTimeoutRef.current);
    t
      ? flushPendingWrites()
      : (saveTimeoutRef.current = setTimeout(
          () => void flushPendingWrites(),
          450,
        ));
  }
  let activeSession = sessions.find((e) => e.status === `active`);
  let viewingSession = editingHistoryId
    ? sessions.find((e) => e.id === editingHistoryId)
    : activeSession;
  let selectedDate = dateKey(addDays(weekStart, selectedDay));
  function profileForPlanDate(date, sourceProfile = profile) {
    const active = sourceProfile.masterProgram;
    const effectiveDate = active?.revision === '10' ? active.v10EffectiveDate : active?.revision === '9' ? active.v9EffectiveDate : undefined;
    if (!effectiveDate || date >= effectiveDate || !sourceProfile.masterProgramBackup) return sourceProfile;
    const archived = sourceProfile.masterProgramBackup;
    return { ...sourceProfile, plan: archived.plan, masterProgram: archived.masterProgram,
      preMasterPlan: archived.preMasterPlan, masterMatchWeekend: archived.masterMatchWeekend,
      // A historical prescription is not permission to restore older medical flags.
      trainingGuidance: effectiveTrainingGuidance(sourceProfile) };
  }
  function planForDate(date, sourceProfile = profile) {
    const datedProfile = profileForPlanDate(date, sourceProfile);
    const guidance = effectiveTrainingGuidance(datedProfile);
    const settings = effectiveMasterProgram(datedProfile);
    const applyGuidance = week => week.map(day => ({ ...applyTrainingGuidance(day, guidance),
      ...(day.extraSession ? { extraSession: applyTrainingGuidance(day.extraSession, guidance) } : {}) }));
    if (!settings) return applyGuidance(datedProfile.plan);
    if (date < settings.startDate) return applyGuidance(datedProfile.preMasterPlan ?? datedProfile.plan);
    return resolveMasterProgramPlan(datedProfile.plan, settings, date, datedProfile.masterMatchWeekend);
  }
  let scheduledPlan = React.useMemo(() => planForDate(selectedDate), [profile.plan, masterSettings, profile.trainingGuidance, profile.preMasterPlan, profile.masterMatchWeekend, selectedDate]);
  let currentWeekPlan = React.useMemo(() => planForDate(today), [profile.plan, masterSettings, profile.trainingGuidance, profile.preMasterPlan, profile.masterMatchWeekend, today]);
  let masterWeek = profile.masterProgram && getMasterProgramWeek(profile.masterProgram.startDate, selectedDate);
  let selectedMasterMatch = dateSchedule ? getCalendarMatch(masterSettings, sundayForDate(selectedDate)).scheduled
    : !!masterWeek && profile.masterProgram.matchWeeks.includes(masterWeek);
  const editableWeekPlan = v10 ? resolveV10Base(profile.plan, masterSettings, selectedDate, profile.masterMatchWeekend)
    : selectedMasterMatch ? [...profile.plan.slice(0, 5), ...(profile.masterMatchWeekend ?? createRecommendedMasterPlan(profile.masterProgram, true).slice(5))] : profile.plan;
  let dayEvents = masterScheduledEvents(profile.masterProgram, selectedDate);
  // A date and slot travel with every plan action. Neither browsing Train nor
  // midnight can retarget an open preview, preparation, or active session.
  function workoutForDate(date, requestedSlot = 'main', ignoreDraft = false, sourceProfile = profile) {
    const datedProfile = profileForPlanDate(date, sourceProfile);
    const settings = effectiveMasterProgram(datedProfile);
    const guidance = effectiveTrainingGuidance(datedProfile);
    const day = calendarDayIndex(date);
    const week = sourceProfile !== profile ? planForDate(date, sourceProfile) : date === selectedDate ? scheduledPlan : date === today ? currentWeekPlan : planForDate(date);
    const slot = requestedSlot === 'extra' && week[day].extraSession ? 'extra' : 'main';
    const recommended = slot === 'extra' ? week[day].extraSession : week[day];
    const savedDraft = ignoreDraft ? undefined : findSessionDraft(sourceProfile.sessionDrafts, date, slot);
    const masterWeek = settings && getMasterProgramWeek(settings.startDate, date);
    // Competition remains the primary Sunday recommendation. A personal gym
    // draft stays stored, but must not displace or duplicate the match.
    const matchPriority = settings?.revision === '13.1' && slot === 'main' && day === 6
      && masterWeek && settings.matchWeeks.includes(masterWeek);
    const v9Active = settings?.revision === '9' && date >= settings.startDate && date >= (settings.v9EffectiveDate ?? settings.startDate);
    const v9Draft = v9Active ? getV9DraftDisposition(savedDraft, recommended, { coach: date >= today }) : undefined;
    const v10Active = settings?.revision === '10';
    const change = dayChange(settings?.athleteCalendar, date);
    const constrained = settings?.eliteV12 && (nearMatch(settings.athleteCalendar, date) || change?.kind === 'match' || change?.kind === 'practice' ||
      (change && recommended.programSessionId === 'v10-recovery'));
    const protectedDraft = !!(savedDraft && constrained) || !!(savedDraft && (v10Active
      ? savedDraft.plan.programRevision !== '10' || savedDraft.plan.programSessionId !== recommended.programSessionId
      : savedDraft.plan.programRevision === '10'))
      || !!(matchPriority && savedDraft && savedDraft.plan.kind !== 'sport')
      || !!(v9Draft && ['review-needed', 'schedule-conflict'].includes(v9Draft.kind))
      || !!(savedDraft?.plan.programRevision === '9' && settings?.revision !== '9');
    const draft = protectedDraft ? undefined : savedDraft;
    const readiness = v9Active || v10Active ? getCoachReadinessStatus(settings, date)
      : masterWeek ? settings.readiness?.find(row => row.date === date)?.status : undefined;
    const resolved = resolveSessionDraft(draft, recommended);
    const currentPrescription = draft && (masterWeek || v9Active || v10Active) && ['13.1', '9', '10'].includes(settings?.revision)
      ? { ...resolved, programRevision: settings.revision } : resolved;
    const adapted = draft && draft.customized !== false && (draft.readiness !== readiness || draft.plan.programRevision !== currentPrescription.programRevision)
      ? applyMasterReadiness(currentPrescription, readiness) : currentPrescription;
    const plan = draft && draft.customized !== false && (masterWeek || v9Active || v10Active) && ['13.1', '9', '10'].includes(settings?.revision)
      ? applyMasterClearance({ ...adapted, programRevision: settings.revision }, settings.clearance)
      : draft && draft.customized !== false ? applyTrainingGuidance(adapted, guidance) : adapted;
    const warmupIsCurrent = draft && (draft.customized !== false || resolved !== recommended) && draft.readiness === readiness;
    return { date, day, slot, plan, draft, savedDraft, masterWeek, warmupIsCurrent, protectedDraft, v9Draft, readiness };
  }
  const preflightPlan = preWorkoutContext && (preWorkoutContext.plan ?? workoutForDate(preWorkoutContext.date, preWorkoutContext.slot).plan);
  const selectedContext = workoutForDate(selectedDate, extraSessionVisible ? 'extra' : 'main');
  const { plan: selectedPlan, slot: selectedSlot } = selectedContext;
  function timedContext(context) {
    const calendar = effectiveMasterProgram(profileForPlanDate(context.date))?.athleteCalendar;
    const plan = fitWorkoutWindow(context.plan, calendarMinutes(calendar, context.day, context.date));
    return plan === context.plan ? context : { ...context, plan };
  }
  const todayContext = timedContext(workoutForDate(today));
  const todayMasterWeek = todayContext.masterWeek;
  const programOffer = athleteMode && loaded && !loadError && !profile.masterProgram ? 'Volleyball strength & jump'
    : !v10 && athleteMode && loaded && !loadError && profile.masterProgram?.revision !== '9'
    ? 'Volleyball Performance Plan V9 is available' : athleteMode && loaded && profile.masterProgram?.revision === '13.1' && today < profile.masterProgram.startDate
      ? `V13.1 starts ${formatDate(profile.masterProgram.startDate, true)}` : null;
  const masterBlockComplete = !!profile.masterProgram && !todayMasterWeek && today >= profile.masterProgram.startDate;
  const previewBase = previewContext ? workoutForDate(previewContext.date, previewContext.slot) : selectedContext;
  const previewWorkout = resumable(previewBase) ? { ...previewBase, plan: paused.draft.plan } : timedContext(previewBase);
  const resetWorkout = dayResetContext ? workoutForDate(dayResetContext.date, dayResetContext.slot) : null;
  const resetWeeklyWorkout = dayResetContext ? workoutForDate(dayResetContext.date, dayResetContext.slot, true) : null;
  const preparationDraft = warmupContext && (warmupContext.protectedDraft || warmupContext.transient ? protectedPreparation
    : findSessionDraft(profile.sessionDrafts, warmupContext.date, warmupContext.slot));
  const warmupPlan = preparationDraft?.plan ?? (warmupContext ? workoutForDate(warmupContext.date, warmupContext.slot).plan : selectedPlan);
  const gateWarmupItems = preparationFor(warmupPlan, 'warmup', profile.mobilityPreferences);
  const completedHistory = React.useRef(new CompletedHistoryProjection());
  const completedSessions = completedHistory.current.derive(sessions);
  // Build the lookup only when an exercise actually requests its history. Today
  // must not index every recorded set just to show the next training action.
  const previousLookup = React.useMemo(() => ({ history: completedSessions, index: null }), [completedSessions]);
  const recentExercises = React.useMemo(() => completedSessions.filter(session => session.deletedAt == null)
    .slice(0, 8).flatMap(session => session.exercises.filter(exercise => !exercise.preparationOnly)), [completedSessions]);
  const deletedSessions = React.useMemo(() => sessions
    .filter((e) => e.status === `deleted`)
    .sort((e, t) => (t.deletedAt ?? 0) - (e.deletedAt ?? 0)), [sessions]);
  let dayCompletedSession = completedSessions.find(
    (e) => e.date === selectedDate,
  );
  const todayCompletedSession = completedSessions.find(session => session.date === today);
  function prescriptionFor(context, snapshot) {
    const historical = profileForPlanDate(context.date) !== profile ? profile.masterProgramBackup : undefined;
    const prescriptionSettings = historical ? effectiveMasterProgram({ masterProgram: historical.masterProgram, trainingGuidance }) : masterSettings;
    let week = historical?.plan ?? profile.plan;
    if (prescriptionSettings && context.date < prescriptionSettings.startDate) week = historical?.preMasterPlan ?? profile.preMasterPlan ?? week;
    let base = week[context.day];
    if (prescriptionSettings && context.masterWeek && prescriptionSettings.matchWeeks.includes(context.masterWeek) && context.day >= 5) {
      base = (historical?.masterMatchWeekend ?? profile.masterMatchWeekend ?? createRecommendedMasterPlan(prescriptionSettings, true).slice(5))[context.day - 5];
    }
    if (prescriptionSettings?.revision === '13.1' && context.day === 6 && context.masterWeek
      && !prescriptionSettings.matchWeeks.includes(context.masterWeek)
      && prescriptionSettings.rescheduledLowerDates?.includes(dateKey(addDays(new Date(`${context.date}T12:00:00`), -1)))) base = profile.plan[5];
    if (context.slot === 'extra') base = base.extraSession ?? base;
    if (dateSchedule && prescriptionSettings?.revision === context.plan.programRevision) base = programmeBaseFor(context) ?? base;
    const prescription = getWorkoutPrescription({
      plan: snapshot ? { ...snapshot, exercises: snapshot.exercises.map(exercise => ({ ...exercise, sets: exercise.logs.length })) } : context.plan,
      originalPlan: snapshot ? undefined : base, settings: prescriptionSettings, guidance: trainingGuidance,
      date: snapshot?.date ?? context.date,
      source: snapshot ? 'snapshot' : context.draft && context.draft.customized !== false ? 'today-edit' : 'weekly',
    });
    if (!snapshot && context.plan.kind === 'strength' && (resumable(context) || prescriptionSettings?.eliteV12 && (prescription.changes.length || prescriptionSettings.athleteCalendar))) {
      return { ...prescription, duration: 'About ' + estimatedMinutes(context.plan) + ' min', durationEstimated: true,
        durationDetail: 'Includes preparation, prescribed rest and transitions. Allow extra time for equipment queues.' };
    }
    return prescription;
  }
  function programmeBaseFor(context) {
    if (!dateSchedule || context.plan.programRevision !== masterSettings.revision) return undefined;
    const resolveBase = v10 ? resolveV10Base : resolveV9PlanningBase;
    const week = resolveBase(profile.plan, masterSettings, context.date, profile.masterMatchWeekend);
    return context.slot === 'extra' ? week[context.day].extraSession ?? week[context.day] : week[context.day];
  }
  function programmeSourceInfo(context) {
    if (context.plan.programRevision === '10') return context.protectedDraft ? 'The date edit stays saved. The current match schedule takes priority.' : context.draft?.customized ? 'Edited for this date' : elite ? 'Base plan · V12' : masterSettings?.adaptiveV11 ? 'Base plan · V11' : 'Base plan · V10';
    if (context.protectedDraft && context.savedDraft?.plan.programRevision === '9' && context.plan.programRevision !== '9') return 'A saved V9 date edit is kept for recovery. Your restored training program is used for this date.';
    if (context.plan.programRevision !== '9') return undefined;
    const base = programmeBaseFor(context);
    return `${context.draft?.customized !== false && context.draft ? 'Custom workout for this date' : context.plan.customizedForProgram === '9' ? 'Custom weekly workout · base plan: V9' : `Base plan: V9 ${base?.name ?? 'saved weekly plan'}`}${context.protectedDraft ? ` · ${context.v9Draft?.reason ?? 'Saved edit requires review.'}` : ''}`;
  }
  function resumable(context) {
    return paused && paused.version === profileVersionRef.current && paused.context.date === context.date
      && paused.context.slot === context.slot && !activeSession ? paused.draft.plan : null;
  }
  function keepPreparation(context, draft) {
    if (!context.transient || context.templateWorkout || context.customWorkout) return;
    const value = { version: profileVersionRef.current, context, draft };
    setPaused(value);
    if (!rememberPreparation(value)) toast('Keep this tab open. This warm-up could not be saved for reload.');
  }
  function resetPreparation() { rememberPreparation(null); setPaused(null); }
  const todayPaused = resumable(todayContext);
  const selectedPaused = resumable(selectedContext);
  const selectedTimed = timedContext(selectedContext);
  const todayPrescription = prescriptionFor(todayPaused ? { ...todayContext, plan: todayPaused } : todayContext, activeSession?.date === today ? activeSession : todayCompletedSession);
  const selectedPrescription = prescriptionFor(selectedPaused ? { ...selectedContext, plan: selectedPaused } : selectedTimed, viewingSession);
  const previewPrescription = prescriptionFor(previewWorkout);
  const selectedReferencePlan = selectedPaused ?? selectedTimed.plan;
  const selectedAdjusted = selectedPrescription.changes.length > 0;
  const upgradeReview = React.useMemo(() => reviewMasterProgramUpgrade(profile), [profile]);
  const upgradePreview = React.useMemo(() => {
    if (!profile.masterProgram || ['13.1', '9', '10'].includes(profile.masterProgram.revision)) return undefined;
    try {
      const candidate = upgradeMasterProgram(profile, Date.now(), { weeklyCustomizationPolicy: 'recommendations' });
      return { plan: candidate.plan, matchWeekend: candidate.masterMatchWeekend };
    } catch { return undefined; }
  }, [profile]);
  let weekCompletedSessions = completedSessions.filter(
    (e) =>
      e.date >= dateKey(weekStart) && e.date <= dateKey(addDays(weekStart, 6)),
  );
  let currentSession = viewingSession;
  const sessionIsV10 = currentSession?.programRevision === '10';
  const sessionUsesDailyReadiness = sessionIsV10 || currentSession?.programRevision === '9';
  const sessionWeek = currentSession && masterSettings && getMasterProgramWeek(masterSettings.startDate, currentSession.date);
  const sessionFeeling = sessionUsesDailyReadiness ? getDailyReadiness(masterSettings, currentSession.date) : undefined;
  const recoveryCaution = React.useMemo(() => sessionIsV10 && v10RecoveryAdvice(currentSession.date, currentSession,
    performance.data?.readiness ?? [], completedSessions, activityRecords)?.caution,
    [sessionIsV10, currentSession?.date, currentSession?.programSessionId, currentSession?.kind, performance.data?.readiness, completedSessions, activityRecords]);
  const reducedEffort = currentSession && (recoveryCaution || /primer|^(?:modified|lighter|recovery|deload|evaluation)\s*[—-]/i.test(currentSession.name)
    || (sessionUsesDailyReadiness
      ? ['tired', 'poor'].includes(sessionFeeling) || dateSchedule && getCoachPhase(masterSettings, currentSession.date).phase !== 'normal'
        || sessionIsV10 && v10 && [1, 2].includes(sessionWeek)
      : ['yellow', 'red'].includes(masterSettings?.readiness?.find(row => row.date === currentSession.date)?.status)
        || Boolean(currentSession.programRevision && [4, 8].includes(sessionWeek))));
  const reflectionSport = /volleyball/i.test(currentSession?.name ?? '') || (currentSession?.programRevision && /^match$/i.test(currentSession.name))
    ? 'volleyball' : /\b(?:school\s*)?pe\b|physical education|schulsport/i.test(currentSession?.name ?? '') ? 'pe' : 'other';
  const stretchSession = stretchContext?.sessionId ? sessions.find(session => session.id === stretchContext.sessionId) : null;
  const preparationSource = currentSession ?? selectedPlan;
  const warmupItems = preparationFor(preparationSource, 'warmup', profile.mobilityPreferences);
  const cooldownItems = preparationFor(preparationSource, 'cooldown', profile.mobilityPreferences);
  const stretchItems = stretchContext?.home ? enabledMovements(stretchContext.home, profile.mobilityPreferences)
    : preparationFor(stretchSession ?? stretchContext?.plan ?? selectedPlan, 'cooldown', profile.mobilityPreferences);
  function toggleStretch(key, done, skipped) {
    if (stretchContext.home) {
      setStretchContext(current => ({ home: markMovement(current.home, key, done, skipped) }));
      return;
    }
    const source = sessionsRef.current.find(session => session.id === stretchSession?.id);
    if (source) queueSession({ ...source, cooldown: markMovement(preparationFor(source, 'cooldown'), key, done, skipped) });
  }
  const stretchDescription = stretchSession?.kind === 'strength' && stretchSession.status === 'completed' && !completedSets(stretchSession)
    ? 'No sets logged. Based on your planned session.'
    : stretchSession?.kind === 'recovery' ? 'Easy movement for your recovery day.'
      : stretchSession?.kind === 'sport' ? 'Gentle mobility after court time.'
        : stretchSession && completedSets(stretchSession) > 0 ? 'Stretches matched to the movements you logged.'
          : 'Stretches for this session, after training.';
  function openStretches(session = currentSession ?? dayCompletedSession) {
    setSelectedHistory(null);
    setStretchContext({ sessionId: session?.id ?? null, plan: session ? null : selectedPlan });
  }
  React.useLayoutEffect(() => {
    // Enter a newly started/restored session at its heading. Browser scroll
    // anchoring can otherwise follow the removed overview on a short screen.
    if (tab === `train`) window.scrollTo({ top: 0, behavior: `instant` });
  }, [currentSession?.id]);
  let workoutDate = currentSession?.date ?? selectedDate;
  let weekActivities = activityRecords.filter(({ activity }) =>
    activity.deletedAt === null && activity.date >= dateKey(weekStart) &&
    activity.date <= dateKey(addDays(weekStart, 6)),
  );
  let reportWeekActivities = activityRecords.filter(({ activity }) =>
    activity.deletedAt === null && activity.date >= progressReportWeek &&
    activity.date <= dateKey(addDays(new Date(`${progressReportWeek}T12:00:00`), 6)),
  );
  let extraWeekCalories = weekActivities.reduce((sum, { activity }) => sum + estimateActivity(activity).calories, 0);
  let extraWeekMinutes = weekActivities.reduce((sum, { activity }) => sum + activity.durationMinutes, 0);
  let reportExtraMinutes = reportWeekActivities.reduce((sum, { activity }) => sum + activity.durationMinutes, 0);
  let reportExtraCalories = reportWeekActivities.reduce((sum, { activity }) => sum + estimateActivity(activity).calories, 0);
  async function saveExtraActivity(activity, expectedVersion) {
    if (!(await flushPendingWrites())) {
      throw new Error(`Save your workout changes before updating extra activities.`);
    }
    const saved = await requestTracker({ action: `activity`, activity, expectedVersion });
    setActivityRecords((records) => [
      { activity, version: saved.version },
      ...records.filter((record) => record.activity.id !== activity.id),
    ]);
  }
  async function saveLiftHistory(change) {
    if (!(await flushAllWrites())) throw new Error('Save your workout changes before updating history.');
    const saved = requestLocalSync('/api/tracker', change);
    sessionsRef.current = saved.sessions.map(({session}) => session);
    sessionVersionsRef.current = new Map(saved.sessions.map(({session, version}) => [session.id, version]));
    setSessions(sessionsRef.current);
    return saved.token;
  }
  async function importExtraActivities(activities) {
    if (!(await flushPendingWrites())) {
      throw new Error(`Save your workout changes before importing activities.`);
    }
    const saved = await requestTracker({ action: `activity-batch`, activities });
    setActivityRecords((records) => [...saved.activities, ...records]);
  }
  function dailyContext(date) {
    const planDay = planForDate(date)[(new Date(`${date}T12:00:00`).getDay() + 6) % 7];
    const dailyActivities = activityRecords.filter(({ activity }) => activity.date === date && activity.deletedAt === null).map(({ activity }) => activity);
    const daySessions = sessions.filter((session) => session.date === date && [`active`, `completed`].includes(session.status));
    const trainingMinutes = daySessions.reduce((sum, session) => sum + sessionDuration(session, now) / 6e4, 0);
    const totalMinutes = trainingMinutes + dailyActivities.reduce((sum, activity) => sum + activity.durationMinutes, 0);
    const totalCalories = daySessions.reduce((sum, session) => sum + getCalories(session, now), 0) + dailyActivities.reduce((sum, activity) => sum + estimateActivity(activity).calories, 0);
    return { input: { date, bodyWeightKg: profile.bodyWeight,
      plannedKind: planDay.kind, plannedName: masterScheduledEvents(profile.masterProgram, date).some(event => event.name === 'School PE') ? 'School PE + Volleyball' : planDay.name,
      plannedTrainingMinutes: masterPlannedMinutes(profile.masterProgram, date, planDay.minutes, dailyActivities),
      extraActivities: dailyActivities, completedTrainingMinutes: trainingMinutes,
    }, minutes: totalMinutes, calories: totalCalories };
  }
  function guidanceForDate(date, includeRoutine = true) {
    if (!athleteMode || profile.bodyWeight == null) return null;
    return <DailyGuidance {...dailyContext(date)} includeRoutine={includeRoutine} />;
  }
  const selectedWorkingExercises = selectedPlan.exercises.filter(exercise => exercise.optionalWork !== true);
  const selectedReferenceExercises = selectedReferencePlan.exercises.filter(exercise => !exercise.optionalWork);
  const loggedJumpContacts = currentSession?.programRevision ? masterJumpContacts(currentSession, currentSession) : null;
  let totalSets =
    currentSession?.exercises.reduce((e, t) => e + t.logs.length, 0) ??
    selectedWorkingExercises.reduce((e, t) => e + t.sets, 0);
  let doneSets = currentSession ? completedSets(currentSession) : 0;
  // A countdown must not read 00:00 in the last fractional second of rest.
  const restRemaining = restEndsAt === null ? 0 : Math.ceil(Math.max(0, restEndsAt - now) / 1000) * 1000;
  function updateSession(e) {
    let t = sessionsRef.current.find(
      (e) => e.id === (editingHistoryId ?? activeSession?.id),
    );
    t && queueSession(e(t));
  }
  function editPlanDay(e, t = !1) {
    setEditingExtraSession(t);
    setEditingDay(e);
    setPlanDraft(
      structuredClone(t ? editableWeekPlan[e].extraSession : editableWeekPlan[e]),
    );
  }
  React.useEffect(() => setExtraSessionVisible(!1), [selectedDay, weekStart]);
  function updateExercise(key, change) {
    const current = sessionsRef.current.find(session => session.id === (editingHistoryId ?? activeSession?.id));
    if (!current) return;
    const next = { ...current, exercises: current.exercises.map(exercise => exercise.key === key ? change(exercise) : exercise) };
    queueSession(coachSession(next, sessionsRef.current, key), true);
  }
  function addWorkingSet(key) {
    const currentSession = sessionsRef.current.find(session => session.id === (editingHistoryId ?? activeSession?.id));
    const selected = currentSession?.exercises.find(item => item.key === key);
    if (!selected || selected.logs.length >= 30) return;
    updateExercise(key, (e) => ({
      ...e,
      logs: [
        ...e.logs,
        {
          id: crypto.randomUUID(),
          ...(nextSetIndex(e.logs) !== e.logs.length ? { originalSetIndex: nextSetIndex(e.logs) } : {}),
          ...initialSetDraft(e, comparablePrevious(e, currentSession.date, currentSession.id, nextSetIndex(e.logs))?.log),
          rir: null,
          done: !1,
        },
      ],
    }));
  }
  function changePainStatus(key, action) {
    updateExercise(key, exercise => action === 'stop'
      ? { ...exercise, stoppedForPain: true, timerSetId: null, runningSince: null }
      : action === 'review' ? { ...exercise, painReview: false } : { ...exercise, stoppedForPain: false });
  }
  function togglePreparation(phase, key, done, skipped) {
    updateSession(session => ({
      ...session, [phase]: markMovement(preparationFor(session, phase), key, done, skipped),
    }));
  }
  async function changeSessionStatus(e, t) {
    if (recordMutationRef.current) {
      toast(`Wait for the current record to finish saving.`);
      return;
    }
    recordMutationRef.current = !0;
    setMutatingRecordId(e);
    try {
      if (!(await flushPendingWrites())) return;
      let n = sessionsRef.current.find((t) => t.id === e);
      if (
        !n ||
        (t === `deleted` ? n.status !== `completed` : n.status !== `deleted`)
      )
        return;
      let r = SessionSchema.parse({
        ...n,
        status: t,
        deletedAt: t === `deleted` ? Date.now() : null,
      });
      let i = await requestTracker({
        action: `session`,
        session: r,
        expectedVersion: sessionVersionsRef.current.get(e) ?? 0,
      });
      sessionVersionsRef.current.set(e, i.version);
      sessionsRef.current = sessionsRef.current.map((t) =>
        t.id === e ? r : t,
      );
      setSessions(sessionsRef.current);
      editingHistoryId === e && setEditingHistoryId(null);
      selectedHistory?.id === e && setSelectedHistory(null);
      setDeleteCandidate(null);
      t === `deleted`
        ? toast.success(`Workout deleted.`, {
            action: {
              label: `Undo`,
              onClick: () => void changeSessionStatus(e, `completed`),
            },
          })
        : toast.success(`Workout restored.`);
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : `Your record could not be updated. Try again.`,
      );
    } finally {
      recordMutationRef.current = !1;
      setMutatingRecordId(null);
    }
  }
  function checkEntry(session, exercise, row) {
    const ordinal = row.originalSetIndex ?? exercise.logs.findIndex(entry => entry.id === row.id);
    return unusualEntry(exercise, row, comparablePrevious(exercise, session.date, session.id, ordinal)?.log);
  }
  function updateSet(e, t, n, manualTime = !1) {
    const selectedId = editingIdRef.current ?? sessionsRef.current.find(session => session.status === 'active')?.id;
    const current = sessionsRef.current.find(session => session.id === selectedId);
    const exercise = current?.exercises.find(exercise => exercise.key === e);
    if (!current || !exercise?.logs.some(log => log.id === t)) return;
    const updated = {
      ...exercise,
      ...(manualTime && Object.hasOwn(n, `seconds`) && exercise.timerSetId === t
        ? { timerSetId: null, elapsedMs: 0, runningSince: null } : {}),
      logs: exercise.logs.map((r) => {
        if (r.id !== t) return r;
        let i = markSetInput(r, n);
        if (i.done && (i.kg !== r.kg || i.reps !== r.reps) && checkEntry(current, exercise, i)) {
          // A suspect edit is a draft until explicitly re-confirmed. Persist
          // this flag with the value so reload and export cannot promote it.
          i = { ...i, done: false };
          toast('Unusual entry. Set unchecked until you review and complete it.');
        }
        return (
          i.done &&
            (exercise.mode === `timed` ? !(i.seconds ?? 0) : !(i.reps ?? 0)) &&
            (i.done = !1),
          i.done && exercise.mode === `weight` && !isValidWorkoutWeight(i.kg) && (i.done = !1),
          i
        );
      }),
    };
    // A set edit is training data, not a debounce-only UI draft. The local
    // client writes synchronously before its promise settles, so a refresh or
    // process termination immediately after typing retains the last valid edit.
    const next = { ...current, exercises: current.exercises.map(entry => entry === exercise ? updated : entry) };
    const corrected = exercise.logs.some(row => row.id === t && row.done);
    const reviewed = !corrected ? next : current.coaching ? coachSession(next, sessionsRef.current, e)
      : carryForwardAfterCompletion(next, { sessionId: selectedId, exerciseKey: e, setId: t });
    queueSession(reviewed, true);
  }
  async function saveDayDraft(plan, { date = selectedDate, slot = selectedSlot, override = false,
    customized = findSessionDraft(profile.sessionDrafts, date, slot)?.customized ?? !!findSessionDraft(profile.sessionDrafts, date, slot) } = {}) {
    if (!loaded || loadError || profileSaving) return false;
    if ((warmupContext?.protectedDraft || warmupContext?.transient) && date === warmupContext.date && slot === warmupContext.slot) {
      const next = { ...protectedPreparation, date, slot, plan, warmupOverride: override };
      setProtectedPreparation(next);
      keepPreparation(warmupContext, next);
      return true;
    }
    if (workoutForDate(date, slot).protectedDraft) {
      toast(profile.masterProgram?.revision === '9' ? 'Your older date edit stays stored. Review V9 upcoming workouts before replacing or keeping that edit.' : 'Your saved gym edit stays unchanged. The match takes priority; log its actual duration afterward.');
      return false;
    }
    const reviewedForProgram = profile.masterProgram?.revision === '9' ? findSessionDraft(profile.sessionDrafts, date, slot)?.reviewedForProgram : undefined;
    return saveProfile({ ...profile, sessionDrafts: putSessionDraft(profile.sessionDrafts,
      { date, slot, plan, warmupOverride: override, customized, ...(reviewedForProgram ? { reviewedForProgram } : {}),
        ...(profile.masterProgram?.revision === '9' && customized ? { reviewedForCoach: 1 } : {}),
        readiness: dateSchedule
          ? getCoachReadinessStatus(effectiveMasterProgram(profileRef.current), date)
          : profileRef.current.masterProgram?.readiness?.find(row => row.date === date)?.status }) }, { notify: false });
  }
  function selectTrainingDate(date) {
    setWeekStart(startOfWeek(new Date(`${date}T12:00:00`)));
    setSelectedDay(calendarDayIndex(date));
    setExtraSessionVisible(false);
    setEditingHistoryId(null);
  }
  function openPreview(context = selectedContext) {
    setPreviewContext({ date: context.date, slot: context.slot });
  }
  async function startWorkout(context = selectedContext) {
    void restAudio.unlock();
    if (!loaded || activeSession || profileSaving || pendingWritesRef.current.size || activeWriteRef.current) return;
    if (profile.masterProgram?.revision && !dateSchedule && context.plan.programRevision === profile.masterProgram.revision
      && !context.masterWeek && context.date >= profile.masterProgram.startDate && !context.draft?.customized) {
      setPreviewContext(null); openProgramConfiguration();
      toast('Block complete. Choose your next block before restarting.'); return;
    }
    if (!context.plan.exercises.some(exercise => exercise.optionalWork !== true) && context.plan.kind !== 'recovery') {
      toast.error('Add an exercise to this day before starting.'); return;
    }
    setPreviewContext(null);
    if (resumable(context)) {
      const advice = v10RecoveryAdvice(context.date, paused.draft.plan, performance.data?.readiness ?? [], completedSessions, activityRecords, true);
      if (!advice?.pain && (!advice?.skipExtras || paused.context.coaching?.dose === 'lighter')) {
        setProtectedPreparation(paused.draft);
        setWarmupContext({ ...paused.context, draft: context.draft });
        return;
      }
      resetPreparation();
      toast('Recovery information changed. Check your readiness before starting.');
    }
    setPreWorkoutContext({ date: context.date, slot: context.slot });
  }
  function preWorkoutOriginal(context, sourceProfile = profileRef.current) {
    if (context.templateWorkout) return { ...context, reference: context.plan };
    // Derive a normal eligible base, then apply this explicit answer once. A
    // stale draft's readiness stamp cannot prove its dose was actually reduced.
    const eligibleProfile = withPreWorkoutReadiness(profileForPlanDate(context.date, sourceProfile), context.date, 'normal');
    const resolved = workoutForDate(context.date, context.slot, false, eligibleProfile);
    const settings = effectiveMasterProgram(eligibleProfile);
    let reference = resolved.plan;
    if (resolved.draft && resolved.draft.customized !== false) reference = resolved.draft.plan;
    else if (resolved.plan.programRevision === '9' && settings?.revision === '9') {
      const base = resolveV9PlanningBase(eligibleProfile.plan, settings, context.date, eligibleProfile.masterMatchWeekend)[resolved.day];
      reference = resolved.slot === 'extra' ? base.extraSession ?? base : base;
    } else if (settings && resolved.masterWeek) {
      const base = resolveMasterProgramPlan(eligibleProfile.plan, settings, context.date, eligibleProfile.masterMatchWeekend,
        { originalPrescription: true })[resolved.day];
      reference = resolved.slot === 'extra' ? base.extraSession ?? base : base;
    }
    // Original means the saved prescription before optional readiness/phase
    // changes. Medical limits remain mandatory, independent of this choice.
    const plan = ['9', '10', '13.1'].includes(reference.programRevision)
      ? applyMasterClearance(reference, effectiveTrainingGuidance(sourceProfile))
      : applyTrainingGuidance(reference, effectiveTrainingGuidance(sourceProfile));
    return { ...resolved, plan, reference };
  }
  function eliteScheduleKey(profile, date) {
    const settings = profile.masterProgram;
    const sunday = sundayForDate(date);
    const lastSunday = dateKey(addDays(new Date(sunday + 'T12:00:00'), -7));
    return JSON.stringify([settings?.eliteV12, settings?.athleteCalendar, settings?.startDate, getDailyReadiness(settings, date),
      getCalendarMatch(settings, sunday).scheduled, getCalendarMatch(settings, lastSunday).scheduled, profile.volleyballSchedule]);
  }
  function preWorkoutChoice(context, decision, fit, selection = {}, flags = [], adaptive = false) {
    const sourceProfile = profileRef.current;
    const feeling = adaptive && fit ? 'normal' : decision === 'lighter' ? 'tired' : decision === 'recovery' ? 'poor' : fit ? 'normal' : null;
    const candidate = profileForPlanDate(context.date, sourceProfile) !== sourceProfile ? sourceProfile
      : withPreWorkoutReadiness(sourceProfile, context.date, feeling);
    // Confirm the same executable dose used by Preview. Returning to the
    // unadjusted original requires a separate, explicit training decision.
    const resolved = context.templateWorkout ? context : decision === 'original' ? preWorkoutOriginal(context, sourceProfile)
      : workoutForDate(context.date, context.slot, false, sourceProfile);
    const matchBuffer = !context.templateWorkout && nearMatch(effectiveMasterProgram(sourceProfile)?.athleteCalendar, context.date);
    const postMatch = resolved.day === 0 && resolved.plan.programSessionId === 'v10-upper-a'
      && !resolved.readiness && getCalendarMatch(sourceProfile.masterProgram, dateKey(addDays(new Date(context.date + 'T12:00:00'), -1))).scheduled;
    let plan = decision === 'recovery' ? preWorkoutRecovery(resolved.plan)
      : decision === 'lighter' && !matchBuffer && !postMatch && resolved.readiness !== 'yellow' && resolved.readiness !== 'red' ? ['9', '10', '13.1', '8.1'].includes(resolved.plan.programRevision)
        ? applyMasterReadiness(resolved.plan, 'yellow') : reduceUnprogrammedWorkout(resolved.plan) : resolved.plan;
    if (decision === 'lighter' && plan.kind === 'strength' && !/^(?:modified|lighter)/i.test(plan.name)) {
      plan = { ...plan, name: `Lighter — ${plan.name}`.slice(0, 80) };
    }
    const advice = v10RecoveryAdvice(context.date, plan, performance.data?.readiness ?? [], completedSessions, activityRecords, adaptive, elite && volleyballIsSoon(context.date));
    const lighter = matchBuffer || decision === 'lighter' || decision === 'scheduled' && (resolved.readiness === 'yellow' || postMatch);
    const short = flags.includes('short') && decision !== 'original';
    const phase = adaptive && sourceProfile.masterProgram ? getCoachPhase(sourceProfile.masterProgram, context.date).phase : 'normal';
    const settings = effectiveMasterProgram(profileForPlanDate(context.date, sourceProfile));
    const eliteDay = !!settings?.eliteV12 && !context.templateWorkout;
    const matchSoon = eliteDay && (matchBuffer || getCalendarMatch(settings, sundayForDate(context.date)).scheduled && resolved.day >= 4);
    const steady = !fit || advice?.skipExtras || phase !== 'normal' || ['yellow','red'].includes(resolved.readiness)
      || plan.programRevision === '10' && (eliteDay ? resolved.masterWeek === 1 : [1, 2].includes(resolved.masterWeek)) || /primer|deload|evaluation/i.test(plan.name);
    const coaching = adaptive && plan.kind === 'strength'
      ? { dose: lighter ? 'lighter' : steady ? 'steady' : 'build', flags, volleyballSoon: volleyballIsSoon(context.date),
          ...(eliteDay ? { eliteWeek: resolved.masterWeek ?? 0, matchSoon } : {}) }
      : undefined;
    const ready = !lighter && fit && decision === 'scheduled' && !advice?.skipExtras && !['yellow', 'red'].includes(resolved.readiness);
    const variant = eliteDay ? selectEliteWork(plan, settings, context.date, resolved.masterWeek, selection,
      ready && !short && !matchSoon && !resolved.draft?.customized) : { plan };
    if (coaching) plan = adaptStrengthDose(variant.plan, lighter, short, coaching.eliteWeek);
    const work = selectV10Work(plan, selection, ready, resolved.masterWeek, eliteDay ? 4 : 5);
    const limited = fitWorkoutWindow(work.plan, selection.minutes);
    return { candidate, options: work.options, choices: variant.choices, context: { ...resolved, coaching,
      scheduleKey: eliteDay ? eliteScheduleKey(context.date === today ? candidate : sourceProfile, context.date) : undefined, plan: limited, reference: resolved.reference ?? resolved.plan,
      transient: limited !== work.plan || resolved.transient || eliteDay || !!coaching && (lighter || short) || work.plan !== plan || decision === 'lighter' || decision === 'recovery' || resolved.readiness === 'yellow' || resolved.readiness === 'red',
      readiness: feeling ? preWorkoutReadinessStatus(feeling) : undefined,
      guidanceAtPreparation: effectiveTrainingGuidance(sourceProfile) } };
  }
  function preWorkoutRecommendation(decision, fit, selection, flags, adaptive) {
    const { context, options, choices } = preWorkoutChoice(preWorkoutContext, decision, fit, selection, flags, adaptive);
    const working = context.plan.exercises.filter(exercise => !exercise.optionalWork);
    return { name: context.plan.name, kind: context.plan.kind, exercises: working.length, options, choices,
      minutes: estimatedMinutes(context.plan), priorities: working.slice(0, 2).map(row => row.name),
      cut: working.length > 2 ? working.at(-1).name : undefined,
      sessionId: context.plan.programSessionId, contacts: masterJumpContacts(context.plan).planned,
      sets: working.reduce((sum, exercise) => sum + exercise.sets, 0),
      changes: compareWorkoutPrescriptions(context.reference, context.plan),
      detail: context.coaching?.dose === 'lighter' ? 'One load step easier where possible, more reserve and longer rest. Your saved plan stays intact.'
        : decision === 'lighter' ? 'Only this session is adjusted. Review the exact changes below; your original workout stays saved.'
        : decision === 'original' ? 'Saved exercise targets, subject to your current medical guidance. This choice does not report that you feel recovered.' : undefined };
  }
  function preWorkoutReference() {
    const { reference, plan: eligibleOriginal } = preWorkoutOriginal(preWorkoutContext);
    const scheduled = preWorkoutContext.plan ?? workoutForDate(preWorkoutContext.date, preWorkoutContext.slot).plan;
    const working = reference.exercises.filter(exercise => !exercise.optionalWork);
    return { name: reference.name, exercises: working.length, sets: working.reduce((sum, exercise) => sum + exercise.sets, 0),
      differsFromScheduled: scheduled.kind !== eligibleOriginal.kind || compareWorkoutPrescriptions(scheduled, eligibleOriginal).length > 0 };
  }
  async function confirmPreWorkout({ fit, decision, warmedUp, selection, flags, adaptive }) {
    if (!preWorkoutContext || checkingWorkoutRef.current || !loaded || loadError || profileSaving
      || sessionsRef.current.some(session => session.status === 'active')) return false;
    checkingWorkoutRef.current = true;
    try {
      if (decision === 'rest') { setPreWorkoutContext(null); toast('Rest selected. No session was recorded or plan changed.'); return true; }
      if (!(await flushPendingWrites())) return false;
      const { candidate, context } = preWorkoutChoice(preWorkoutContext, decision, fit, selection, flags, adaptive);
      if (adaptive && (flags?.includes('pain') || v10RecoveryAdvice(context.date, preflightPlan, performance.data?.readiness ?? [], completedSessions, activityRecords, true)?.pain)) return false;
      if (context.date === today && candidate !== profileRef.current
        && !(await saveProfile(candidate, { notify: false }))) return false;
      const result = await beginWorkoutPreparation({ ...context,
        transient: context.transient || context.date !== today || !!(context.draft && context.draft.customized !== false) }, warmedUp);
      if (result) setPreWorkoutContext(null);
      return result;
    } finally { checkingWorkoutRef.current = false; }
  }
  async function beginWorkoutPreparation(context, warmedUp) {
    const previousSession = sessionsRef.current.some(session => session.date === context.date && session.status === 'completed'
      && (context.plan.programSessionId ? session.programSessionId === context.plan.programSessionId : session.name === context.plan.name));
    const plan = { ...context.plan, warmup: preparationFor(context.plan, 'warmup').map(({ skipped, ...step }) =>
      context.warmupIsCurrent && !previousSession ? { ...step, ...(skipped ? { skipped } : {}) } : { ...step, done: false }) };
    const draft = { ...(context.draft ?? { date: context.date, slot: context.slot, customized: false }),
      plan, warmupOverride: warmedUp || (context.warmupIsCurrent && context.draft?.warmupOverride === true) };
    const items = preparationFor(plan, 'warmup', profile.mobilityPreferences);
    if (warmedUp || ((isGentleV9MatchPrimer(plan) || plan.programRevision === '10') && items.length === 0)) {
      return startMainWorkout({ warmedUpElsewhere: warmedUp }, { context, plan, items, draft });
    }
    if (context.protectedDraft || context.transient) setProtectedPreparation(draft);
    else if (!(await saveDayDraft(plan, { date: context.date, slot: context.slot, override: draft.warmupOverride }))) return false;
    const nextContext = { date: context.date, day: context.day, slot: context.slot, protectedDraft: context.protectedDraft,
      transient: context.transient, scheduleKey: context.scheduleKey, coaching: context.coaching, guidanceAtPreparation: context.guidanceAtPreparation, customWorkout: context.customWorkout, templateWorkout: context.templateWorkout };
    keepPreparation(nextContext, draft);
    setWarmupContext(nextContext);
    return true;
  }
  async function startMainWorkout(options = {}, prepared = null) {
    void restAudio.unlock();
    const context = prepared?.context ?? warmupContext;
    const draft = prepared?.draft ?? preparationDraft;
    const plan = prepared?.plan ?? warmupPlan;
    const items = prepared?.items ?? gateWarmupItems;
    if (!context || !draft || activeSession || startingMainRef.current || profileSaving) return false;
    startingMainRef.current = true;
    try {
      if (!(await flushPendingWrites()) || sessionsRef.current.some(session => session.status === 'active')) return false;
      const latestStore = await requestTracker();
      if (latestStore.sessions.some(row => row.session.status === 'active')) {
        await loadWorkouts();
        setPreWorkoutContext(null); setWarmupContext(null); setProtectedPreparation(null);
        setTab('train');
        toast('A workout is already open. Continue that saved session.');
        return false;
      }
      const latestProfile = ProfileSchema.parse(latestStore.profile);
      const latestSessions = latestStore.sessions.map(row => {
        sessionVersionsRef.current.set(row.session.id, row.version);
        return SessionSchema.parse(row.session);
      });
      sessionsRef.current = latestSessions;
      setSessions(latestSessions);
      profileRef.current = latestProfile;
      profileVersionRef.current = latestStore.profileVersion;
      setProfile(latestProfile);
      if (context.scheduleKey && context.scheduleKey !== eliteScheduleKey(latestProfile, context.date)) {
        setWarmupContext(null); setProtectedPreparation(null); setPreWorkoutContext(null);
        toast('Schedule or readiness changed. Review the updated workout before starting.');
        return false;
      }
      // Guidance can change in another window while preparation is open. The
      // actual start uses the latest limits, never an earlier cleared snapshot.
      const latestGuidance = effectiveTrainingGuidance(profileRef.current);
      const guidanceChanged = JSON.stringify(latestGuidance) !== JSON.stringify(context.guidanceAtPreparation);
      const executable = guidanceChanged ? applyTrainingGuidance(plan, latestGuidance) : plan;
      const recordedPreparation = guidanceChanged ? preparationFor(executable, 'warmup', latestProfile.mobilityPreferences).map(step => ({ ...step,
        done: items.some(item => item.key === step.key && item.name === step.name && item.target === step.target && item.cue === step.cue && item.done) })) : items;
      const session = createSession({ ...executable, cooldown: preparationFor(executable, 'cooldown', latestProfile.mobilityPreferences) },
        context.day, context.date, profileRef.current, sessionsRef.current);
      session.warmup = recordedPreparation.map(step => ({ ...step }));
      const quickSteps = getQuickWarmup(executable, recordedPreparation);
      session.warmupOverride = options.warmedUpElsewhere === true ? true : options.skipWarmup === true ? false : draft.warmupOverride === true;
      session.warmupStatus = getPreparationStatus(quickSteps, session.warmupOverride);
      if (session.warmupStatus !== 'not-recorded') session.warmupCompletedAt = Date.now();
      // A weight deliberately planned for this date takes precedence over the
      // previous-session suggestion used by createSession.
      const standardWeek = profile.masterProgram ? createRecommendedMasterPlan(profile.masterProgram,
        dateSchedule ? getCalendarMatch(profile.masterProgram, sundayForDate(context.date)).scheduled
          : profile.masterProgram.matchWeeks.includes(getMasterProgramWeek(profile.masterProgram.startDate, context.date))) : DEFAULT_PROFILE.plan;
      const standardDay = context.slot === 'extra' ? standardWeek[context.day].extraSession : standardWeek[context.day];
      session.exercises = session.exercises.map(exercise => {
        if (exercise.preparationOnly) return { ...exercise, logs: exercise.logs.map(log => ({ ...log, kg: exercise.defaultKg ?? 0,
          inputSources: { ...log.inputSources, kg: 'planned' } })) };
        if (!hasDeliberatePlannedLoad(exercise, standardDay?.exercises.find(row => row.key === exercise.key),
          draft.customized !== false || context.templateWorkout || ['9', '10'].includes(plan.customizedForProgram))) return exercise;
        return { ...exercise, logs: exercise.logs.map(log => ({ ...log, kg: exercise.defaultKg, inputSources: { ...log.inputSources, kg: 'manual' } })) };
      });
      const savedSession = SessionSchema.parse(context.coaching
        ? coachSession({ ...session, coaching: context.coaching }, latestSessions) : session);
      // Do not expose an active session until its first write succeeds. An
      // optimistic queued start can otherwise lock preflight behind a phantom
      // active workout when storage is full or another window wins the race.
      const saved = await requestTracker({ action: 'session', session: savedSession, expectedVersion: 0 });
      sessionVersionsRef.current.set(savedSession.id, saved.version);
      sessionsRef.current = [savedSession, ...sessionsRef.current.filter(entry => entry.id !== savedSession.id)];
      setSessions(sessionsRef.current);
      lastSetReceipt.current = null; saveCompletionReceipt(null);
      if (paused?.context.date === context.date && paused.context.slot === context.slot) resetPreparation();
      persistWorkoutControls();
      // Keep the date-specific prescription, but do not reuse this warm-up for another session.
      const next = resetDraftPreparation(draft);
      if (context.protectedDraft || context.transient) {
        setProtectedPreparation(null);
        // The executable dose is detached from an intentional date edit. Clear
        // only its previous preparation acknowledgement after a real start;
        // retain its exact exercise dose, load, identifiers and readiness stamp.
        if (!context.protectedDraft && context.draft?.customized !== false && context.draft) {
          const saved = findSessionDraft(profileRef.current.sessionDrafts, context.date, context.slot);
          if (JSON.stringify(saved) === JSON.stringify(context.draft)) {
            const original = resetDraftPreparation(saved);
            await saveProfile({ ...profileRef.current,
              sessionDrafts: putSessionDraft(profileRef.current.sessionDrafts, original) }, { notify: false });
          }
        }
      }
      else if (next.customized === false) {
        const saved = findSessionDraft(profileRef.current.sessionDrafts, next.date, next.slot);
        if (saved?.customized === false) await saveProfile({ ...profileRef.current,
          sessionDrafts: (profileRef.current.sessionDrafts ?? []).filter(draft => draft.date !== next.date || draft.slot !== next.slot) }, { notify: false });
      } else await saveDayDraft(next.plan, { date: next.date, slot: next.slot });
      selectTrainingDate(context.date);
      setWarmupContext(null); setTab('train'); setEditingHistoryId(null);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Your workout could not start saving. Your existing records stay unchanged; please retry.');
      return false;
    } finally { startingMainRef.current = false; }
  }
  function toggleWorkoutTimer() {
    activeSession &&
      (activeSession.runningSince === null
        ? queueSession(
            {
              ...activeSession,
              runningSince: Date.now(),
            },
            !0,
          )
        : (queueSession(stopSessionTimers(activeSession, `active`), !0),
          setRestEndsAt(null)));
  }
  function toggleMovementTimer(e, options, keepRest = !1) {
    if (!activeSession || editingHistoryId) return;
    const latest = sessionsRef.current.find(session => session.id === activeSession.id);
    if (!latest || latest.status !== `active`) return;
    let t = Date.now();
    if (options) {
      const exercise = latest.exercises.find(entry => entry.key === e);
      if (!exercise || exercise.mode !== `timed`) return;
      const updated = applyTimedSetAction(exercise, options, t);
      if (updated === exercise) return;
      queueSession({
        ...latest,
        runningSince: options.action === `start` ? latest.runningSince ?? t : latest.runningSince,
        exercises: latest.exercises.map(entry => entry.key === e ? updated
          : options.action === `start` ? { ...entry, elapsedMs: elapsedTime(entry.elapsedMs, entry.runningSince, t), runningSince: null } : entry),
      }, !0);
      if (options.action === `start` && !keepRest) setRestEndsAt(null);
      return;
    }
    queueSession(
      {
        ...latest,
        runningSince: latest.runningSince ?? t,
        exercises: latest.exercises.map((n) =>
          n.key === e
            ? {
                ...n,
                elapsedMs: elapsedTime(n.elapsedMs, n.runningSince, t),
                runningSince: n.runningSince === null ? t : null,
              }
            : {
                ...n,
                elapsedMs: elapsedTime(n.elapsedMs, n.runningSince, t),
                runningSince: null,
              },
        ),
      },
      !0,
    );
  }
  function toggleSetStopwatch(key) {
    const latest = sessionsRef.current.find(session => session.id === activeSession?.id);
    const exercise = latest?.exercises.find(entry => entry.key === key);
    if (!exercise || editingHistoryId) return;
    if (exercise.mode !== `timed` || (exercise.runningSince !== null && !exercise.timerSetId)) {
      toggleMovementTimer(key);
      return;
    }
    const set = exercise.runningSince !== null
      ? exercise.logs.find(log => log.id === exercise.timerSetId) : exercise.logs.find(log => !log.done);
    if (set) toggleMovementTimer(key, { action: exercise.runningSince === null ? `start` : `pause`, setId: set.id }, !0);
  }
  function markSetDone(e, t, n, intent) {
    if (!flushPendingWritesNow()) return false;
    const selectedId = editingIdRef.current ?? sessionsRef.current.find(session => session.status === 'active')?.id;
    const target = { sessionId: intent?.sessionId ?? selectedId, exerciseKey: e, setId: t };
    if (!selectedId || target.sessionId !== selectedId || (intent?.intentId && consumedCompletionIntents.current.has(intent.intentId))) return false;
    let r = sessionsRef.current.find(session => session.id === selectedId);
    let i = r?.exercises.find(entry => entry.key === e);
    let a = i?.logs.find(entry => entry.id === t);
    if (!r || !i || !a || a.done === n) return false;
    if (n && r.status === 'active' && (i.stoppedForPain || i.painReview)) {
      toast.error('This movement is stopped. Review symptoms before training.'); return false;
    }
    let o = i.mode === `timed` ? (editingHistoryId ? a.seconds : recordedTimedSetSeconds(i, a, Date.now())) :
      (i.runningSince === null
        ? null
        : Math.max(1, Math.round((Date.now() - i.runningSince) / 1e3))) ??
      a.seconds;
    if (n && (i.mode === `timed` ? !o : !a.reps)) {
      toast.error(
        i.mode === `timed`
          ? `Enter a time, or run the movement timer first.`
          : i.quantityUnit === 'm' ? `Enter the distance in metres before checking off this effort.` : `Enter your reps before checking off this set.`,
      );
      return false;
    }
    if (n && i.mode === `weight` && !isValidWorkoutWeight(a.kg)) {
      toast.error(`Enter the weight you used. Use 0 for no added weight.`);
      return false;
    }
    if (n && a.kg !== null && !isValidWorkoutWeight(a.kg)) {
      toast.error(`Enter a weight between 0 and 2,000 kg.`);
      return false;
    }
    const warning = n && checkEntry(r, i, a);
    if (warning && !window.confirm(i.name + ' · Check this set\n' + warning +
        '\n\nOK records it and uses it for future recommendations. Cancel to edit.')) return false;
    let s = Date.now();
    const transitioned = targetSetTransition(r, target, n, n ? { seconds: o, ...(a.skipped ? { skipped: false } : {}) } : {});
    if (transitioned === r) return false;
    const exercises = transitioned.exercises.map(entry => entry.key !== e || !n ? entry : {
      ...entry, elapsedMs: elapsedTime(entry.elapsedMs, entry.runningSince, s), runningSince: null,
    });
    const candidate = { ...r, exercises };
    const completed = candidate.coaching && candidate.status === 'active' ? coachSession(candidate, sessionsRef.current, e)
      : n ? carryForwardAfterCompletion(candidate, target) : candidate;
    try {
      const result = requestLocalSync('/api/tracker', { action: 'session', session: completed,
        expectedVersion: sessionVersionsRef.current.get(r.id) ?? 0 });
      sessionVersionsRef.current.set(r.id, result.version);
    } catch (error) {
      setLoadError(`${error instanceof Error ? error.message : 'Your set could not save.'} This set has not changed completion status. Try the action again after resolving storage.`);
      return false;
    }
    // A completion receipt, advancement and rest notification are evidence of
    // a successful primary write, never an optimistic in-memory acknowledgement.
    if (intent?.intentId) consumedCompletionIntents.current.add(intent.intentId);
    sessionsRef.current = sessionsRef.current.map(session => session.id === r.id ? completed : session);
    setSessions(sessionsRef.current); setLoadError('');
    if (n) { lastSetReceipt.current = target; saveCompletionReceipt(target); }
    else if (lastSetReceipt.current?.sessionId === target.sessionId && lastSetReceipt.current?.exerciseKey === e && lastSetReceipt.current?.setId === t) {
      lastSetReceipt.current = null; saveCompletionReceipt(null);
    }
    persistWorkoutControls();
    if (!n && restOwner.current?.sessionId === target.sessionId && restOwner.current?.exerciseKey === e && restOwner.current?.setId === t) setRestEndsAt(null);
    if (n && r.status === `active`) {
      void restAudio.unlock();
      const hasWork = exercises.some(item => !item.stoppedForPain && item.logs.some(row => !row.done && !row.skipped));
      const seconds = hasWork ? restAfterCompletedSet(exercises, e, t) : 0;
      if (seconds > 0) {
        setRestSeconds(seconds);
        setRestEndsAt(s + seconds * 1e3, target);
      } else setRestEndsAt(null);
    }
    return true;
  }
  function undoLastSet() {
    const target = lastSetReceipt.current;
    if (!target) return false;
    return markSetDone(target.exerciseKey, target.setId, false, { sessionId: target.sessionId });
  }
  async function finishWorkout() {
    if (!activeSession || finishSaving || finishingWorkoutRef.current) return;
    let e = Number(finishMinutes);
    if (!Number.isFinite(e) || e <= 0 || e > 10080) {
      toast.error(`Enter a duration greater than zero.`);
      return;
    }
    let t = watchCalories.trim() === `` ? null : Number(watchCalories);
    if (t !== null && (!Number.isFinite(t) || t < 0 || t > 2e4)) {
      toast.error(`Check the calorie value.`);
      return;
    }
    finishingWorkoutRef.current = true; setFinishSaving(true); setFinishError('');
    try {
      if (!(await flushPendingWrites())) { setFinishError('Your latest sets could not save. Retry saving them before finishing.'); return; }
      const current = sessionsRef.current.find(session => session.id === activeSession.id && session.status === 'active');
      if (!current) return;
      const completed = SessionSchema.parse({ ...stopSessionTimers(current, 'completed'),
        elapsedMs: Math.round(e * 6e4), watchCalories: t });
      // Finishing is committed before the UI leaves the active session. A
      // rejected write must keep the saved active record and all retry controls.
      const result = await requestTracker({ action: 'session', session: completed,
        expectedVersion: sessionVersionsRef.current.get(current.id) ?? 0 });
      sessionVersionsRef.current.set(current.id, result.version);
      sessionsRef.current = sessionsRef.current.map(session => session.id === current.id ? completed : session);
      setSessions(sessionsRef.current);
      setFinishOpen(false); setRestEndsAt(null);
      try { if (continuityOwner.current) clearWorkoutContinuity(window.localStorage, continuityOwner.current); } catch { /* Optional metadata. */ }
      setSavedWorkoutControls(null);
      void keepRecoveryPoint().catch(() => toast.error('Workout saved. Local recovery copy failed. Export a JSON file in Data & Backup.'));
      void backupAfterWorkout().then(saved => { if (saved) toast.success('Backup written and checked.'); })
        .catch(() => toast.error('Workout saved here. Folder backup stopped. Export a copy in Data & Backup.'));
      setCompletedCelebrationId(completed.id); setSelectedHistory(completed);
    } catch (error) {
      setFinishError(error instanceof Error ? error.message : 'Your workout could not finish saving. Your active session is retained; please retry.');
    } finally { finishingWorkoutRef.current = false; setFinishSaving(false); }
  }
  async function saveProfile(desired, { notify = true, checkpoint = false } = {}) {
    if (!loaded || loadError) {
      toast.error(loadError ? `Your saved data needs review before changing settings. Open Data & Backup.` : `Wait for your saved profile to load.`);
      return false;
    }
    const parsed = ProfileSchema.safeParse(desired);
    if (!parsed.success) { toast.error(`Check the names, sets, and numbers in your plan.`); return false; }
    // A callback may have opened before another preference finished saving.
    // Rebase only its deliberate changes, and serialize the versioned writes.
    const base = structuredClone(profile);
    pendingProfileSaves.current += 1;
    setProfileSaving(true);
    const save = async () => {
      try {
        const next = ProfileSchema.parse(rebaseObjectChanges(base, profileRef.current, parsed.data));
        const result = await requestTracker({ action: `profile`, profile: next, expectedVersion: profileVersionRef.current, ...(checkpoint ? { checkpoint: true } : {}) });
        profileVersionRef.current = result.version;
        profileRef.current = next;
        setProfile(next);
        if (!restOwner.current) setRestSeconds(next.restSeconds);
        if (notify) toast.success(`Changes saved.`);
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Your changes couldn’t save.`);
        return false;
      } finally {
        pendingProfileSaves.current -= 1;
        if (mountedRef.current) setProfileSaving(pendingProfileSaves.current > 0);
      }
    };
    const pending = profileSaveQueue.current.then(save, save);
    profileSaveQueue.current = pending.then(() => undefined, () => undefined);
    return pending;
  }
  async function finishOnboarding(preferences, { applyPlan = true, reviewVolleyball = false } = {}, status = `completed`) {
    const isNew = profile.onboarding?.status === `pending`;
    if (applyPlan && !isNew && activeSession) { toast.error(`Finish your active workout before replacing the weekly plan.`); return false; }
    if (applyPlan && !isNew && profile.masterProgramBackup && (profile.masterProgramArchive?.length ?? 0) >= 20) {
      toast.error(`Your plan archive is full. Export a backup before changing the weekly plan.`); return false;
    }
    const archivedPlan = applyPlan && !isNew ? { masterProgramBackup: {
      savedAt: Date.now(), plan: profile.plan, ...(profile.masterProgram ? { masterProgram: profile.masterProgram } : {}),
      ...(profile.preMasterPlan ? { preMasterPlan: profile.preMasterPlan } : {}),
      ...(profile.masterMatchWeekend ? { masterMatchWeekend: profile.masterMatchWeekend } : {}),
      ...(profile.sessionDrafts ? { sessionDrafts: profile.sessionDrafts } : {}) },
      ...(profile.masterProgramBackup ? { masterProgramArchive: [...(profile.masterProgramArchive ?? []), profile.masterProgramBackup] } : {}) } : {};
    const next = { ...profile, ...archivedPlan, ...(trainingGuidance ? { trainingGuidance: structuredClone(trainingGuidance) } : {}), trainingPreferences: preferences,
      presentationMode: profile.presentationMode ?? (isNew ? `simple` : `athlete`),
      onboarding: { version: 16, status, installation: profile.onboarding?.installation ?? (isNew ? `new` : `existing`) },
      ...(applyPlan ? { plan: createStarterPlan(preferences), masterProgram: undefined,
        preMasterPlan: undefined, masterMatchWeekend: undefined, sessionDrafts: undefined } : {}) };
    if (!(await saveProfile(next, { notify: false, checkpoint: applyPlan && !isNew }))) return false;
    setPreferencesOpen(false);
    if (isNew && reviewVolleyball) setV10Review({ version: profileVersionRef.current, date: today, elite: true });
    if (isNew && preferences.goal === `own`) { setTab(`train`); openCustomWorkout(null, undefined, 'session'); }
    return true;
  }
  function openCustomWorkout(workout = null, day = undefined, intent = 'template') {
    setWorkoutChooserOpen(false);
    setCustomBuilder({ workout: workout ? structuredClone(workout) : null, id: workout?.id, day, intent });
  }
  function saveCurrentAsWorkout() {
    if (!currentSession) return;
    const workout = {
      name: currentSession.name, kind: currentSession.kind,
      ...(currentSession.goal ? { goal: currentSession.goal } : {}),
      minutes: currentSession.plannedMinutes ?? selectedPlan.minutes, note: currentSession.notes.slice(0, 500),
      exercises: currentSession.exercises.map(exercise => ExerciseSchema.parse({
        ...exercise, sets: Math.max(1, Math.min(20, exercise.logs.length)),
        ...(exercise.logs.find(log => log.done && log.kg !== null) ? { defaultKg: exercise.logs.filter(log => log.done && log.kg !== null).at(-1).kg } : {}),
      })),
      ...(currentSession.warmup ? { warmup: currentSession.warmup } : {}),
      ...(currentSession.cooldown ? { cooldown: currentSession.cooldown } : {}),
    };
    setCustomBuilder({ workout, id: undefined, day: undefined });
  }
  async function saveCustomWorkout(workout) {
    if (!customBuilder) return false;
    const template = { ...workout, id: customBuilder.id ?? crypto.randomUUID() };
    const existing = profile.customWorkouts ?? [];
    const customWorkouts = existing.some(item => item.id === template.id)
      ? existing.map(item => item.id === template.id ? template : item) : [...existing, template];
    const plan = customBuilder.day === undefined ? editableWeekPlan : editableWeekPlan.map((item, index) => index === customBuilder.day
      ? { ...workout, ...(item.extraSession ? { extraSession: item.extraSession } : {}) } : item);
    // A reusable template is not an instruction to rewrite the weekly plan.
    const saved = customBuilder.day === undefined
      ? await saveProfile({ ...profileRef.current, customWorkouts })
      : await saveBaseWeek(plan, { customWorkouts });
    if (saved) setCustomBuilder(null);
    return saved;
  }
  async function saveMasterProgram(settings) {
    if (settings?.revision === '9' && profile.masterProgram?.revision === '9' && settings.startDate !== profile.masterProgram.startDate
      && settings.calendarMatches === undefined) settings = { ...settings, calendarMatches: migrateLegacyMatchSchedule(profile.masterProgram).calendarMatches };
    const guidance = settings?.clearance ?? trainingGuidance;
    const guidanceFields = guidance ? { trainingGuidance: structuredClone(guidance) } : {};
    if (settings && guidance) settings = { ...settings, clearance: structuredClone(guidance) };
    if (settings && !profile.masterProgram) {
      const saved = await saveProfile({ ...profile, ...guidanceFields, preMasterPlan: structuredClone(profile.plan),
        plan: createVolleyballMasterPlan(), masterMatchWeekend: createVolleyballMasterPlan(true).slice(5), masterProgram: settings }, { checkpoint: true });
      if (saved) { setWeekStart(new Date(`${settings.startDate}T12:00:00`)); setSelectedDay(0); setExtraSessionVisible(false); }
      return saved;
    }
    if (settings) {
      const oldMoves = new Set(profile.masterProgram?.rescheduledLowerDates ?? []);
      const nextMoves = new Set(settings.rescheduledLowerDates ?? []);
      const changed = [...new Set([...oldMoves, ...nextMoves])].filter(date => oldMoves.has(date) !== nextMoves.has(date));
      const affected = new Set(changed.flatMap(date => [date, dateKey(addDays(new Date(`${date}T12:00:00`), 1))]));
      if (affected.size && sessionsRef.current.some(session => affected.has(session.date) && ['active', 'completed'].includes(session.status))) {
        toast.error('A workout is already recorded or active on this weekend. Keep its saved dates.');
        return false;
      }
      if (affected.size && profile.sessionDrafts?.some(draft => affected.has(draft.date) && draft.customized !== false)) {
        toast.error('This weekend has a personal date edit. Move or reset that edit before moving Lower B.');
        return false;
      }
      return saveProfile({ ...profile, ...guidanceFields, masterProgram: settings,
        ...(affected.size && profile.sessionDrafts ? { sessionDrafts: profile.sessionDrafts.filter(draft => !affected.has(draft.date)) } : {}) }, {
        notify: false, checkpoint: settings.startDate !== profile.masterProgram.startDate
          || JSON.stringify(guidance) !== JSON.stringify(trainingGuidance),
      });
    }
    const { masterProgram, preMasterPlan, masterMatchWeekend, ...savedProfile } = profile;
    const coachRecords = getCoachRecords(profile);
    return saveProfile({ ...savedProfile, ...guidanceFields, ...(coachRecords ? { coachRecords } : {}),
      plan: preMasterPlan ?? profile.plan }, { checkpoint: true });
  }
  async function saveDailyFeeling(date, feeling) {
    if (!loaded || profileSaving || !(await flushPendingWrites())) return false;
    const current = profileRef.current;
    if (!['9', '10'].includes(current.masterProgram?.revision)) return false;
    const dailyReadiness = (current.masterProgram.dailyReadiness ?? []).filter(row => row.date !== date);
    if (feeling) dailyReadiness.push({ date, feeling });
    return saveProfile({ ...current, masterProgram: { ...current.masterProgram, dailyReadiness } }, { notify: false });
  }
  async function saveSundayMatch(match) {
    if (!loaded || profileSaving || !(await flushPendingWrites())) return false;
    if (match.date < today) { toast('Past planning stays archived. Edit actual match activity in History.'); return false; }
    const current = profileRef.current;
    if (!['9', '10'].includes(current.masterProgram?.revision)) return false;
    const settings = saveCalendarMatch(current.masterProgram, match);
    // Only a date-based recommendation changes. Recorded and active workouts
    // remain separate snapshots, and intentional date edits remain reviewable.
    return saveProfile({ ...current, masterProgram: settings }, { notify: false, checkpoint: true });
  }
  async function upgradeProgram(options) {
    if (!(await flushPendingWrites())) return false;
    const saved = await saveProfile(upgradeMasterProgram(profile, Date.now(), options), { notify: false, checkpoint: true });
    if (saved) toast.success('V13.1 ready. Your cycle and workout records stay.');
    return saved;
  }
  async function restorePreviousProgram() {
    if (!(await flushPendingWrites())) return false;
    const saved = await saveProfile(restorePreviousMasterProgram(profile), { notify: false, checkpoint: true });
    if (saved) toast.success('Previous program restored.');
    return saved;
  }
  function saveBaseWeek(plan, updates = {}) {
    if (dateSchedule) {
      const base = createRecommendedMasterPlan(profile.masterProgram, selectedMasterMatch);
      plan = plan.map((day, index) => JSON.stringify(day) === JSON.stringify(editableWeekPlan[index]) ? day : {
        ...day, programRevision: masterSettings.revision, programSessionId: base[index].programSessionId, customizedForProgram: masterSettings.revision,
      });
    }
    if (!profile.masterProgram || !selectedMasterMatch) return saveProfile({ ...profile, ...updates, plan });
    const weekendStart = v10 ? 6 : 5;
    return saveProfile({ ...profile, ...updates, plan: [...plan.slice(0, weekendStart), ...profile.plan.slice(weekendStart)], masterMatchWeekend: plan.slice(5) });
  }
  async function startCustomWorkout(template, returnToBuilder = false) {
    void restAudio.unlock();
    if (!loaded || loadError || profileSaving || startingMainRef.current) return false;
    if (sessionsRef.current.some(session => session.status === 'active') || editingHistoryId) {
      toast('Finish your current workout first.'); return false;
    }
    if (!(await flushPendingWrites())) return false;
    const { id: _id, ...workout } = template;
    const guidance = effectiveTrainingGuidance(profileRef.current);
    const plan = applyTrainingGuidance(workout, guidance);
    // Starting a template makes a transient session, never a date edit or a
    // recurring-plan update. Cancelling preparation leaves those sources intact.
    if (adaptivePlan && plan.kind === 'strength') {
      setPreWorkoutContext({ date: selectedDate, day: selectedDay, slot: selectedSlot, plan, transient: true, templateWorkout: true,
        ...(returnToBuilder ? { customWorkout: structuredClone(workout) } : {}) });
      setWorkoutChooserOpen(false); setTab('train'); return true;
    }
    const started = await beginWorkoutPreparation({ date: selectedDate, day: selectedDay, slot: selectedSlot,
      plan, transient: true, templateWorkout: true, guidanceAtPreparation: guidance,
      ...(returnToBuilder ? { customWorkout: structuredClone(workout) } : {}) }, false);
    if (started) { setWorkoutChooserOpen(false); setTab('train'); }
    return started;
  }
  async function saveWorkoutReadiness(entry) {
    await performance.saveReadiness(entry);
    const current = sessionsRef.current.find(row => row.id === currentSession?.id);
    if (!current) return;
    const next = easeRemainingWork(current, entry);
    if (next === current) return;
    await customizeSession(next);
    toast('Remaining work eased. Skip any further jumps.');
  }
  async function customizeSession(next) {
    // The customizer may insert sets or swap in a new exercise mid-session.
    // Seed only fresh rows, never existing drafts on a reorder or refresh.
    if (next.status === 'active' && currentSession?.id === next.id) {
      const known = new Set(currentSession.exercises.flatMap(exercise => exercise.logs.map(log => log.id)));
      next = { ...next, exercises: next.exercises.map(exercise => ({ ...exercise,
        logs: exercise.logs.map((log, index) => {
          if (known.has(log.id) || log.done) return log;
          const prior = comparablePrevious(exercise, next.date, next.id, log.originalSetIndex ?? index);
          if (!prior && log.inputSources?.kg !== 'history' && log.inputSources?.reps !== 'history') return log;
          const { inputSources, ...row } = log;
          return { ...row, ...initialSetDraft(exercise, prior?.log) };
        }),
      })) };
    }
    queueSession(SessionSchema.parse(coachSession(next, sessionsRef.current)), true);
    if (!(await flushPendingWrites())) throw new Error('Your workout could not save. Retry before making another change.');
  }
  async function saveNutritionProfile(values) {
    const { bodyWeightKg, ...nutrition } = values;
    if (!(await saveProfile({ ...profile, bodyWeight: bodyWeightKg, nutrition }))) {
      throw new Error(`Your nutrition profile could not be saved. Check the values or reload and retry.`);
    }
    return true;
  }
  const volleyballSchedule = masterSettings?.athleteCalendar?.practice ?? profile.volleyballSchedule ?? (establishedProfile ? DEFAULT_PROFILE.volleyballSchedule : { days: [], startTime: ``, endTime: ``, timeZone: `Europe/Berlin` });
  async function saveAthleteCalendar(calendar) {
    if (!elite || activeSession) return false;
    const previous = masterSettings.athleteCalendar ?? initialCalendar(volleyballSchedule);
    const plan = changedWeek(previous, calendar) ? arrangeAthleteWeek(profile.plan, calendar) : profile.plan;
    return saveProfile({ ...profile, plan, masterProgram: { ...profile.masterProgram, athleteCalendar: calendar } }, { checkpoint: true });
  }
  async function saveVolleyballSchedule(schedule) {
    const plan = profile.plan.map((day, index) => schedule.days.includes(index)
      ? { ...day, note: day.note.replace(/\b\d{2}:\d{2}[–-]\d{2}:\d{2}/g,
        `${schedule.startTime}–${schedule.endTime}`) }
      : day);
    if (!(await saveProfile({ ...profile, plan, volleyballSchedule: schedule }))) {
      throw new Error(`Your training times could not be saved. Reload and retry.`);
    }
  }
  let actionsRef = React.useRef({
    start: startWorkout,
    flush: flushPendingWrites,
    changeExercise: updateExercise,
  });
  actionsRef.current = {
    start: startWorkout,
    flush: flushPendingWrites,
    changeExercise: updateExercise,
  };
  let trainingStateRef = React.useRef({
    sessions: sessions,
    profile: profile,
    loaded: loaded,
    day: selectedDay,
    selectedDate: selectedDate,
  });
  trainingStateRef.current = {
    sessions: sessions,
    profile: profile,
    loaded: loaded,
    day: selectedDay,
    selectedDate: selectedDate,
  };
  React.useEffect(() => {
    mountedRef.current = !0;
    loadWorkouts();
    setNow(Date.now());

    let n = (e) => {
      (pendingWritesRef.current.size || activeWriteRef.current) &&
        (e.preventDefault(), (e.returnValue = ``));
    };
    let r = () => {
      setNow(Date.now());
      document.visibilityState === `hidden` && actionsRef.current.flush();
    };
    const flushOnPageHide = () => { void actionsRef.current.flush(); };
    return (
      window.addEventListener(`beforeunload`, n),
      window.addEventListener(`pagehide`, flushOnPageHide),
      document.addEventListener(`visibilitychange`, r),
      window.addEventListener(`pageshow`, r),
      window.addEventListener(`focus`, r),
      () => {
        mountedRef.current = !1;
        window.removeEventListener(`beforeunload`, n);
        window.removeEventListener(`pagehide`, flushOnPageHide);
        document.removeEventListener(`visibilitychange`, r);
        window.removeEventListener(`pageshow`, r);
        window.removeEventListener(`focus`, r);
        saveTimeoutRef.current && clearTimeout(saveTimeoutRef.current);
      }
    );
  }, []);
  React.useEffect(() => {
    // Explicitly continuing the same saved timer in another window transfers
    // its alarm. The older window must not notify or Undo on the new owner's
    // behalf; no training data is changed by this coordination.
    const transferred = event => {
      if (![WORKOUT_CONTINUITY_KEY, STORAGE_KEY].includes(event.key)) return;
      try {
        if (event.key === STORAGE_KEY) {
          const next = JSON.parse(event.newValue ?? 'null'), previous = JSON.parse(event.oldValue ?? 'null');
          const current = sessionsRef.current.find(session => session.status === 'active');
          if (!current && !restOwner.current && !lastSetReceipt.current) return;
          const saved = next?.sessions?.find(row => row.session?.id === current?.id)?.session;
          const stillDone = target => !target || saved?.status === 'active' && saved.startedAt === current?.startedAt
            && saved.id === target.sessionId && saved.exercises.some(exercise => exercise.key === target.exerciseKey
              && exercise.logs.some(log => log.id === target.setId && log.done));
          const sameGeneration = next?.restoreGeneration === previous?.restoreGeneration;
          if (sameGeneration && saved?.status === 'active' && saved.startedAt === current?.startedAt
            && stillDone(restOwner.current) && stillDone(lastSetReceipt.current)) return;
          // A different restore generation invalidates old transient controls,
          // even when the imported backup retains the same workout identifiers.
        } else {
          if (!event.newValue) return;
          const controls = readWorkoutContinuity(window.localStorage);
          if (!controls || controls.ownerId === continuityOwner.current
            || controls.sessionId !== sessionsRef.current.find(session => session.status === 'active')?.id) return;
        }
        restOwner.current = null; saveRestOwner(null);
        lastSetReceipt.current = null; saveCompletionReceipt(null);
        restDeadlineRef.current = null; setRestDeadline(null); setRestFinished(null);
        setSavedWorkoutControls(readWorkoutContinuity(window.localStorage));
      } catch { /* Ignore invalid optional metadata. */ }
    };
    window.addEventListener('storage', transferred);
    return () => window.removeEventListener('storage', transferred);
  }, []);
  // Safari throttles suspended pages. Recalculate from real deadlines on return;
  // avoid repainting the whole phone UI every second when no timer is running.
  // A paused workout in a fresh tab can still have a running saved rest.
  // Show its live deadline without taking over the other tab's controls.
  const pendingRest = savedWorkoutControls?.sessionId === activeSession?.id &&
    savedWorkoutControls?.deadline != null && savedWorkoutControls.deadline > now;
  const clockRunning = restEndsAt !== null || pendingRest || !!activeSession && (
    activeSession.runningSince !== null || activeSession.exercises.some(exercise => exercise.runningSince !== null)
  );
  React.useEffect(() => {
    let timeout;
    const tick = () => {
      setNow(Date.now());
      // Align idle updates to the next minute, including midnight. A fixed
      // minute interval from mount could leave Today on yesterday for 59 sec.
      timeout = window.setTimeout(tick, clockRunning ? 1000 : 60000 - Date.now() % 60000);
    };
    const refresh = () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      timeout = undefined;
      if (document.visibilityState === 'hidden') return;
      tick();
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [clockRunning]);
  async function loadReportNutrition() {
    try {
      const saved = await requestLocal(`/api/nutrition`);
      setReportNutrition(saved.records);
      setReportNutritionError(``);
    } catch (error) {
      setReportNutrition(undefined);
      setReportNutritionError(error instanceof Error ? error.message : `Nutrition logs could not load.`);
    }
  }
  React.useEffect(() => {
    if (loaded && [`today`, `progress`].includes(tab)) void loadReportNutrition();
  }, [tab, loaded, today]);
  void 0;
  // Strength-chart derivations are unrelated to Today and active-set inputs.
  const showStrengthHistory = tab === 'progress' && progressView === 'strength';
  const allExercises = React.useMemo(() => showStrengthHistory ? Array.from(
    new Map(
      [
        ...completedSessions.flatMap((e) => e.exercises),
        ...profile.plan.flatMap((e) => [
          ...e.exercises,
          ...(e.extraSession?.exercises ?? []),
        ]),
      ].map((e) => [exercisePerformanceIdentity(e), e]),
    ).values(),
  ) : [], [showStrengthHistory, completedSessions, profile.plan]);
  let progressExercise =
    allExercises.find((e) => exercisePerformanceIdentity(e) === progressExerciseKey || (e.exerciseId ?? e.key) === progressExerciseKey) ?? allExercises[0];
  const exerciseSessions = React.useMemo(() => completedSessions
    .filter((e) =>
      e.exercises.some(
        (e) => progressExercise && areComparableExercises(e, progressExercise) && e.logs.some((e) => e.done),
      ),
    )
    .reverse(), [completedSessions, progressExercise]);
  const chartData = React.useMemo(() => exerciseSessions
    .slice(-12)
    .filter(
      (e) =>
        !progressExercise?.measurement ||
        bestMeasurement(
          e.exercises.find((e) => areComparableExercises(e, progressExercise)),
        ) !== null,
    )
    .map((e) => {
      let t = e.exercises.find((e) => areComparableExercises(e, progressExercise));
      return {
        date: formatDate(e.date, !0),
        value: recordedExerciseChartValue(t),
      };
    }).filter(point => point.value !== null), [exerciseSessions, progressExercise]);
  let chartMetricLabel = progressExercise?.measurement
    ? measurementLabel(progressExercise)
    : progressExercise?.mode === `weight`
      ? `Top weight · kg`
      : progressExercise?.mode === `timed`
        ? `Total time · sec`
        : `Total reps`;
  function previousIndex() {
    return previousLookup.index ??= new PreviousPerformanceIndex(previousLookup.history);
  }
  function comparablePrevious(exercise, date, excludedId, setIndex) {
    return previousIndex().find(exercise, date, excludedId, setIndex);
  }

  function volleyballIsSoon(date = today) {
    const calendar = masterSettings?.athleteCalendar;
    if (date !== today) return !!courtAt(calendar, date, volleyballSchedule);
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(now));
    const current = courtAt(calendar, today, volleyballSchedule);
    const tomorrow = courtAt(calendar, moveDate(today, 1), volleyballSchedule);
    return !!(current && current.endTime >= clock || tomorrow && tomorrow.startTime <= clock);
  }
  function openPlan() { setMoreView(`plan`); setTab(`more`); }
  function openProgramConfiguration() {
    openPlan();
    requestAnimationFrame(() => {
      const options = document.querySelector('.native-program-options');
      if (options) { options.open = true; options.scrollIntoView({ block: 'start' }); }
    });
  }
  function reviewV10() { setV10Review({ version: profileVersionRef.current, date: today }); }
  async function applyV10Program(setup) {
    if (!(await flushAllWrites())) return false;
    const fresh = await requestTracker();
    if (v10Review.date !== today || v10Review.version !== profileVersionRef.current || fresh.profileVersion !== v10Review.version) {
      throw new Error('Your setup or date changed. Close and review the plan again.');
    }
    const next = v10Review.elite ? upgradeToV12(profileRef.current, today, Date.now(), setup) : upgradeToV10(profileRef.current, today, Date.now(), v10Review.adaptive);
    const saved = await saveProfile(next, { notify: false, checkpoint: true });
    if (saved) { toast.success((v10Review.elite ? 'V12' : v10Review.adaptive ? 'V11' : 'V10') + ' applied. You can restore the previous programme in Training plan.'); setV10Review(null); }
    return saved;
  }
  function reviewProgram() {
    if (!profile.masterProgram) { setV10Review({ version: profileVersionRef.current, date: today, elite: true }); return; }
    reviewV9Program();
  }
  function reviewV9Program() { v9ReviewVersion.current = profileVersionRef.current; setV9UpgradeOpen(true); }
  async function applyV9Program(options) {
    if (!(await flushAllWrites())) return false;
    const fresh = await requestTracker();
    if (v9ReviewVersion.current !== profileVersionRef.current || fresh.profileVersion !== v9ReviewVersion.current) {
      throw new Error('Your setup changed after this review. Close and review V9 again; nothing was replaced.');
    }
    const activeDates = [...new Set(fresh.sessions.filter(record => record.session.status === 'active').map(record => record.session.date))];
    const next = upgradeToV9(profileRef.current, today, Date.now(), { ...options, activeDates });
    const saved = await saveProfile(next, { notify: false, checkpoint: true });
    if (saved) { toast.success('V9 applied to upcoming workouts. Saved workouts and settings stay.'); setV9UpgradeOpen(false); }
    return saved;
  }
  function returnToProgress() {
    const view = progressReturn?.view ?? `overview`;
    setProgressReturn(null); setProgressView(view); setTab(`progress`);
    requestAnimationFrame(() => document.querySelector('[aria-label="Chart metric"] button[aria-pressed="true"]')?.focus({ preventScroll: true }));
  }
  function logBodyWeightFromProgress() {
    setProgressReturn({ kind: `nutrition`, view: progressView });
    setNutritionAction(`weight`); setTab(`nutrition`);
  }
  async function openStrengthFromProgress() {
    if (!loaded || loadError || profileSaving || !(await flushPendingWrites())) return;
    setProgressReturn({ kind: `train`, view: progressView }); setEditingHistoryId(null);
    if (!activeSession) {
      // Select an existing scheduled session; viewing it creates no records and
      // never changes the athlete's plan, actual training date or prescription.
      const dates = Array.from({ length: 7 }, (_, offset) => dateKey(addDays(new Date(`${today}T12:00:00`), offset)));
      const next = dates.map(date => workoutForDate(date)).find(context => context.plan.kind === `strength`
        && context.plan.exercises.some(exercise => !exercise.optionalWork));
      selectTrainingDate(next?.date ?? today);
      if (!next) setWorkoutChooserOpen(true);
    }
    setTab(`train`);
  }
  const trainingDefaultsDirty = settingsDraft.bodyWeight !== profile.bodyWeight || settingsDraft.restSeconds !== profile.restSeconds;
  function openSettings(section = null) {
    setGuidanceOpen(false); setRecoveryOpen(false);
    setSettingsSection([`training`, `appearance`, `data`].includes(section) ? section : null);
    setSettingsDraft({ bodyWeight: profile.bodyWeight, restSeconds: profile.restSeconds });
    setSettingsOpen(true);
  }
  function reviewTrainingGuidance() { openSettings(`training`); setGuidanceOpen(true); }
  function openRecoveryObservations() {
    setPerformanceAction(undefined); setProgressView('details'); setTab('progress');
    requestAnimationFrame(() => {
      const details = document.querySelector('.sprint-readiness');
      if (details) { details.open = true; details.scrollIntoView({ block: 'start' }); }
    });
  }
  function reviewSetupRecovery() { openSettings(`data`); setRecoveryOpen(true); }
  function saveTrainingGuidance(guidance) {
    return saveProfile({ ...profile, trainingGuidance: guidance,
      ...(profile.masterProgram ? { masterProgram: { ...profile.masterProgram, clearance: guidance } } : {}) }, { notify: false, checkpoint: true });
  }
  async function resetPlannedDate() {
    const context = dayResetContext;
    await profileSaveQueue.current;
    const fresh = await requestTracker();
    if (!context || context.profileVersion !== profileVersionRef.current || context.profileVersion !== fresh.profileVersion) throw new Error('Your setup changed after this review. Close and review the current date again.');
    if (sessionsRef.current.some(session => session.status === 'active') || fresh.sessions.some(record => record.session.status === 'active')) throw new Error('Finish your active workout before changing the date prescription.');
    const latest = profileRef.current;
    if (!findSessionDraft(latest.sessionDrafts, context.date, context.slot)) throw new Error('This date no longer has a saved edit. Close this review and open the current workout.');
    return saveProfile({ ...latest, sessionDrafts: latest.sessionDrafts.filter(draft => draft.date !== context.date || draft.slot !== context.slot) }, { checkpoint: true });
  }
  const weekSelector = <div className="compact-week">
          <div className={`week-heading`}>
            <div className={`week-control`}>
              <button
                className={`icon-button`}
                aria-label={`Previous week`}
                onClick={() => setWeekStart(addDays(weekStart, -7))}
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                {formatDate(dateKey(weekStart), !0)}
                {` – `}
                {formatDate(dateKey(addDays(weekStart, 6)), !0)}
              </span>
              <button
                className={`icon-button`}
                aria-label={`Next week`}
                onClick={() => setWeekStart(addDays(weekStart, 7))}
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <button
              className={`text-button`}
              onClick={() => {
                selectTrainingDate(berlinDate());
              }}
            >{`Today`}</button>
          </div>
          <div className={`week-strip`} aria-label={`Choose a training day`}>
            {scheduledPlan.map((e, t) => {
              let n = dateKey(addDays(weekStart, t));
              let r = completedSessions.some((e) => e.date === n);
              let i = currentSession
                ? currentSession.date === n
                : selectedDay === t;
              return (
                <button
                  className={`day-cell ${i ? `selected` : ``} ${n === today ? `today` : ``}`}
                  aria-pressed={i}
                  onClick={() => {
                    if (activeSession) {
                      toast(
                        `Finish your current workout before choosing another day.`,
                      );
                      return;
                    }
                    setSelectedDay(t);
                    setEditingHistoryId(null);
                  }}
                  key={t}
                >
                  <span className={`day-top`}>
                    {WEEKDAYS[t].slice(0, 3)}
                    {r ? (
                      <Check size={14} />
                    ) : (
                      <span className={`today-mark`} />
                    )}
                  </span>
                  <strong>{addDays(weekStart, t).getDate()}</strong>
                  <span className="calendar-kind" aria-hidden="true">{r ? 'Done' : e.kind === 'sport' ? 'Sport' : e.kind === 'recovery' ? 'Easy' : e.exercises.length ? 'Gym' : 'Off'}</span>
                  <span className={`day-name`}>{shortSessionName(e.name)}</span>
                  <span className={`day-type ${e.kind}`}>
                    {sessionKindLabel(e.kind)}
                  </span>
                </button>
              );
            })}
          </div>
  </div>;
  return (
    <Tabs value={tab} onValueChange={setTab} orientation={wideLayout ? 'vertical' : 'horizontal'} className={`app-shell ${currentSession && tab === `train` ? `is-training` : ``} ${restEndsAt !== null ? `has-rest` : ``}`}>
      <Toaster
        position={`top-center`}
        theme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'}
        richColors={false}
        closeButton
        duration={3000}
        offset={{ top: `calc(env(safe-area-inset-top, 0px) + 80px)` }}
        mobileOffset={{ top: `calc(env(safe-area-inset-top, 0px) + 72px)`, left: 16, right: 16 }}
      />
      <AlertDialog
        open={deleteCandidate !== null}
        onOpenChange={(e) => {
          !e && !mutatingRecordId && setDeleteCandidate(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Delete this workout?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteCandidate?.name}
              {deleteCandidate ? ` · ${formatDate(deleteCandidate.date)}` : ``}
              {`. This removes it from your history and progress. You can restore it from Recently deleted.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={mutatingRecordId !== null}
            >{`Keep workout`}</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutatingRecordId !== null}
              onClick={(e) => {
                e.preventDefault();
                deleteCandidate &&
                  changeSessionStatus(deleteCandidate.id, `deleted`);
              }}
            >
              {mutatingRecordId ? `Deleting…` : `Delete workout`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
        <BottomNavigation onSelect={(next) => { setProgressReturn(null); if (next === `more`) setMoreView(`menu`); if (next === `progress`) setProgressView(`overview`); }} items={[
          { value: `today`, label: `Today`, icon: <House /> },
          { value: `train`, label: `Train`, icon: <Dumbbell /> },
          { value: `progress`, label: `Progress`, icon: <ChartColumn /> },
          { value: `more`, label: `You`, icon: <UserRound /> },
        ]} />
      <main className={`workspace workspace--${tab === 'more' ? moreView : tab} ${tab === 'train' && currentSession ? 'workspace--training' : ''}`}>
        {pilot && <PilotTools screen={tab === 'train' && currentSession ? 'Active workout' : tab} flush={flushAllWrites} />}
        <PageHeader title={tab === `today` ? `Today` : tab === `train` ? `Train` : tab === `progress` ? progressView === 'journey' ? 'Training journey' : progressView === 'history' ? 'History' : progressView === 'strength' ? 'Strength' : progressView === 'week' ? 'Your week' : progressView === 'details' ? 'Performance' : 'Progress' : moreView === `nutrition` ? `Nutrition` : moreView === `plan` ? `Training plan` : moreView === `routine` ? `Routine` : moreView === `workouts` ? `My workouts` : `You`}
          action={tab === `train` && !currentSession ? <button type="button" className="icon-button" aria-label="Weekly plan" onClick={openPlan}><ListChecks size={21} /></button> : undefined}
          back={progressReturn && ((tab === `train` && progressReturn.kind === `train`) || (tab === `more` && moreView === `nutrition` && progressReturn.kind === `nutrition`)) ? <button className="text-button" onClick={returnToProgress}><ArrowLeft size={17} />Back to Progress</button> : tab === `more` && moreView !== `menu` ? <button className="text-button" onClick={() => setMoreView(`menu`)}><ArrowLeft size={17} />You</button> : tab === `progress` && progressView !== `overview` ? <button className="text-button" onClick={() => { setProgressView(`overview`); setPerformanceAction(undefined); }}><ArrowLeft size={17} />Progress</button> : undefined}
          subtitle={tab === `today` ? new Date(`${today}T12:00:00`).toLocaleDateString(`en-GB`, { weekday: `long`, day: `numeric`, month: `long` }) : undefined} />
        {(saving || profileSaving) && <span className="sr-only" role="status">Saving…</span>}
        {loadError && !(tab === `more` && moreView === `nutrition`) && (
          <div className={`error-banner`} role={`alert`}>
            <p>{loadError}</p>
            <div>
              <button
                className={`btn btn-small`}
                onClick={() =>
                  loaded ? void flushPendingWrites() : void loadWorkouts()
                }
              >{`Retry`}</button>
              <button type="button" className="text-button" onClick={reviewSetupRecovery}>Recover settings or plan</button>
            </div>
          </div>
        )}
        <TabsContent value="today">
          {activeSession && savedWorkoutControls?.sessionId === activeSession.id && savedWorkoutControls.deadline != null && restEndsAt === null &&
            <button type="button" className="text-button" onClick={() => { resumeWorkoutControls(); setTab('train'); }}>
              {savedWorkoutControls.deadline > now ? 'Resume rest · ' + formatElapsedTime(savedWorkoutControls.deadline - now) : 'Rest finished · resume workout'}
            </button>}
          <TodayView athleteMode={athleteMode} date={today} plan={todayPaused ?? todayContext.plan} onResetPreparation={todayPaused ? resetPreparation : undefined} session={activeSession?.date === today ? activeSession : undefined} otherSession={activeSession?.date !== today ? activeSession : undefined} completed={todayCompletedSession} now={now}
            prescription={todayPrescription} readinessFeeling={getDailyReadiness(masterSettings, today)}
            activities={activityRecords} nutrition={reportNutrition} volleyballSchedule={volleyballSchedule} calendar={masterSettings?.athleteCalendar}
            sessions={sessions} weeklyPlan={currentWeekPlan} performance={performance.data} bodyWeight={profile.bodyWeight} today={today}
            programOffer={athleteMode ? programOffer : null} onReviewProgram={reviewTrainingGuidance} blockComplete={masterBlockComplete && !dateSchedule} programLabel={todayMasterWeek ? `Week ${todayMasterWeek} · ${programmePhase(todayMasterWeek, masterSettings?.revision, elite)}` : masterBlockComplete ? 'Block complete' : undefined} scheduledEvents={athleteMode ? masterScheduledEvents(profile.masterProgram, today) : []}
            onProgress={() => { setProgressView('overview'); setTab('progress'); }}
            disabled={!loaded || saving || profileSaving || !!loadError} onPreview={() => openPreview(todayContext)} onStart={() => startWorkout(todayContext)} onTrain={() => { setEditingHistoryId(null); if (!activeSession) selectTrainingDate(today); setTab(`train`); }} onBrowseTrain={() => setTab(`train`)}
            onViewLog={setSelectedHistory} onNutrition={() => setTab(`nutrition`)} onPlan={() => masterBlockComplete ? openProgramConfiguration() : openPlan()}
            onActivity={() => setTodayActivitiesOpen(true)} previous={exercise => {
              const prior = previousPerformance(exercise, previousIndex(), today);
              return prior ? `${prior.label} · ${prior.date}` : undefined;
            }} />
          {!activeSession && loaded && completedSessions.length > 0 && <BackupReminder latest={Math.max(...completedSessions.map(row => row.finishedAt ?? row.startedAt))} onOpen={() => openSettings('data')} />}
        </TabsContent>
        <TabsContent value={`train`}>
          {activeSession && !editingHistoryId && savedWorkoutControls?.sessionId === activeSession.id && restEndsAt === null && <div className="workout-controls-recovery" role="region" aria-label="Saved workout controls">
            <span>{savedWorkoutControls.deadline !== null ? 'Rest · ' + formatElapsedTime(Math.max(0, savedWorkoutControls.deadline - now)) : 'Workout saved.'} Resume here to move controls from the previous tab.</span>
            <button type="button" className="text-button" onClick={resumeWorkoutControls}>{savedWorkoutControls.deadline !== null ? 'Resume saved rest' : 'Restore workout controls'}</button>
          </div>}
          <TrainingPlanWorkspace active={!!currentSession || !selectedPlan.exercises.length}>
          {!currentSession && weekSelector}
          <div className={`workout-grid`}>
            <section className={`workout-main`}>
              {!currentSession && scheduledPlan[selectedDay].extraSession && (
                <div
                  className={`session-choice`}
                  role={`group`}
                  aria-label={WEEKDAYS[selectedDay] + ' session'}
                >
                  <button
                    className={extraSessionVisible ? `` : `chosen`}
                    aria-pressed={!extraSessionVisible}
                    onClick={() => setExtraSessionVisible(!1)}
                  >{`Volleyball · ${courtAt(masterSettings?.athleteCalendar, selectedDate, volleyballSchedule)?.startTime ?? volleyballSchedule.startTime}`}</button>
                  <button
                    className={extraSessionVisible ? `chosen` : ``}
                    aria-pressed={extraSessionVisible}
                    onClick={() => setExtraSessionVisible(!0)}
                  >{profile.masterProgram ? `Technique · ${scheduledPlan[selectedDay].extraSession.durationRange ?? '8–15 min'}` : `Jump primer · 16:15`}</button>
                </div>
              )}

              {dayCompletedSession && !currentSession && (
                <div className={`completed-banner`}>
                  <CheckCheck size={18} />
                  <span>
                    {'Recorded · '}
                    {dayCompletedSession.name}
                    {dayCompletedSession.kind === 'strength' && ' · ' + completedSets(dayCompletedSession) + (completedSets(dayCompletedSession) === 1 ? ' set' : ' sets')}
                  </span>
                  <button
                    className={`text-button`}
                    onClick={() => setSelectedHistory(dayCompletedSession)}
                  >{`View log`}</button>
                </div>
              )}
              {dayCompletedSession && !currentSession && <button className="text-button" type="button" aria-expanded={repeatDay === dayCompletedSession.id}
                onClick={() => setRepeatDay(repeatDay === dayCompletedSession.id ? null : dayCompletedSession.id)}>
                {repeatDay === dayCompletedSession.id ? 'Hide planned workout' : 'Review plan or train again'}</button>}
              <section hidden={!!dayCompletedSession && !currentSession && repeatDay !== dayCompletedSession.id} className={`session-card native-session ${currentSession ? 'session-card--active' : ''} ${editingHistoryId ? 'native-session--editing' : ''}`}>
                {!currentSession && <SessionLines />}
                <div className="native-session-overview"><p className="session-tag">
                  {!currentSession && <SessionMarker kind={selectedReferencePlan.kind} />}{editingHistoryId ? 'Editing saved workout' : activeSession ? 'Session in progress' : `${WEEKDAYS[selectedDay]} · ${formatDate(selectedDate, true)}`}</p>
                  <h2 className={workoutTitle(currentSession ?? selectedReferencePlan).length > 30 ? 'native-session-title--long' : undefined}>{currentSession?.coaching ? workoutTitle(currentSession).replace(/^Short · Modified — /, 'Short · ') : workoutTitle(currentSession ?? selectedReferencePlan)}</h2>
                  {!currentSession && <p className="session-purpose-line">{getSessionPurpose(selectedReferencePlan, selectedDay).subtitle}</p>}
                  <p className="native-session-prescription">{currentSession ? currentSession.kind === 'sport' ? 'On court · reflect after training' : currentSession.kind === 'recovery' && !totalSets ? `${cooldownItems.filter(step => step.done).length} / ${cooldownItems.length} movements complete` : `${doneSets} / ${totalSets} sets complete`
                    : selectedReferencePlan.kind === 'recovery' ? `${selectedPrescription.duration} · mobility & stretching`
                    : selectedReferencePlan.kind === 'sport' ? /match/i.test(selectedReferencePlan.name) ? `Match · ${selectedReferencePlan.startTime ?? 'time not set'} · record actual duration` : `${volleyballSchedule.startTime}–${volleyballSchedule.endTime} · on court`
                    : !selectedReferenceExercises.length ? 'No exercises planned'
                    : `${selectedReferenceExercises.length} ${selectedReferenceExercises.length === 1 ? 'exercise' : 'exercises'} · ${selectedPrescription.workingSets} ${selectedPrescription.workingSets === 1 ? 'set' : 'sets'} · ${selectedPrescription.duration}`}</p>
                  {selectedPaused && <button className="text-button" type="button" onClick={resetPreparation}>Warm-up saved · Reset preparation</button>}
                  {!currentSession && ['9', '10'].includes(selectedPlan.programRevision) && selectedAdjusted && <button type="button" className="coach-adjustment-link" onClick={() => openPreview()}><span><strong>Adjusted recommendation</strong><small>{selectedPrescription.mandatoryExercises} {selectedPrescription.mandatoryExercises === 1 ? 'exercise' : 'exercises'} · {selectedPrescription.workingSets} {selectedPrescription.workingSets === 1 ? 'set' : 'sets'} · {selectedPrescription.duration}</small></span><ChevronRight size={16} /></button>}
                </div>
                <div className="native-session-actionbar">{activeSession && <span className="session-clock"><Clock3 size={14} />{formatElapsedTime(sessionDuration(activeSession, now))}</span>}
                  {editingHistoryId ? (
                    <button
                      className={`btn lime`}
                      onClick={() => setEditingHistoryId(null)}
                    >
                      <Check size={18} />
                      {` Done editing`}
                    </button>
                  ) : activeSession ? (
                    <div className={`session-actions`}>
                      <button
                        className={`btn btn-outline-light icon-only`}
                        aria-label={
                          activeSession.runningSince === null
                            ? `Resume workout`
                            : `Pause workout`
                        }
                        onClick={toggleWorkoutTimer}
                      >
                        {activeSession.runningSince === null ? (
                          <Play size={18} />
                        ) : (
                          <Pause size={18} />
                        )}
                      </button>
                      <button
                        className={`btn secondary`}
                        ref={reviewWorkout} aria-label="Finish workout"
                        onClick={() => {
                          const actualSport = activeSession.programRevision === '10' && activeSession.kind === 'sport';
                          const sportLog = actualSport && activeSession.exercises[0]?.logs[0];
                          const minutes = sportLog?.done && sportLog.seconds > 0
                            ? Math.round(sportLog.seconds / 6) / 10
                            : Math.round(sessionDuration(activeSession) / 6000) / 10;
                          setFinishMinutes(actualSport && minutes < 1 ? '' : String(Math.max(1, minutes)));
                          setWatchCalories(
                            activeSession.watchCalories === null
                              ? ``
                              : String(activeSession.watchCalories),
                          );
                          setFinishOpen(!0);
                        }}
                      >
                        <Check size={18} />
                        {` Finish`}
                      </button>
                    </div>
                  ) : (
                    <div className="train-plan-actions">
                    <button type="button" className="btn train-plan-preview" disabled={!loaded || !!loadError} onClick={() => openPreview()}>View workout</button>
                    <button
                      className={`btn lime`}
                      disabled={
                        !loaded ||
                        saving ||
                        !!loadError ||
                        (selectedWorkingExercises.length === 0 && selectedPlan.kind !== `recovery`)
                      }
                      onClick={() => startWorkout()}
                      aria-label={dayCompletedSession ? 'Start another workout' : selectedAdjusted && ['9', '10'].includes(selectedPlan.programRevision) ? 'Start adjusted workout' : undefined}
                    >
                      <Play size={18} />
                      {dayCompletedSession ? 'Start another' : selectedAdjusted && ['9', '10'].includes(selectedPlan.programRevision) ? 'Start adjusted' : selectedPlan.kind === 'recovery' ? 'Start recovery' : 'Start workout'}
                    </button>
                    </div>
                  )}
                </div>
                {editingHistoryId ? (
                  <p className={`editing-save-note`}>{`Changes save automatically. Extra activities below are logged for ${formatDate(workoutDate)}, ${workoutDate.slice(0, 4)}.`}</p>
                ) : currentSession ? (
                  totalSets > 0 && <Progress
                    className={`workout-progress`}
                    value={totalSets ? (doneSets / totalSets) * 100 : 0}
                    aria-label={`Completed sets`}
                  />
                ) : (
                  <details className="session-note"><summary>Session focus</summary><p>{getSessionPurpose(selectedPlan, selectedDay).focus}</p><p>Intensity · {getSessionPurpose(selectedPlan, selectedDay).intensity}</p><p>{getSessionPurpose(selectedPlan, selectedDay).fatigue}</p><p>{selectedPlan.note}</p></details>
                )}
              </section>
              {!currentSession && programOffer && <button type="button" className="program-review-row" onClick={reviewProgram}><span>{programOffer}</span><strong>Review plan<ChevronRight size={17} aria-hidden="true" /></strong></button>}
              {!currentSession && !v10 && masterSettings?.revision === '9' && <button type="button" className="program-review-row" onClick={reviewV10}><span>V10 Volleyball Athlete Programme</span><strong>Preview V10<ChevronRight size={17} /></strong></button>}
              {!currentSession && dateSchedule && selectedDate >= masterSettings.startDate && <>
                {selectedDay === 6 && <SundayMatchSchedule elite={elite} lowerOnSunday={v10 && !elite} date={selectedDate} match={getCalendarMatch(masterSettings, selectedDate)} disabled={!loaded || profileSaving || !!loadError}
                  readOnlyReason={selectedDate < today ? 'Past planning stays archived. Edit actual match activity in History.' : undefined} onSave={saveSundayMatch} />}
                {selectedDay === 5 && <button type="button" className="coach-weekend-link" onClick={() => selectTrainingDate(sundayForDate(selectedDate))}><span>Sunday match</span><strong>{selectedMasterMatch ? 'Scheduled' : 'Not scheduled'}<ChevronRight size={15} /></strong></button>}
              </>}
              {!currentSession && masterSettings?.revision !== '9' && masterWeek && <>
                <div className="master-day-note"><p><strong>{`Week ${masterWeek} · ${programmePhase(masterWeek, masterSettings?.revision, elite)}`}</strong><span>{selectedMasterMatch ? 'Sunday match week' : 'No Sunday match'}</span></p>{dayEvents.map(event => <p key={event.name}><strong>{event.name}</strong><span>{event.detail}</span></p>)}</div>
              </>}
              {!currentSession && <div className="workout-template-shortcuts" aria-label="Workout shortcuts"><button type="button" className="text-button" disabled={!loaded} onClick={() => setWorkoutChooserOpen(true)}>Saved workouts</button><button type="button" className="text-button" disabled={!loaded} onClick={() => openCustomWorkout(null, undefined, 'session')}><Plus size={16} aria-hidden="true" /> Create workout</button></div>}
              {!currentSession && !dateSchedule && masterWeek && <details className="workout-template-actions"><summary>Schedule options</summary><MasterProgramReadiness scheduleOnly settings={masterSettings} date={selectedDate} disabled={profileSaving || !loaded} onSave={saveMasterProgram} /></details>}
              {loggedJumpContacts && loggedJumpContacts.planned > 0 && <p className="master-contact-status" role="status" aria-label="Main jump contacts">{loggedJumpContacts.completed} / {loggedJumpContacts.planned} main contacts · from completed reps{loggedJumpContacts.completed >= loggedJumpContacts.planned ? ' · Ceiling reached; stop the jump block.' : ' · Ceiling, not a target to force.'}</p>}
              {currentSession ? (
                <React.Fragment>
                  {currentSession.kind === 'recovery' && !currentSession.exercises.length ? <section className="recovery-session" aria-label="Recovery session"><PreparationChecklist items={cooldownItems} preferences={profile.mobilityPreferences} phase="cooldown" kind="recovery" defaultOpen onToggle={(...args) => togglePreparation('cooldown', ...args)} /><WorkoutCustomizer availableEquipment={profile.trainingPreferences?.equipment} session={currentSession} directSwap={directSwap} onSwapHandled={setDirectSwap} selectedKey={exerciseActionKey} onSelectedKeyChange={setExerciseActionKey}
                    onChange={customizeSession} onSaveAs={saveCurrentAsWorkout}
                    readiness={performance.data?.readiness.find(row => row.date === currentSession.date)} onReadiness={saveWorkoutReadiness}
                    disabled={saving || !!loadError} /></section> : <>
                  {currentSession.kind === 'sport' && <section className="sport-reflection" aria-label="Volleyball reflection"><h3>How did training feel?</h3><p>What went well? One thing to work on next time.</p><label className="sr-only" htmlFor="volleyball-reflection">Volleyball reflection</label><textarea id="volleyball-reflection" maxLength={2000} placeholder="Energy, jumps, hitting, or one small win…" value={currentSession.notes} onChange={event => updateSession(session => ({ ...session, notes: event.target.value }))} /><TrainingExposureFields expanded={sessionIsV10} value={currentSession.trainingExposure} onChange={trainingExposure => updateSession(session => ({ ...session, trainingExposure }))} defaultSport={reflectionSport} disabled={saving || !!loadError} /></section>}
                  <SessionExerciseArea sport={currentSession.kind === 'sport'} editing={!!editingHistoryId}>
                  <FocusedWorkout key={currentSession.id} onFinish={() => reviewWorkout.current?.click()}
                  onAddSet={addWorkingSet}
                  onRampChange={(key, rampSets) => updateExercise(key, exercise => ({ ...exercise, rampSets }))}
                  onEndRest={restEndsAt !== null ? () => finishRest() : undefined}
                  onPain={currentSession.coaching && !editingHistoryId ? changePainStatus : undefined}
                  onLoadIncrementChange={(key, loadIncrementKg) => updateExercise(key, exercise => ({ ...exercise, loadIncrementKg }))} athleteMode={athleteMode} onEquipmentChange={(key, label) => updateExercise(key, exercise => editingHistoryId ? { ...exercise, equipmentLabel: label }
                    : changeDraftEquipment(exercise, label, (target, index) => comparablePrevious(target, currentSession.date, currentSession.id, index)))} sessionId={currentSession.id} coaching={currentSession.coaching} exercises={currentSession.exercises} now={now} editing={!!editingHistoryId}
                  sessions={completedSessions} date={currentSession.date}
                  context={{ readiness: performance.data?.readiness.find(row => row.date === currentSession.date),
                    readinessLevel: sessionFeeling, lowFatigueSession: reducedEffort,
                    volleyballWithin24Hours: currentSession.date === today && volleyballIsSoon() }}
                  onExerciseAction={setExerciseActionKey} onReplace={setDirectSwap}
                  previous={(exercise, index) => comparablePrevious(exercise, currentSession.date, currentSession.id, index)}
                  onSet={updateSet} onDone={markSetDone} onTimer={toggleMovementTimer}
                  onUndoLast={undoLastSet}
                  lastCompletedTarget={lastSetReceipt.current?.sessionId === currentSession.id ? lastSetReceipt.current : undefined}
                  resolvedRestOwner={restFinished?.owner}
                  canUndoLast={!!(lastSetReceipt.current?.sessionId === currentSession.id && currentSession.exercises.some(exercise => exercise.key === lastSetReceipt.current.exerciseKey && exercise.logs.some(log => log.id === lastSetReceipt.current.setId && log.done)))}
                  renderAllSets={(e, t) => (
                    <ExerciseTracker
                      defaultExpanded
                      exercise={e}
                      index={t}
                      now={now}
                      previousSet={index => comparablePrevious(e, currentSession.date, currentSession.id, index)}
                      last={comparablePrevious(
                        e,
                        currentSession.date,
                        currentSession.id,
                      )}
                      editing={!!editingHistoryId}
                      onSet={(t, n) => updateSet(e.key, t, n, !0)}
                      onDone={(t, n) => markSetDone(e.key, t, n, { sessionId: currentSession.id })}
                      onTimer={() => toggleSetStopwatch(e.key)}
                      onAdd={() => addWorkingSet(e.key)}
                      onRemove={() =>
                        updateExercise(e.key, (e) => ({
                          ...e,
                          logs: e.logs.slice(0, -1),
                          ...(e.timerSetId === e.logs.at(-1)?.id
                            ? { timerSetId: null, elapsedMs: 0, runningSince: null } : {}),
                        }))
                      }
                      key={`${currentSession.id}-${e.key}`}
                    />
                  )} />
                  <WorkoutPrescriptionSummary prescription={selectedPrescription} onReviewProgram={reviewTrainingGuidance} compact />
                  <WorkoutCustomizer availableEquipment={profile.trainingPreferences?.equipment} session={currentSession} directSwap={directSwap} onSwapHandled={setDirectSwap} selectedKey={exerciseActionKey} onSelectedKeyChange={setExerciseActionKey}
                    onChange={customizeSession} onSaveAs={saveCurrentAsWorkout}
                    readiness={performance.data?.readiness.find(row => row.date === currentSession.date)} onReadiness={saveWorkoutReadiness}
                    disabled={saving || !!loadError} />
                  </SessionExerciseArea></>}
                  {activeSession && currentSession?.id === activeSession.id && profile.masterProgram?.revision === '13.1' && activeSession.programRevision !== '13.1' && <p className="master-contact-status">V13.1 applies to your next workout. This session keeps its original plan.</p>}
                  {activeSession && currentSession?.id === activeSession.id && profile.masterProgram?.revision === '9' && activeSession.programRevision !== '9' && <p className="master-contact-status master-contact-status--snapshot">V9 applies to upcoming workouts. This session keeps its saved {activeSession.programRevision ? `V${activeSession.programRevision}` : 'original'} prescription.</p>}
                </React.Fragment>
              ) : (
                <div className="planned-section" hidden={!!dayCompletedSession && repeatDay !== dayCompletedSession.id}>
                <details className="planned-preview" open={wideLayout || undefined}><summary>{selectedAdjusted && ['9', '10'].includes(selectedPlan.programRevision) ? 'Recommended exercises' : 'Exercises'} <span>{selectedWorkingExercises.length}</span></summary>
                <WorkoutPreview adaptive exercises={selectedPlan.exercises} previous={exercise => {
                  const prior = previousPerformance(exercise, previousIndex(), selectedDate);
                  return prior ? `${prior.label} · ${prior.date}` : undefined;
                }} /></details>
                </div>
              )}
              {(!dayCompletedSession || currentSession || repeatDay === dayCompletedSession.id) && (currentSession || masterSettings?.revision !== '9') && !(currentSession?.kind === 'recovery' && !currentSession.exercises.length) && <button type="button" className="stretch-shortcut" onClick={() => openStretches()}><span><strong>Cool-down & stretching</strong><small>Matched to this session</small></span><ChevronRight size={18} /></button>}
            </section>

            <details className="train-utilities"><summary>Session tools</summary><div className="train-utilities-content">{loaded && <TrainingPlanStatus profile={profile} today={today} selectedDate={workoutDate} session={currentSession} />}<section className="workout-preparation">
              <details className="train-activities"><summary>Activities</summary>
              <ExtraActivities
                date={workoutDate}
                bodyWeight={profile.bodyWeight}
                records={activityRecords}
                onSave={saveExtraActivity}
                disabled={!loaded}
              />
              <ActivityImport onSaveLifts={saveLiftHistory} bodyWeight={profile.bodyWeight} records={activityRecords} onImport={importExtraActivities} disabled={!loaded} />
              </details>
              {currentSession?.warmupStatus && <p className="preparation-record" aria-label="Recorded warm-up">{{ prepared: 'Quick warm-up complete', elsewhere: 'Warmed up elsewhere', 'not-recorded': 'Warm-up not marked complete' }[currentSession.warmupStatus]}</p>}
              <PreparationChecklist
                items={warmupItems} preferences={profile.mobilityPreferences}
                compact
                phase={`warmup`}
                kind={currentSession?.kind ?? selectedPlan.kind}
                onToggle={
                  currentSession
                    ? (...args) => togglePreparation(`warmup`, ...args)
                    : void 0
                }
                key={`${currentSession?.id ?? selectedDate}-${selectedPlan.name}-warmup`}
              />
              <PreparationChecklist
                items={cooldownItems} preferences={profile.mobilityPreferences}
                compact
                phase={`cooldown`}
                kind={currentSession?.kind ?? selectedPlan.kind}
                onToggle={
                  currentSession
                    ? (...args) => togglePreparation(`cooldown`, ...args)
                    : void 0
                }
                key={`${currentSession?.id ?? selectedDate}-${selectedPlan.name}-cooldown`}
              />
              {currentSession && (
                <div className={`workout-notes`}>
                  {currentSession.kind !== 'sport' && <details><summary>Workout notes</summary>
                  <label htmlFor={`workout-notes`}>{`Workout notes`}</label>
                  <textarea
                    id={`workout-notes`}
                    placeholder={`How did it feel? Any adjustments for next time?`}
                    value={currentSession.notes}
                    maxLength={2e3}
                    onChange={(e) =>
                      updateSession((t) => ({
                        ...t,
                        notes: e.target.value,
                      }))
                    }
                  />
                  </details>}
                  {activeSession && (
                    <button
                      className={`text-button danger`}
                      onClick={() => setDiscardOpen(!0)}
                    >{`Discard this workout`}</button>
                  )}
                </div>
              )}
            </section>
            <aside className="workout-side">
              <details className="train-secondary"><summary>Session details</summary>
              <section className={`panel session-stats`}>
                <div className={`panel-heading`}>
                  <h3>{currentSession ? `This session` : `This week`}</h3>
                  <span className={`small-label`}>
                    {currentSession
                      ? sessionKindLabel(currentSession.kind)
                      : `RECORDED`}
                  </span>
                </div>
                <div className={`stats-grid`}>
                  <MetricCard
                    icon={<Clock3 />}
                    label={`Minutes`}
                    value={formatNumber(
                      currentSession
                        ? sessionDuration(currentSession, now) / 6e4
                        : weekCompletedSessions.reduce(
                            (e, t) => e + sessionDuration(t) / 6e4,
                            0,
                          ) + extraWeekMinutes,
                    )}
                    loaded={loaded}
                  />
                  <MetricCard
                    icon={<Dumbbell />}
                    label={`Sets done`}
                    value={String(
                      currentSession
                        ? completedSets(currentSession)
                        : weekCompletedSessions.reduce(
                            (e, t) => e + completedSets(t),
                            0,
                          ),
                    )}
                    loaded={loaded}
                  />
                  <MetricCard
                    icon={<Zap />}
                    label={`Volume · kg`}
                    value={formatNumber(
                      currentSession
                        ? estimatedCalories(currentSession.exercises)
                        : weekCompletedSessions.reduce(
                            (e, t) => e + estimatedCalories(t.exercises),
                            0,
                          ),
                    )}
                    loaded={loaded}
                  />
                  <MetricCard
                    icon={<Flame />}
                    label={
                      currentSession?.watchCalories !== null &&
                      currentSession?.watchCalories !== void 0
                        ? `Active kcal · entered`
                        : `Active kcal · est.`
                    }
                    value={(currentSession ? getCalories(currentSession, now) == null : weekCompletedSessions.some(session => getCalories(session) == null)) ? `—` : formatNumber(
                      currentSession
                        ? getCalories(currentSession, now)
                        : weekCompletedSessions.reduce(
                            (e, t) => e + getCalories(t),
                            0,
                          ) + extraWeekCalories,
                    )}
                    loaded={loaded}
                  />
                </div>
                <button
                  className={`text-button calorie-info`}
                  onClick={() => {
                    setSettingsDraft({
                      bodyWeight: profile.bodyWeight,
                      restSeconds: profile.restSeconds,
                    });
                    setSettingsSection(`training`); setSettingsOpen(!0);
                  }}
                >{`How calories are estimated`}</button>
              </section>
              </details>
              <details className="train-secondary"><summary>Rest timer</summary>
              <section className={`panel rest-panel`}>
                <div className={`panel-heading`}>
                  <h3>{`Rest timer`}</h3>
                  <Timer size={18} />
                </div>
                <div
                  className={`rest-clock ${restRemaining > 0 ? `counting` : ``}`}
                  role={`timer`}
                  aria-label={`Rest time remaining`}
                >
                  {formatElapsedTime(
                    restRemaining > 0 ? restRemaining : restSeconds * 1e3,
                  )}
                </div>
                <div className={`rest-presets`}>
                  {[60, 90, 120, 180].map((e) => (
                    <button
                      className={restSeconds === e ? `chosen` : ``}
                      onClick={() => {
                        setRestSeconds(e);
                        restEndsAt !== null &&
                          (void restAudio.unlock(), setRestEndsAt(Date.now() + e * 1e3, null));
                      }}
                      key={e}
                    >
                      {e}
                      {`s`}
                    </button>
                  ))}
                </div>
                <div className={`rest-actions`}>
                  {restEndsAt === null ? (
                    <button
                      className={`btn full`}
                      onClick={() =>
                        (void restAudio.unlock(), setRestEndsAt(Date.now() + restSeconds * 1e3, null))
                      }
                    >
                      <Play size={16} />
                      {` Start rest`}
                    </button>
                  ) : (
                    <ReactJSX.Fragment>
                      <button
                        className={`btn secondary`}
                        onClick={() => adjustRestBy(15)}
                      >{`+15 sec`}</button>
                      <button
                        className={`btn`}
                        onClick={() => finishRest()}
                      >{`Skip rest`}</button>
                    </ReactJSX.Fragment>
                  )}
                </div>
                <p
                  className={`small-note`}
                >{`Starts after each completed gym set. Keep the app open for the rest alert.`}</p>
                <button type="button" className="text-button" onClick={() => { openSettings(`appearance`); setTimeout(() => document.querySelector('.timer-sound-settings')?.scrollIntoView({ block: 'start' }), 0); }}>Timer sound</button>
              </section>
              </details>
              {athleteMode && <details className="train-secondary"><summary>Fuel &amp; recovery</summary>
                <ShortRoutine input={dailyContext(workoutDate).input} />
                {guidanceForDate(workoutDate, false)}
              </details>}
            </aside></div></details>
          </div>
          </TrainingPlanWorkspace>
        </TabsContent>
        <TabsContent value="progress">
          {performance.error && <div className="error-state" role="alert"><p>{performance.error}</p><button className="text-button" onClick={performance.reload}>Reload performance</button></div>}
          {progressView === 'details' && <>
            <PerformanceDetails sessions={sessions} activities={activityRecords} plan={currentWeekPlan} nutritionRecords={reportNutrition}
              performance={performance.data} bodyWeight={profile.bodyWeight} today={today} initialAction={performanceAction}
              onSaveJump={performance.saveJump} onSaveJumps={performance.saveJumps} onDeleteJump={performance.deleteJump}
              onLogWeight={logBodyWeightFromProgress} />
            {athleteMode && <SprintPerformance performance={performance.data} today={today} saving={performance.saving} error={performance.error}
              onSaveSprint={performance.saveSprint} onDeleteSprint={performance.deleteSprint} onSaveReadiness={performance.saveReadiness} />}</>}
          {progressView === 'journey' && <TrainingJourney sessions={sessions} nutritionRecords={reportNutrition} performance={performance.data} today={today} onViewSession={id => setSelectedHistory(sessions.find(session => session.id === id) ?? null)} />}
          {progressView === 'overview' && jumpEntryOpen && <ProgressJumpEntry open={jumpEntryOpen} onOpenChange={setJumpEntryOpen} today={today} onSave={performance.saveJump} onSaveMany={performance.saveJumps} />}
          {progressView === `overview` && <ProgressOverview initialMetric={progressMetric} onMetricChange={setProgressMetric} onStartStrength={openStrengthFromProgress} strengthActionLabel={activeSession ? `Continue workout` : `Start a strength workout`} volleyballBlock={v10} athleteMode={athleteMode || v10} sessions={sessions} activities={activityRecords} plan={currentWeekPlan} bodyWeight={profile.bodyWeight} nutritionRecords={reportNutrition} performance={performance.data} today={today}
            onViewJourney={() => setProgressView('journey')}
            onViewPerformance={() => { setPerformanceAction(undefined); setProgressView('details'); }}
            onLogJump={() => { setProgressMetric('jump'); setJumpEntryOpen(true); }}
            onViewStrength={() => setProgressView(`strength`)} onViewHistory={() => setProgressView(`history`)} onViewWeek={() => setProgressView(`week`)} onLogWeight={logBodyWeightFromProgress} />}
          {progressView === `strength` && <>          <div className={`progress-picker`}>
            <label htmlFor={`progress-exercise`}>{`Movement`}</label>
            <Select
              value={progressExercise ? exercisePerformanceIdentity(progressExercise) : undefined}
              onValueChange={setProgressExerciseKey}
            >
              <SelectTrigger id={`progress-exercise`} className={`wide-select`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allExercises.map((e) => (
                  <SelectItem value={exercisePerformanceIdentity(e)} key={exercisePerformanceIdentity(e)}>
                    {e.name}{e.equipmentLabel ? ` · ${e.equipmentLabel}` : ``}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <section className={`panel progress-panel`}>
            <div className={`panel-heading`}>
              <h2>{progressExercise?.name ?? `Exercise progress`}</h2>
              <span className={`muted`}>{chartMetricLabel}</span>
            </div>
            {chartData.length < 2 ? (
              <div className={`empty-state`}>
                <ChartColumn size={32} />
                <h3>
                  {chartData.length
                    ? `One workout recorded. Keep going.`
                    : `Your progress will show here.`}
                </h3>
                <p>{`Record completed sets on two separate days, using the same exercise, equipment and rep target.`}</p><button type="button" className="btn" onClick={openStrengthFromProgress}>{activeSession ? `Continue workout` : `Start a strength workout`}</button>
              </div>
            ) : (
              <div className={`chart-wrap`}>
                <StrengthChart data={chartData} metricLabel={chartMetricLabel} />
              </div>
            )}
            <div
              className={`progress-caption`}
            >{`Raw session records, not a strength score. Only completed sets count; missing values are omitted. Compare the same machine, setup, reps and distance. Use Training journey for fixed-rep comparisons.`}</div>
          </section>
          {exerciseSessions.length > 0 && (
            <section className={`panel movement-history`}>
              <h3>{`Session by session`}</h3>
              {exerciseSessions
                .slice()
                .reverse()
                .map((e) => {
                  let t = e.exercises.find(
                    (e) => areComparableExercises(e, progressExercise),
                  );
                  let n = topSet(t);
                  return (
                    <button onClick={() => setSelectedHistory(e)} key={e.id}>
                      <span>
                        <strong>{formatDate(e.date, !0)}</strong>
                        <small>{e.name}</small>
                      </span>
                      <span>
                        {progressExercise.measurement
                          ? bestMeasurement(t) === null
                            ? `No measurement`
                            : `${formatNumber(bestMeasurement(t))} cm`
                          : n
                            ? `${formatNumber(n.kg)} kg${t.loadBasis ? ' per hand' : ''} × ${n.reps}`
                            : t.mode === `timed`
                              ? `${formatNumber(t.logs.filter((e) => e.done).reduce((e, t) => e + (t.seconds ?? 0), 0))} sec`
                              : `${t.logs.filter((e) => e.done).reduce((e, t) => e + (t.reps ?? 0), 0)} reps`}
                      </span>
                      <span>
                        {t.logs.filter((e) => e.done).length}
                        {` sets`}
                      </span>
                      <span>{formatElapsedTime(formatDuration(t))}</span>
                    </button>
                  );
                })}
            </section>
          )}
</>}
          {progressView === `history` && <>
          <div
            className={`history-views`}
            role={`group`}
            aria-label={`Workout records`}
          >
            <button
              className={recentlyDeletedOpen ? `` : `chosen`}
              aria-pressed={!recentlyDeletedOpen}
              onClick={() => setRecentlyDeletedOpen(!1)}
            >{`All workouts`}</button>
            <button
              className={recentlyDeletedOpen ? `chosen` : ``}
              aria-pressed={recentlyDeletedOpen}
              onClick={() => setRecentlyDeletedOpen(!0)}
            >
              {`Recently deleted`}
              {deletedSessions.length ? ` (${deletedSessions.length})` : ``}
            </button>
          </div>
          {recentlyDeletedOpen ? (
            <section className={`panel deleted-records`}>
              <h2>{`Recently deleted`}</h2>
              <p
                className={`small-note`}
              >{`Deleted workouts are excluded from history and progress. Restore a record to bring it back.`}</p>
              {deletedSessions.length ? (
                deletedSessions.map((e) => (
                  <div className={`deleted-record`} key={e.id}>
                    <div>
                      <h3>{e.name}</h3>
                      <p>
                        {formatDate(e.date)}
                        {` `}
                        {e.date.slice(0, 4)}
                        {` · `}
                        {formatNumber(sessionDuration(e) / 6e4)}
                        {` min · `}
                        {completedSets(e)}
                        {` sets`}
                      </p>
                    </div>
                    <button
                      className={`btn secondary`}
                      disabled={mutatingRecordId !== null}
                      onClick={() =>
                        void changeSessionStatus(e.id, `completed`)
                      }
                    >
                      {mutatingRecordId === e.id ? `Restoring…` : `Restore`}
                    </button>
                  </div>
                ))
              ) : (
                <p className={`empty-trash`}>{`No deleted workouts.`}</p>
              )}
            </section>
          ) : (
            <ReactJSX.Fragment>
              <div className={`history-top`}>
                <span className={`muted`}>
                  {completedSessions.length}
                  {` completed workouts`}
                </span>
                <span
                  className={`muted`}
                >{`Your saved sets, weights, and times`}</span>
              </div>
              {completedSessions.length ? (
                <HistorySearch sessions={completedSessions}>{visibleSessions => <div className={`history-grid`}>
                  {visibleSessions.map((e) => (
                    <button
                      className={`history-card`}
                      onClick={() => setSelectedHistory(e)}
                      key={e.id}
                    >
                      <div className={`history-card-top`}>
                        <span className={`kind-badge ${e.kind}`}>
                          <SessionKindIcon kind={e.kind} size={16} />
                          {sessionKindLabel(e.kind)}
                        </span>
                        <span>
                          {WEEKDAYS[e.day]} · {formatDate(e.date, !0)}
                          {` `}
                          {e.date.slice(0, 4)}
                        </span>
                      </div>
                      <div className="history-title"><h2>{workoutTitle(e)}</h2><ChevronRight size={18} aria-hidden="true" /></div>
                      <div className={`history-metrics`}>
                        <span>
                          <Clock3 size={15} />
                          {formatNumber(sessionDuration(e) / 6e4)}
                          {` min`}
                        </span>
                        <span>
                          <Dumbbell size={15} />
                          {completedSets(e)}
                          {` sets`}
                        </span>
                        <span>
                          <Flame size={15} />
                          {getCalories(e) == null ? `Not estimated` : `${getCalories(e)} kcal${e.watchCalories === null ? ` est.` : ``}`}
                        </span>
                      </div>
                      <div className={`history-volume`}>
                        {formatNumber(estimatedCalories(e.exercises))}
                        {` `}
                        <span>{`kg total volume`}</span>
                      </div>
                    </button>
                  ))}
                </div>}</HistorySearch>
              ) : (
                <div className={`empty-state large`}>
                  <RotateCcwClock size={34} />
                  <h2>{`Your first workout starts the story.`}</h2>
                  <p>{`Finish a session to see every set and your workout summary here.`}</p>
                  <button
                    className={`btn`}
                    onClick={() => setTab(`train`)}
                  >{`Open workout`}</button>
                </div>
              )}
            </ReactJSX.Fragment>
          )}
          {!recentlyDeletedOpen && <ActivityHistory records={activityRecords} bodyWeight={profile.bodyWeight} onSave={saveExtraActivity} disabled={!loaded} />}
</>}
          {progressView === `week` && <>
          <WeeklyPerformance sessions={sessions} activities={activityRecords} plan={planForDate(progressReportWeek)} weekStart={progressReportWeek} volleyballSchedule={volleyballSchedule} />
          <WeeklyReport sessions={sessions} activities={activityRecords} plan={planForDate(progressReportWeek)} bodyWeight={profile.bodyWeight} initialWeek={dateKey(weekStart)} nutritionRecords={reportNutrition} onWeekChange={setProgressReportWeek} />
          {reportNutritionError && <p className={`nutrition-error`} role={`alert`}>{reportNutritionError} <button className={`text-button`} onClick={() => void loadReportNutrition()}>{`Retry nutrition logs`}</button></p>}
<details className="report-activity-details"><summary>Activity totals</summary>          <section className={`panel extra-progress`} aria-label={`Extra activity progress`}>
            <h3>{`Extra activity progress`}</h3>
            <p className={`small-note`}>{`${formatDate(progressReportWeek, !0)} – ${formatDate(dateKey(addDays(new Date(`${progressReportWeek}T12:00:00`), 6)), !0)} · Recorded outside your workout sessions`}</p>
            <div className={`daily-training-total`}>
              <span><strong>{reportWeekActivities.length}</strong>{` extra activities`}</span>
              <span><strong>{formatNumber(reportExtraMinutes)}</strong>{` minutes`}</span>
              <span><strong>{formatNumber(reportExtraCalories)}</strong>{` active kcal`}</span>
            </div>
          </section>
</details></>}
        </TabsContent>
        <TabsContent value="more">
          {moreView === `nutrition` && <NutritionView personalProgramTargets={establishedProfile} athleteMode={athleteMode} bodyWeight={profile.bodyWeight} dailyGuidance={guidanceForDate}
            nutritionProfile={profile.nutrition}
            onNutritionProfileChange={saveNutritionProfile} volleyballSchedule={volleyballSchedule} initialAction={nutritionAction} onActionHandled={() => setNutritionAction(null)} onWeightEntryClose={progressReturn?.kind === `nutrition` ? returnToProgress : undefined} onOpenRoutine={(date) => { setRoutineDate(date); setMoreView(`routine`); }} />}
          {moreView === `plan` && <>
          <button type="button" className="text-button" onClick={reviewTrainingGuidance}>Impact &amp; lifting guidance</button>
          {loaded && <TrainingPlanStatus profile={profile} today={today} selectedDate={selectedDate} />}
          {!elite && loaded && !loadError && <><p className="small-note">Volleyball · jump height, strength and muscle</p><button type="button" className="btn full primary" disabled={profileSaving}
            onClick={() => setV10Review({ version: profileVersionRef.current, date: today, elite: true })}>
            Review volleyball strength &amp; jump plan<ChevronRight size={17} aria-hidden="true" />
          </button></>}
          {!adaptivePlan && <details className="plan-schedule"><summary>Other volleyball programmes</summary>
          {!adaptivePlan && loaded && !loadError && <button type="button" className="program-review-row" onClick={() => setV10Review({ version: profileVersionRef.current, date: today, adaptive: true })}><span>Adaptive coaching</span><strong>Preview V11<ChevronRight size={17} /></strong></button>}
          {!v10 && loaded && !loadError && <button type="button" className="program-review-row" onClick={reviewV10}><span>V10 Volleyball Athlete Programme</span><strong>Preview V10<ChevronRight size={17} /></strong></button>}
          </details>}
          {programOffer && profile.masterProgram && <button type="button" className="program-review-row" onClick={reviewProgram}><span>{programOffer}</span><strong>Review plan<ChevronRight size={17} aria-hidden="true" /></strong></button>}

          <section className="native-week" aria-label="Weekly training schedule"><p className="eyebrow">This week</p><div className="plan-timeline">{(profile.masterProgram && !masterWeek ? editableWeekPlan : scheduledPlan).map((e, t) => {
            const date = dateKey(addDays(weekStart, t));
            if (elite && masterSettings.athleteCalendar && date >= masterSettings.startDate) {
              e = fitWorkoutWindow(e, calendarMinutes(masterSettings.athleteCalendar, t, date));
              if (e.kind === 'strength') e = { ...e, durationRange: 'About ' + estimatedMinutes(e) + ' min' };
            }
            const recorded = completedSessions.some(session => session.date === date);
            return <article className={`plan-day${date === today ? ' is-today' : ''}`} key={t}><div className="plan-day__date"><span>{WEEKDAYS[t].slice(0, 3)}</span><strong>{addDays(weekStart, t).getDate()}</strong></div><details className="plan-day-details"><summary><strong>{getSessionPurpose(e, t).title}</strong><span>{e.kind === 'sport' && e.name === 'Volleyball' ? `${volleyballSchedule.startTime}–${volleyballSchedule.endTime}` : e.kind === 'sport' && /match/i.test(e.name) ? `Match · ${e.startTime ?? 'time not set'}` : e.kind === 'strength' && !e.exercises.length ? 'No exercises planned' : `${e.durationRange ?? `${e.minutes} min`} · ${getSessionPurpose(e, t).subtitle}`}{recorded ? ' · Recorded' : date === today ? ' · Today' : ''}</span><ChevronRight size={16} /></summary><PlanDayDetails plan={e} /></details><button type="button" className="icon-button" aria-label={`Edit ${WEEKDAYS[t]}`} disabled={!loaded} onClick={() => editPlanDay(t)}>{recorded ? <Check size={17} /> : <Ellipsis size={20} />}</button>{e.extraSession && <div className="plan-day__extra"><details className="plan-day-details"><summary><strong>{shortSessionName(e.extraSession.name)}</strong><span>{e.extraSession.minutes} min</span><ChevronRight size={15} /></summary><PlanDayDetails plan={e.extraSession} /></details><button className="text-button" disabled={!loaded} onClick={() => editPlanDay(t, true)}><Pencil size={14} />Edit primer</button></div>}</article>;
          })}</div></section>

          {elite && <details className="plan-schedule"><summary>Athlete calendar · practice, PE & study</summary>
            <AthleteSchedule value={masterSettings.athleteCalendar ?? initialCalendar(volleyballSchedule)} plan={profile.plan} onSave={saveAthleteCalendar}
              disabled={!loaded || !!activeSession || profileSaving || !!loadError} />{activeSession && <p>Finish your workout before moving the week.</p>}
          </details>}
          {athleteMode && !elite && <details className="plan-schedule"><summary>Volleyball schedule <span>{volleyballSchedule.startTime}–{volleyballSchedule.endTime}</span></summary><TrainingSchedule schedule={volleyballSchedule} onSave={saveVolleyballSchedule} /></details>}
          <details className="native-program-options"><summary>Programme & customization</summary>{v10 ? <V10Settings elite={elite} adaptive={masterSettings?.adaptiveV11} onRestore={profile.masterProgramBackup ? restorePreviousProgram : undefined} onCalendar={() => { selectTrainingDate(sundayForDate(today)); setTab('train'); }} disabled={profileSaving || !loaded} /> : <VolleyballMasterProgram onOpenCalendar={() => { selectTrainingDate(sundayForDate(today)); setTab('train'); }} onReviewV9={reviewV9Program} settings={masterSettings} guidance={trainingGuidance} upgradeReview={upgradeReview} upgradePreview={upgradePreview} defaultStartDate={profile.masterProgram ? dateKey(addDays(new Date(`${masterWeekStart(today)}T12:00:00`), 7)) : masterWeekStart(today)} selectedDate={selectedDate} today={today} basePlan={profile.plan} matchWeekend={profile.masterMatchWeekend} onSave={saveMasterProgram} onUpgrade={upgradeProgram} onRestorePrevious={restorePreviousProgram} hasPreviousPlan={!!profile.masterProgramBackup} upgradeOpen={programUpgradeOpen} onUpgradeOpenChange={setProgramUpgradeOpen} disabled={profileSaving || !loaded} />}
          {!profile.masterProgram && <details className="plan-program"><summary>Jump training block</summary>
          <section className={`panel program-overview`}>
            <div className={`panel-heading`}>
              <h2>{`Your 8-week jump block`}</h2>
              <span className={`small-label`}>{`QUALITY FIRST`}</span>
            </div>
            <div className={`program-phases`}>
              {EXERCISE_LIBRARY.map((e) => (
                <div key={e.weeks}>
                  <span>{e.weeks}</span>
                  <h3>{e.title}</h3>
                  <p>{e.note}</p>
                </div>
              ))}
            </div>
            <p
              className={`small-note`}
            >{`Use these phases to adjust your sessions; set counts stay editable. Every two weeks, record body weight in Nutrition, CMJ height and your highest approach-jump touch. Test in the same place, shoes, warm-up and approach distance. Aim for gradual muscle gain while staying fast and springy.`}</p>
          </section>
          </details>}
          <WeeklyPlanTools plan={editableWeekPlan} templates={profile.customWorkouts ?? []} disabled={profileSaving || !loaded}
            onChange={saveBaseWeek} onCreateWorkout={day => openCustomWorkout(null, day)}
            onEditTemplate={template => openCustomWorkout(template)} onReset={() => setResetPlanOpen(true)} />
</details>
</>}
          {moreView === 'workouts' && <section className="custom-workouts-page">
            <div className="section-line"><h2>Saved sessions</h2><button type="button" className="text-button" onClick={() => openCustomWorkout()}><Plus size={18} /> Create workout</button></div>
            {(profile.customWorkouts ?? []).length === 0 && <div className="empty-state"><Dumbbell /><h3>Your own training</h3><p>Build a session you can use any day.</p></div>}
            <ul className="saved-workouts-list">{(profile.customWorkouts ?? []).map(workout => <li key={workout.id}>
              <button className="saved-workout-row" onClick={() => void startCustomWorkout(workout)} disabled={saving || !loaded} aria-label={`Start ${workout.name}`} ><span><strong>{workout.name}</strong><span>{workout.exercises.length ? `${workout.exercises.length} ${workout.exercises.length === 1 ? 'exercise' : 'exercises'} · ${workout.minutes} min` : 'No exercises'}</span></span><ChevronRight size={18} /></button>
              <button className="text-button" aria-label={`Edit custom workout ${workout.name}`} onClick={() => openCustomWorkout(workout)}>Edit</button>
            </li>)}</ul>
          </section>}
          {moreView === `routine` && <RemindersPanel showHeading={false} date={routineDate} onDateChange={setRoutineDate} />}
          {moreView === `menu` && <div className="more-menu">
            {!pilot && <PilotTools screen="You" flush={flushAllWrites} />}
            <AppUpdateNotice activeWorkout={!!activeSession} onOpenSettings={() => openSettings(`data`)} />
            <BackupReminder onOpen={() => openSettings(`data`)} />
            <section className="native-menu-section"><h2>Daily</h2><div className="menu-group"><MenuRow title="Stability routine" icon={<Wind />} subtitle="8–12 min · Feet, trunk & hips" onClick={() => setStretchContext({ home: stabilityRoutine(), stability: true })} /><MenuRow title="Home mobility" icon={<Wind />} subtitle="10–15 min · Recovery & physio instructions" onClick={() => setStretchContext({ home: v10Cooldown('recovery') })} /><MenuRow title="Nutrition" icon={<Utensils />} subtitle="Meals & daily targets" onClick={() => setTab('nutrition')} /><MenuRow title="Routine" icon={<Pill />} subtitle="Supplements & medication" onClick={() => setMoreView('routine')} /></div></section>
            <section className="native-menu-section"><h2>Training</h2><div className="menu-group"><MenuRow title="Training plan" icon={<ListChecks />} onClick={openPlan} /><MenuRow title="Training preferences" icon={<SlidersHorizontal />} onClick={() => setPreferencesOpen(true)} /><MenuRow title="My workouts" icon={<Dumbbell />} onClick={() => setMoreView('workouts')} /><MenuRow title="Exercise library" icon={<Search />} onClick={() => setLibraryOpen(true)} /></div></section>
            <section className="native-menu-section"><h2>Body & Progress</h2><div className="menu-group"><MenuRow title="History" icon={<History />} onClick={() => { setProgressView('history'); setTab('progress'); }} /><MenuRow title="Body weight" icon={<Activity />} onClick={() => { setNutritionAction('weight'); setTab('nutrition'); }} />{athleteMode && <MenuRow title="Jump tests" icon={<ChartColumn />} onClick={() => { setPerformanceAction('log-jump'); setProgressView('details'); setTab('progress'); }} />}</div></section>
            <section className="native-menu-section"><h2>Data & Settings</h2><div className="menu-group"><MenuRow title="Settings" icon={<Settings2 />} onClick={openSettings} />{!athleteMode && <MenuRow title="Advanced athlete tools" icon={<Zap />} subtitle="Jump tests, effort & sport planning" onClick={async () => { if (await saveProfile({ ...profile, presentationMode: `athlete` }, { notify: false })) { setProgressView(`details`); setTab(`progress`); } }} />}<MenuRow title="Report a problem" icon={<MessageSquareWarning />} onClick={() => setSupportOpen(true)} /><MenuRow title="Import activities" subtitle="Hevy, Strong, Strava & watch exports" icon={<Upload />} onClick={() => setImportOpen(true)} /><MenuRow title="Backup & data" icon={<ShieldCheck />} onClick={() => openSettings(`data`)} /><MenuRow title="Install Setline" icon={<House />} onClick={() => setInstallOpen(true)} /></div></section>
            {importOpen && <ActivityImport onSaveLifts={saveLiftHistory} bodyWeight={profile.bodyWeight} records={activityRecords} onImport={importExtraActivities} disabled={!loaded} open={importOpen} onOpenChange={setImportOpen} hideLauncher />}
          </div>}
          <ExerciseLibrarySheet open={libraryOpen} onOpenChange={setLibraryOpen} onSelect={() => {}} browseOnly />
        </TabsContent>
      </main>
      {restEndsAt !== null && (
        <div className="rest-floating" role="group" aria-label="Rest timer">
          <Timer size={18} />
          <span>{`Rest`}</span>
          <strong>{formatElapsedTime(restRemaining)}</strong>
          <button aria-label="Reduce rest by 15 seconds" onClick={() => adjustRestBy(-15)}>−15</button>
          <button aria-label="Add 15 seconds rest" onClick={() => adjustRestBy(15)}>+15</button>
          <button onClick={() => finishRest()} aria-label="Skip rest">Skip</button>
        </div>
      )}
      {restFinished && !restFinished.hidden && !restFinished.awaitingSound && !restFinished.skipped && <section className="rest-finished" role="status" aria-label="Rest complete">
        <Check size={21} aria-hidden="true" /><div><strong>Rest complete</strong><span>{restFinished.resumed ? 'Finished while you were away.' : restFinished.needsAudioTap ? 'Sound needs a tap.' : 'Ready when you are.'}</span></div>
        {restFinished.needsAudioTap && <button type="button" className="text-button" onClick={() => { openSettings(`appearance`); setTimeout(() => document.querySelector('.timer-sound-settings')?.scrollIntoView({ block: 'start' }), 0); }}>Check sound</button>}
        <button type="button" className="icon-button" aria-label="Dismiss rest complete" onClick={() => setRestFinished(null)}><X size={18} /></button>
      </section>}
      <V10ProgramUpgrade elite={v10Review?.elite} adaptive={v10Review?.adaptive} open={!!v10Review} onClose={() => setV10Review(null)} profile={profile} today={today} onGuidance={() => { setV10Review(null); reviewTrainingGuidance(); }} onApply={applyV10Program} disabled={!loaded || profileSaving || !!loadError} />
      <V9ProgramUpgrade open={v9UpgradeOpen} onOpenChange={setV9UpgradeOpen} profile={profile} today={today} activeDates={sessions.filter(session => session.status === 'active').map(session => session.date)} onApply={applyV9Program} disabled={!loaded || profileSaving || !!loadError} />
      <WorkoutPlanPreview availableEquipment={profile.trainingPreferences?.equipment} open={previewContext !== null} onOpenChange={open => { if (!open) setPreviewContext(null); }} plan={previewWorkout.plan}
        prescription={previewPrescription} basePlan={programmeBaseFor(previewWorkout)} sourceInfo={programmeSourceInfo(previewWorkout)} onReviewV9Draft={previewWorkout.protectedDraft && previewWorkout.plan.programRevision === '9' ? () => { setPreviewContext(null); reviewV9Program(); } : undefined} onReviewProgram={reviewTrainingGuidance}
        onReviewReset={previewWorkout.savedDraft && previewWorkout.savedDraft.customized !== false ? () => {
          setDayResetContext({ date: previewWorkout.date, slot: previewWorkout.slot, profileVersion: profileVersionRef.current }); setPreviewContext(null);
        } : undefined}
        previous={exercise => {
          const prior = previousPerformance(exercise, previousIndex(), previewWorkout.date);
          return prior ? `${prior.label} · ${prior.date}` : undefined;
        }}
        dayLabel={formatDate(previewWorkout.date, true)} warmup={enabledMovements(getQuickWarmup(previewWorkout.plan, preparationFor(previewWorkout.plan, 'warmup')), profile.mobilityPreferences)}
        disabled={!loaded || profileSaving || !!loadError || !!activeSession}
        onChange={plan => saveDayDraft({ ...plan, warmup: preparationFor({ ...plan, warmup: plan.warmup?.map(step => ({ ...step, done: false })) }, 'warmup') }, { date: previewWorkout.date, slot: previewWorkout.slot, customized: true })}
        onStart={() => startWorkout(previewWorkout)} />
      {dayResetContext && <DayPrescriptionReset key={`${dayResetContext.date}-${dayResetContext.slot}-${dayResetContext.profileVersion}`}
        open onOpenChange={open => { if (!open) setDayResetContext(null); }} date={dayResetContext.date}
        currentPlan={resetWorkout.savedDraft?.plan ?? resetWorkout.plan} weeklyPlan={resetWeeklyWorkout.plan} onConfirm={resetPlannedDate}
        disabled={profileSaving || !loaded || !!loadError || !!activeSession} />}
      <Dialog open={todayActivitiesOpen} onOpenChange={setTodayActivitiesOpen}><DialogContent className="app-dialog"><DialogHeader><DialogTitle>Today’s activities</DialogTitle><DialogDescription>{formatDate(today)} · recorded outside your workout</DialogDescription></DialogHeader><ExtraActivities date={today} bodyWeight={profile.bodyWeight} records={activityRecords} onSave={saveExtraActivity} disabled={!loaded || !!loadError} /></DialogContent></Dialog>
      {preWorkoutContext && <PreWorkoutCheck key={`${preWorkoutContext.date}-${preWorkoutContext.slot}`} date={preWorkoutContext.date}
        name={preflightPlan.name} strength={preflightPlan.kind === 'strength'}
        defaultMinutes={!preWorkoutContext.templateWorkout ? calendarMinutes(effectiveMasterProgram(profileForPlanDate(preWorkoutContext.date))?.athleteCalendar, calendarDayIndex(preWorkoutContext.date), preWorkoutContext.date) : 0}
        schoolDay={schoolWeek(masterSettings?.athleteCalendar, preWorkoutContext.date) || masterSettings?.athleteCalendar?.studyDays?.includes(calendarDayIndex(preWorkoutContext.date))}
        adaptiveDefault={adaptivePlan && preflightPlan.kind === 'strength'}
        recoveryAdvice={v10RecoveryAdvice(preWorkoutContext.date, preflightPlan, performance.data?.readiness ?? [], completedSessions, activityRecords, true, elite && volleyballIsSoon(preWorkoutContext.date))}
        disabled={!loaded || profileSaving || saving || !!loadError || !!activeSession}
        guidanceLimited={!!trainingGuidance && (trainingGuidance.impact !== 'cleared' || trainingGuidance.heavyLifting !== 'cleared')}
        onOpenChange={open => { if (!open) setPreWorkoutContext(null); }}
        onReviewGuidance={() => { setPreWorkoutContext(null); reviewTrainingGuidance(); }}
        originalReference={preWorkoutReference()}
        recommendation={preWorkoutRecommendation} onContinue={confirmPreWorkout} />}
      <WarmupFlow open={warmupContext !== null} onOpenChange={open => { if (!open) {
        const unsavedWorkout = warmupContext?.customWorkout;
        setWarmupContext(null); setProtectedPreparation(null);
        if (unsavedWorkout) openCustomWorkout(unsavedWorkout, undefined, 'session');
      } }}
        plan={warmupPlan} items={gateWarmupItems} preferences={profile.mobilityPreferences} override={preparationDraft?.warmupOverride === true}
        disabled={profileSaving || saving || !!loadError}
        onChange={items => saveDayDraft({ ...warmupPlan, warmup: warmupPlan.programRevision === '10'
          ? preparationFor(warmupPlan, 'warmup').map(step => items.find(item => item.key === step.key) ?? step) : items }, { date: warmupContext.date, slot: warmupContext.slot, override: preparationDraft?.warmupOverride ?? false })}
        onOverride={() => saveDayDraft(warmupPlan, { date: warmupContext.date, slot: warmupContext.slot, override: true })}
        onStart={startMainWorkout} onSkip={() => startMainWorkout({ skipWarmup: true })} />
      <Dialog open={stretchContext !== null} onOpenChange={open => { if (!open) setStretchContext(null); }}>
        <DialogContent className="app-dialog stretch-sheet">
          <DialogHeader>
            <DialogTitle>{stretchContext?.stability ? 'Stability routine' : stretchContext?.home ? 'Home mobility' : 'Stretch routine'}</DialogTitle>
            <DialogDescription>{stretchContext?.stability ? '8–12 min · Rest between rounds. Use the timer for one interval. General conditioning only. Stop for pain and seek guidance if symptoms persist.' : stretchContext?.home ? 'Optional practice. Checks reset when you close. Start a recovery workout in Train to keep a log.' : stretchDescription}</DialogDescription>
          </DialogHeader>
          {stretchContext?.home && <MobilitySettings preferences={profile.mobilityPreferences} disabled={profileSaving || !!loadError}
            onSave={mobilityPreferences => saveProfile({ ...profile, mobilityPreferences })} />}
          <PreparationChecklist items={stretchItems} phase="cooldown" kind={stretchContext?.home ? 'recovery' : stretchSession?.kind ?? 'strength'}
            preferences={profile.mobilityPreferences} defaultOpen onToggle={stretchContext?.home || (stretchSession && !loadError) ? toggleStretch : undefined} />
          {!stretchItems.length && <p className="small-note">No movements selected. You can enable movements in Home mobility.</p>}
          <button type="button" className="btn full" onClick={() => setStretchContext(null)}>Done</button>
        </DialogContent>
      </Dialog>
      <Dialog open={finishOpen} onOpenChange={open => { if (!finishingWorkoutRef.current) { setFinishOpen(open); if (!open) setFinishError(''); } }}>
        <DialogContent className={`app-dialog`}>
          <DialogHeader>
            <DialogTitle>{`Finish your workout`}</DialogTitle>
            <DialogDescription>
              {activeSession?.kind === 'recovery' ? 'Save your recovery time and checked movements.' : activeSession?.kind === 'sport' ? 'Confirm your actual training time and save your reflection.' : `${activeSession?.name ?? ''} · ${activeSession ? completedSets(activeSession) : 0} completed sets. Unchecked sets won’t count.`}
            </DialogDescription>
          </DialogHeader>
          {activeSession?.kind === 'strength' && activeSession.exercises.some(item => item.logs.some(row => !row.done)) &&
            <section aria-label="Unchecked sets" className="omitted-sets">
              <strong>Left out of your results</strong>
              {activeSession.exercises.map(item => {
                const omitted = item.logs.flatMap((row, i) => row.done ? [] : [(row.originalSetIndex ?? i) + 1]);
                return omitted.length ? <div key={item.key}>{item.name} · Set{omitted.length > 1 ? 's' : ''} {omitted.join(', ')}{item.stoppedForPain && ' · stopped for pain'}</div> : null;
              })}
              <button type="button" className="text-button" onClick={() => setFinishOpen(false)}>Return to workout</button>
            </section>}
          {finishError && <p className="error-text" role="alert">{finishError}</p>}
          <label className={`field-label`}>
            {`Workout duration · minutes`}
            <input
              type={`number`}
              min={`0.1`}
              max={`10080`}
              step={`0.1`}
              value={finishMinutes}
              onChange={(e) => setFinishMinutes(e.target.value)}
            />
          </label>
          <label className={`field-label`}>
            {`Active calories from your watch · optional`}
            <input
              type={`number`}
              min={`0`}
              max={`20000`}
              placeholder={`Leave blank to use the estimate`}
              value={watchCalories}
              onChange={(e) => setWatchCalories(e.target.value)}
            />
          </label>
          {activeSession && (
            <label className={`field-label`}>
              {`Session intensity`}
              <Select
                value={String(activeSession.met)}
                onValueChange={(e) =>
                  updateSession((t) => ({
                    ...t,
                    met: Number(e),
                  }))
                }
              >
                <SelectTrigger className={`wide-select`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeSession.kind === `strength` ? (
                    <ReactJSX.Fragment>
                      <SelectItem
                        value={`3.5`}
                      >{`Moderate lifting`}</SelectItem>
                      <SelectItem value={`6`}>{`Vigorous lifting`}</SelectItem>
                    </ReactJSX.Fragment>
                  ) : activeSession.kind === `sport` ? (
                    <ReactJSX.Fragment>
                      <SelectItem value={`4`}>{`General practice`}</SelectItem>
                      <SelectItem value={`6`}>{`Competitive play`}</SelectItem>
                    </ReactJSX.Fragment>
                  ) : (
                    <ReactJSX.Fragment>
                      <SelectItem value={`2.3`}>{`Gentle mobility`}</SelectItem>
                      <SelectItem value={`3`}>{`Easy walking`}</SelectItem>
                    </ReactJSX.Fragment>
                  )}
                </SelectContent>
              </Select>
            </label>
          )}
          <button
            className={`btn full`}
            disabled={finishSaving}
            onClick={() => void finishWorkout()}
          >
            {finishSaving ? `Saving workout…` : `Save completed workout`}
          </button>
        </DialogContent>
      </Dialog>
      <Onboarding open={!settingsOpen && loaded && !loadError && (profile.onboarding?.status === `pending` || preferencesOpen)}
        editing={profile.onboarding?.status !== `pending`} initialPreferences={profile.trainingPreferences}
        disabled={profileSaving} onOpenChange={setPreferencesOpen}
        onRestoreBackup={() => openSettings(`data`)} onComplete={finishOnboarding} onSkip={() => finishOnboarding(DEFAULT_TRAINING_PREFERENCES, { applyPlan: true }, `skipped`)} />
      <Dialog open={supportOpen} onOpenChange={setSupportOpen}><DialogContent className="app-dialog"><DialogHeader><DialogTitle>Help & privacy</DialogTitle><DialogDescription>Your data and local problem reports.</DialogDescription></DialogHeader><SupportPrivacy reportInitiallyOpen /></DialogContent></Dialog>
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="app-dialog settings-dialog">
          <DialogHeader><DialogTitle>Your preferences</DialogTitle><DialogDescription>Training, appearance, sound and local data.</DialogDescription></DialogHeader>
          <SettingsExperience section={settingsSection} onSectionChange={setSettingsSection} saving={profileSaving}
            trainingStatus={<TrainingPlanStatus profile={profile} today={today} />}
            recoveryAction={<button type="button" className="text-button" onClick={reviewSetupRecovery}>Recover my setup</button>}
            profile={<>
              <p>{profile.bodyWeight == null ? 'Body weight not recorded' : `${profile.bodyWeight} kg`}{profile.nutrition ? ` · ${profile.nutrition.heightCm} cm · ${profile.nutrition.age} years` : ' · Personal calculation inputs not recorded'}</p>
              <p className="small-note">These are saved inputs on this address. Training preferences and medical guidance are separate from nutrition calculations.</p>
              <button type="button" className="text-button" onClick={() => { setSettingsOpen(false); setNutritionAction(`profile`); setTab(`nutrition`); }}>Edit personal information</button>
            </>}
            training={<>
          <TrainingGuidanceForm guidance={trainingGuidance} onSave={saveTrainingGuidance} open={guidanceOpen} onOpenChange={setGuidanceOpen} onDirtyChange={setGuidanceDirty} disabled={!loaded || profileSaving || !!loadError} />
          <button type="button" className="text-button" onClick={() => { setSettingsOpen(false); openProgramConfiguration(); }}>Training program &amp; schedule</button>
          <label className={`field-label`}>
            {`Body weight · kg`}
            <input
              type={`number`}
              min={`20`}
              max={`400`}
              step={`0.1`} inputMode="decimal"
              value={settingsDraft.bodyWeight ?? ``}
              onChange={(e) =>
                setSettingsDraft((t) => ({
                  ...t,
                  bodyWeight: e.target.value.trim() === `` ? null : Number(e.target.value),
                }))
              }
            />
          </label>
          <label className={`field-label`}>
            {`Default rest · seconds`}
            <input
              type={`number`}
              min={`15`}
              max={`600`} inputMode="numeric"
              value={settingsDraft.restSeconds}
              onChange={(e) =>
                setSettingsDraft((t) => ({
                  ...t,
                  restSeconds: Number(e.target.value),
                }))
              }
            />
          </label>
          <details className="settings-estimates"><summary>Calorie estimates</summary>
            <p>{`Active calories are estimated from your body weight, workout duration, and intensity. They are a rough estimate, not a measurement. Rest between sets affects accuracy.`}</p>
            <p>{`You can enter your watch’s active calories when finishing a workout. This app does not read Apple Health.`}</p>
            <a
              href={`https://pacompendium.com/`}
              target={`_blank`}
              rel={`noreferrer`}
            >{`2024 Compendium of Physical Activities`}</a>
          </details>
          <p className="small-note">Body weight and default rest apply to new workouts. Save these two values below; your recorded workouts stay unchanged.</p>
          <button className="btn full" type="button" disabled={!loaded || profileSaving || !trainingDefaultsDirty} onClick={async () => {
            if (settingsDraft.bodyWeight !== null && (!Number.isFinite(settingsDraft.bodyWeight) || settingsDraft.bodyWeight < 20 || settingsDraft.bodyWeight > 400)) { toast.error(`Enter a body weight between 20 and 400 kg, or leave it blank.`); return; }
            if (!Number.isInteger(settingsDraft.restSeconds) || settingsDraft.restSeconds < 15 || settingsDraft.restSeconds > 600) { toast.error(`Choose a whole-number rest between 15 and 600 seconds.`); return; }
            await saveProfile({ ...profile, ...settingsDraft });
          }}>{profileSaving ? `Saving…` : `Save training defaults`}</button>
          <p className="small-note" role="status" aria-label="Training defaults status">{trainingDefaultsDirty ? `Unsaved training defaults` : `Training defaults are up to date`}</p>
          <section className="presentation-settings" aria-label="App presentation">
            <h3>Presentation</h3><p>Mode changes save automatically. Both modes use the same workouts and records.</p>
            <div className="mode-options" role="group" aria-label="Presentation mode">{[`simple`, `athlete`].map(mode => <button type="button" key={mode} aria-pressed={presentationMode(profile) === mode} disabled={profileSaving || !loaded} onClick={() => saveProfile({ ...profile, presentationMode: mode }, { notify: false })}>{mode === `simple` ? `Simple` : `Athlete`}</button>)}</div>
            <p className="small-note">Simple keeps the workout front and centre. Athlete adds sport, effort and performance shortcuts.</p>
            <button type="button" className="text-button" onClick={() => { setSettingsOpen(false); setPreferencesOpen(true); }}>Training preferences</button>
          </section>
          <details className="training-terms"><summary>Training terms · optional</summary><dl>
            <dt>RIR</dt><dd>How many more reps you could complete.</dd><dt>RPE</dt><dd>How hard the effort felt.</dd>
            <dt>Primer</dt><dd>A short preparation session before a demanding activity.</dd>
            <dt>Complex Pair</dt><dd>Two linked exercises performed in a prescribed sequence.</dd>
          </dl></details>
            </>}
            appearance={<>
          <TimerSoundSettings enabled={profile.timerSoundEnabled !== false} volume={profile.timerSoundVolume ?? DEFAULT_REST_VOLUME} disabled={profileSaving || !loaded}
            onChange={timerSoundEnabled => saveProfile({ ...profile, timerSoundEnabled }, { notify: false })}
            onVolumeChange={timerSoundVolume => saveProfile({ ...profile, timerSoundVolume }, { notify: false })}
            audioState={restAudio.audioState} testSound={restAudio.testSound} unlock={restAudio.unlock} />
          <AppearanceSettings value={profile.appearance ?? 'system'} disabled={profileSaving} onChange={appearance => saveProfile({ ...profile, appearance }, { notify: false })} />
            </>}
            data={<>
          <DataSettings onSaveLifts={saveLiftHistory} beforeExport={flushAllWrites} onReplace={replaceLocalData} />
          <PwaUpdateControl onBeforeReload={async () => {
            if (guidanceDirty) throw new Error('Save or discard your training guidance edits before updating.');
            if (settingsDraft.bodyWeight !== profile.bodyWeight || settingsDraft.restSeconds !== profile.restSeconds) {
              throw new Error('Save your preference changes before updating.');
            }
            await profileSaveQueue.current;
            return flushPendingWrites();
          }} activeWorkout={!!activeSession} disabled={!loaded || profileSaving || saving} />
          <SetupRecovery beforeExport={flushAllWrites} onReplace={replace => replaceLocalData(replace, { preserveRest: true })}
            activeWorkout={!!activeSession} initiallyOpen={recoveryOpen} disabled={profileSaving || saving} />

          <SupportPrivacy />
          <button
            className={`text-button`}
            onClick={() => {
              setSettingsOpen(!1);
              setInstallOpen(!0);
            }}
          >{`Add app to your iPhone`}</button>
            </>}
            appInfo={<details className="settings-app-info"><summary>App & training plan</summary><TrainingPlanStatus showAppVersion profile={profile} today={today} selectedDate={selectedDate} /></details>} />
        </DialogContent>
      </Dialog>
      <Dialog open={installOpen} onOpenChange={setInstallOpen}>
        <DialogContent className={`app-dialog`}>
          <DialogHeader>
            <DialogTitle>{`Setline on your iPhone`}</DialogTitle>
            <DialogDescription>{`Keep your training log one tap away.`}</DialogDescription>
          </DialogHeader>
          <ol className={`install-steps`}>
            <li>
              <span>{`1`}</span>
              {`Open this app in Safari.`}
            </li>
            <li>
              <span>{`2`}</span>
              {`Tap Share, then Add to Home Screen.`}
            </li>
            <li>
              <span>{`3`}</span>
              {`Turn on Open as Web App and tap Add.`}
            </li>
          </ol>
          <p
            className={`small-note`}
          >{`Your workouts and settings are saved on this device and work offline. Use the backup controls in Settings to keep a copy of your data.`}</p>
        </DialogContent>
      </Dialog>
      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Discard this workout?`}</AlertDialogTitle>
            <AlertDialogDescription>{`It won’t appear in your completed workout history.`}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{`Keep workout`}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                activeSession &&
                  (queueSession(
                    stopSessionTimers(activeSession, `cancelled`),
                    !0,
                  ),
                  setRestEndsAt(null));
              }}
            >{`Discard workout`}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={selectedHistory !== null}
        onOpenChange={(e) => {
          e || setSelectedHistory(null);
        }}
      >
        <DialogContent className={`app-dialog history-dialog`}>
          <DialogHeader className={selectedHistory && completedCelebrationId === selectedHistory.id ? 'sr-only' : ''}>
            <DialogTitle>{selectedHistory ? workoutTitle(selectedHistory) : 'Workout'}</DialogTitle>
            <DialogDescription>
              {selectedHistory
                ? `${WEEKDAYS[selectedHistory.day]}, ${formatDate(selectedHistory.date)} ${selectedHistory.date.slice(0, 4)}`
                : ``}
            </DialogDescription>
          </DialogHeader>
          {selectedHistory && (
            <ReactJSX.Fragment>
              {completedCelebrationId === selectedHistory.id && <WorkoutCompletion session={selectedHistory} sessions={completedSessions} volleyballSchedule={volleyballSchedule}
                courtTomorrow={!!courtAt(masterSettings?.athleteCalendar, moveDate(selectedHistory.date,1), volleyballSchedule)
                  || (masterSettings?.eliteV12 && calendarDayIndex(selectedHistory.date)===5 && getCalendarMatch(masterSettings,moveDate(selectedHistory.date,1)).scheduled)}
                cooldownPreview={selectedHistory.programRevision === '10' && selectedHistory.kind !== 'recovery'
                  ? selectedHistory.cooldown?.map(step => step.name).join(' · ') : undefined}
                onStretch={selectedHistory.programRevision === '10' && (selectedHistory.kind === 'recovery' || !selectedHistory.cooldown?.length)
                  ? undefined : () => openStretches(selectedHistory)} onDone={() => setSelectedHistory(null)} />}
              {completedCelebrationId !== selectedHistory.id && <button type="button" className="btn secondary" onClick={() => openStretches(selectedHistory)}>Stretch now</button>}
              {completedCelebrationId !== selectedHistory.id && <div className={`summary-stats`}>
                <span>
                  <strong>
                    {formatNumber(sessionDuration(selectedHistory) / 6e4)}
                  </strong>
                  {`minutes`}
                </span>
                {(selectedHistory.kind !== 'sport' || completedSets(selectedHistory) > 0) && <span>
                  <strong>{selectedHistory.kind === 'recovery' && !selectedHistory.exercises.length ? (selectedHistory.cooldown ?? []).filter(step => step.done).length : completedSets(selectedHistory)}</strong>
                  {selectedHistory.kind === 'recovery' && !selectedHistory.exercises.length ? `movements checked` : `sets`}
                </span>}
                {(selectedHistory.kind === 'strength' || estimatedCalories(selectedHistory.exercises) > 0) && <span>
                  <strong>
                    {formatNumber(estimatedCalories(selectedHistory.exercises))}
                  </strong>
                  {`kg volume`}
                </span>}
                <span>
                  <strong>{getCalories(selectedHistory) ?? `Not estimated`}</strong>
                  {getCalories(selectedHistory) == null ? `Add body weight or watch calories for an estimate` : `active kcal${selectedHistory.watchCalories === null ? ` est.` : ``}`}
                </span>
              </div>}
              <details className="history-set-details"><summary>Session details</summary>
              {completedCelebrationId === selectedHistory.id && getCalories(selectedHistory) != null && <div className="history-energy"><strong>{getCalories(selectedHistory)}</strong> active kcal{selectedHistory.watchCalories === null ? ' est.' : ''}</div>}
              {selectedHistory.archivedWarmups?.map(row => <section className="history-exercise" key={row.key}>
                <h3>{row.name}</h3>
                <p className="small-note">Warm-up only · {row.rampSets.map(log => formatNumber(log.kg) + ' kg × ' + log.reps).join(' · ')}</p>
              </section>)}
              {selectedHistory.exercises
                .filter((e) => e.rampSets?.length || e.logs.some((e) => e.done))
                .map((e) => (
                  <section className={`history-exercise`} key={e.key}>
                    <div>
                      <h3>{e.name}{e.loadBasis === 'per-hand' && <small> · kg per hand</small>}</h3>
                      {formatDuration(e) > 0 && <span>{formatElapsedTime(formatDuration(e))} movement time</span>}
                    </div>
                    {e.equipmentLabel && <p className="small-note">Equipment · {e.equipmentLabel}</p>}
                    {!!e.rampSets?.length && <p className="small-note">Warm-up only · {e.rampSets.map(log => formatNumber(log.kg) + ' kg × ' + log.reps).join(' · ')}</p>}
                    {e.logs.some(log => log.done) && <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{`Set`}</TableHead>
                          <TableHead>{`Weight`}</TableHead>
                          <TableHead>{`Reps`}</TableHead>
                          <TableHead>{`Time`}</TableHead>
                          <TableHead>{`RIR`}</TableHead>
                          {e.measurement && <TableHead>{`cm`}</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {e.logs.map((t, n) =>
                          t.done ? (
                            <TableRow key={t.id}>
                              <TableCell>{n + 1}</TableCell>
                              <TableCell>
                                {t.kg === null
                                  ? `—`
                                  : `${formatNumber(t.kg)} kg`}
                              </TableCell>
                              <TableCell>{t.reps ?? `—`}</TableCell>
                              <TableCell>
                                {t.seconds === null
                                  ? `—`
                                  : `${formatNumber(t.seconds)}s`}
                              </TableCell>
                              <TableCell>{t.rir ?? `—`}</TableCell>
                              {e.measurement && (
                                <TableCell>{t.measurementCm ?? `—`}</TableCell>
                              )}
                            </TableRow>
                          ) : null,
                        )}
                      </TableBody>
                    </Table>}
                    {e.logs.some(log => log.done && log.formBreak) && <p className="small-note">Form broke down on set {e.logs.flatMap((log, index) => log.done && log.formBreak ? [index + 1] : []).join(', ')}</p>}
                    {e.perSide && (
                      <p
                        className={`small-note`}
                      >{`Reps and time are entered per side.`}</p>
                    )}
                    <ExerciseGuide exercise={e} />
                  </section>
                ))}
              <PreparationChecklist
                items={preparationFor(selectedHistory, 'warmup')}
                phase={`warmup`}
                kind={selectedHistory.kind}
              />
              <PreparationChecklist
                items={preparationFor(selectedHistory, 'cooldown')}
                phase={`cooldown`}
                kind={selectedHistory.kind}
              />
              {selectedHistory.notes && (
                <div className={`info-box`}>
                  <h3>{`Notes`}</h3>
                  <p>{selectedHistory.notes}</p>
                </div>
              )}
              <ExtraActivities date={selectedHistory.date} bodyWeight={profile.bodyWeight} records={activityRecords} onSave={saveExtraActivity} readOnly />
              </details>
              <button
                className={`btn secondary full`}
                onClick={() => {
                  setEditingHistoryId(selectedHistory.id);
                  setTab(`train`);
                  setWeekStart(
                    startOfWeek(new Date(`${selectedHistory.date}T12:00:00`)),
                  );
                  setSelectedDay(selectedHistory.day);
                  setSelectedHistory(null);
                }}
              >
                <Pencil size={16} />
                {` Edit this log`}
              </button>
              <button
                className={`btn delete-record-button full`}
                disabled={mutatingRecordId !== null}
                onClick={() => {
                  setDeleteCandidate(selectedHistory);
                  setSelectedHistory(null);
                }}
              >{`Delete workout`}</button>
            </ReactJSX.Fragment>
          )}
        </DialogContent>
      </Dialog>
      <WorkoutBuilder availableEquipment={profile.trainingPreferences?.equipment} open={editingDay !== null} onOpenChange={open => { if (!open) { setEditingDay(null); setPlanDraft(null); } }}
        recentExercises={recentExercises} initialWorkout={planDraft} title={`Edit ${editingExtraSession ? 'primer' : WEEKDAYS[editingDay] ?? 'day'}`} submitLabel="Save day"
        onSave={async workout => {
          if (editingDay === null) return false;
          const saved = await saveBaseWeek(editableWeekPlan.map((day, index) => index === editingDay
            ? editingExtraSession ? { ...day, extraSession: workout } : { ...workout, ...(day.extraSession ? { extraSession: day.extraSession } : {}) } : day));
          if (saved) { setEditingDay(null); setPlanDraft(null); }
          return saved;
        }} />
      <WorkoutBuilder availableEquipment={profile.trainingPreferences?.equipment} open={customBuilder !== null} onOpenChange={open => { if (!open) setCustomBuilder(null); }}
        initialWorkout={customBuilder?.workout} title={customBuilder?.id ? 'Edit workout' : 'Create workout'} submitLabel="Save template"
        recentExercises={recentExercises} startIsPrimary={customBuilder?.intent === 'session'}
        onStart={workout => startCustomWorkout(workout, true)} onSave={saveCustomWorkout} />
      <Dialog open={workoutChooserOpen} onOpenChange={setWorkoutChooserOpen}><DialogContent className="app-dialog workout-chooser">
        <DialogHeader><DialogTitle>Choose workout</DialogTitle><DialogDescription>Use a saved session for {formatDate(selectedDate)}.</DialogDescription></DialogHeader>
        {(profile.customWorkouts ?? []).map(workout => <button key={workout.id} className="saved-workout-row" disabled={saving || !!activeSession || !!editingHistoryId} aria-label={`Start ${workout.name}`} onClick={() => void startCustomWorkout(workout)}><span><strong>{workout.name}</strong><span>{workout.exercises.length ? `${workout.exercises.length} ${workout.exercises.length === 1 ? 'exercise' : 'exercises'} · ${workout.minutes} min` : 'No exercises'}</span></span><Play size={18} /></button>)}
        {!(profile.customWorkouts ?? []).length && <p className="muted">Create a workout to use it here.</p>}
        {(activeSession || editingHistoryId) && <p className="muted">Finish your current workout first.</p>}
        <button className="btn secondary full" onClick={() => { openCustomWorkout(null, undefined, 'session'); }}><Plus size={18} /> Create workout</button>
      </DialogContent></Dialog>
      <AlertDialog open={resetPlanOpen} onOpenChange={setResetPlanOpen}><AlertDialogContent className="app-dialog"><AlertDialogHeader><AlertDialogTitle>Restore recommended plan?</AlertDialogTitle><AlertDialogDescription>Your saved workouts, history and preferences stay. The weekly plan returns to its recommended schedule.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep my plan</AlertDialogCancel><AlertDialogAction disabled={profileSaving} onClick={async event => { event.preventDefault(); if (await saveProfile(profile.masterProgram ? { ...profile, plan: createRecommendedMasterPlan(profile.masterProgram), masterMatchWeekend: createRecommendedMasterPlan(profile.masterProgram, true).slice(5) } : resetRecommendedPlan(profile), { checkpoint: true })) setResetPlanOpen(false); }}>Restore plan</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </Tabs>
  );
}
/** Derive useful guides without rewriting a saved plan or session on read. */
function preparationFor(source, phase, preferences) {
  const items = getSessionPreparation({ phase, kind: source.kind, exercises: source.exercises.filter(exercise => !exercise.optionalWork),
    items: source[phase], name: source.name, goal: source.goal, minutes: source.minutes ?? source.plannedMinutes, programRevision: source.programRevision, programSessionId: source.programSessionId });
  // Only customize future prescriptions. A saved session owns its checklist.
  return source.programRevision === '10' && !source.status ? enabledMovements(items, preferences) : items;
}
function SessionExerciseArea({ sport, editing, children }) {
  return sport ? <details className="sport-tracking" open={editing || undefined}><summary>Training log</summary>{children}</details> : <>{children}</>;
}
function PreparationChecklist({
  items: items,
  phase: phase,
  kind: kind,
  onToggle: onToggle,
  preferences,
  compact = !1,
  defaultOpen = false,
}) {
  if (!items?.length) return null;
  let a = kind === `recovery`;
  let o =
    phase === `warmup`
      ? `Dynamic warm-up`
      : a
        ? `Recovery mobility & stretching`
        : `Cool-down & stretching`;
  const guided = items.some(mobilityInfo);
  const stabilitySteps = a && stabilityRoutine();
  const stability = a && items.every(item => stabilitySteps.some(step => step.key === item.key && step.target === item.target));
  let s = guided ? phase === 'warmup' ? '5–8 min' : stability ? '8–12 min' : a ? '10–15 min' : 'Optional · 5–10 min'
    : phase === `warmup` ? `8–12 min` : `5–8 min`;
  let c = items.filter((e) => e.done).length;
  return (
    <Accordion
      type={`single`}
      collapsible={!0}
      defaultValue={defaultOpen || (!compact && phase === `warmup`) ? `routine` : void 0}
      className={`routine-panel`}
    >
      <AccordionItem value={`routine`}>
        <AccordionTrigger>
          <span>
            <strong>{o}</strong>
            <span className={`routine-meta`}>
              {s}
              {onToggle || c ? ` · ${c}/${items.length} done` : ``}
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          <p className={`routine-note`}>
            {guided ? movementSafety : phase === `warmup`
              ? `Build up gradually with easy movements and light practice sets. Finish ready, not tired.`
              : `Gentle holds on both sides. Stop if it hurts.`}
          </p>
          <ol className={`routine-steps`}>
            {items.map((e, n) => (
              <li className={e.done ? `routine-done` : ``} key={e.key}>
                {onToggle ? (
                  <Checkbox
                    checked={e.done}
                    aria-label={`Complete ${e.name} in ${phase}`}
                    onCheckedChange={(t) => onToggle(e.key, t === !0)}
                  />
                ) : (
                  <span className={`routine-number`}>
                    {e.done ? <Check size={16} /> : n + 1}
                  </span>
                )}
                <div>
                  <strong>{e.name}</strong>
                  <span className={`routine-target`}>{e.target}{e.skipped && ' · Skipped'}</span>
                  {e.cue && <p>{e.cue}</p>}
                  {mobilityInfo(e) ? <MobilityTools item={e} preferences={preferences} onComplete={onToggle ? () => onToggle(e.key, true) : undefined}
                    onSkip={onToggle ? skip => onToggle(e.key, false, skip) : undefined} /> : <ExerciseGuide exercise={e} compact />}
                </div>
              </li>
            ))}
          </ol>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
function PlanDayDetails({ plan: plan }) {
  return (
    <ReactJSX.Fragment>
      <h2>{workoutTitle(plan)}</h2>
      {plan.kind === 'strength' && !plan.exercises.length ? <p className="muted">No exercises planned</p> : <p className={`muted`}>
        {`About `}
        {plan.minutes}
        {` min · `}
        {plan.exercises.filter(exercise => !exercise.optionalWork).reduce((e, t) => e + t.sets, 0)}
        {` sets`}
      </p>}
      <ul>
        {plan.exercises.filter(exercise => !exercise.optionalWork).map((e) => (
          <li key={e.key}>
            <div>
              <span>{e.name}</span>
              {e.cue && <p className={`exercise-cue`}>{e.cue}</p>}
              <ExerciseGuide exercise={e} compact />
              <p className={`small-note`}>
                {e.rest ? `Rest ${e.rest}s` : `No set rest`}
                {e.measurement ? ` · ${measurementLabel(e)}` : ``}
              </p>
            </div>
            <span>
              {e.sets}
              {` × `}
              {e.target}
              {e.perSide ? ` / side` : ``}
            </span>
          </li>
        ))}
      </ul>
      {plan.exercises.some(exercise => exercise.optionalWork) && <details><summary>Optional work</summary><ul>{plan.exercises.filter(exercise => exercise.optionalWork).map(exercise => <li key={exercise.key}>{exercise.name} · {exercise.sets} × {exercise.target}</li>)}</ul></details>}
      <p className={`plan-note`}>{plan.note}</p>
      <PreparationChecklist
        items={preparationFor(plan, 'warmup')}
        phase={`warmup`}
        kind={plan.kind}
        compact={!0}
      />
      <PreparationChecklist
        items={preparationFor(plan, 'cooldown')}
        phase={`cooldown`}
        kind={plan.kind}
        compact={!0}
      />
    </ReactJSX.Fragment>
  );
}
function MetricCard({
  icon: icon,
  label: label,
  value: value,
  loaded: loaded,
}) {
  return (
    <div className={`stat`}>
      <span>
        {icon}
        {label}
      </span>
      {loaded ? (
        <strong>{value}</strong>
      ) : (
        <Skeleton className={`stat-skeleton`} />
      )}
    </div>
  );
}
function ExerciseTracker({
  exercise: exercise,
  index: index,
  now: now,
  last: last,
  previousSet,
  editing: editing,
  onSet: onSet,
  onDone: onDone,
  onTimer: onTimer,
  onAdd: onAdd,
  onRemove: onRemove,
  defaultExpanded = false,
}) {
  let [expanded, setExpanded] = React.useState(defaultExpanded || index === 0);
  const [showTimedLoad, setShowTimedLoad] = React.useState(exercise.mode === 'timed' && exercise.logs.some(log => (log.kg ?? 0) > 0));
  const showWeightColumn = !exercise.measurement && (exercise.mode === 'timed' ? showTimedLoad : exercise.mode !== 'bodyweight' || exercise.quantityUnit !== 'm');
  let [removeConfirmationOpen, setRemoveConfirmationOpen] = React.useState(!1);
  let invalidWeightInputs = React.useRef(new Set());
  let doneCount = exercise.logs.filter((e) => e.done).length;
  const firstWorking = previousSet(0);
  const firstToday = exercise.logs.find((row, i) => (row.originalSetIndex ?? i) === 0);
  const weightDelta = firstToday?.done && firstToday.kg != null && firstWorking?.log.kg != null &&
    firstToday.reps === firstWorking.log.reps && firstToday.rir === firstWorking.log.rir
      ? firstToday.kg - firstWorking.log.kg : null;
  let timedInMinutes =
    exercise.mode === `timed` && exercise.target.includes(`min`);
  let previousLogs = last?.exercise.logs ?? [];
  return (
    <section
      className={`exercise-card ${doneCount === exercise.logs.length ? `exercise-complete` : ``}`}
    >
      <button
        className={`exercise-heading`}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={`exercise-number`}>
          {doneCount === exercise.logs.length ? (
            <Check size={17} />
          ) : (
            String(index + 1).padStart(2, `0`)
          )}
        </span>
        <div>
          <h3>{exercise.name}</h3>
          <p>
            {exercise.logs.length}
            {` sets × `}
            {exercise.target}
            {exercise.perSide ? ` / side` : ``}
            <span>
              {` · `}
              {exercise.group}
            </span>
          </p>
        </div>
        <span className={`set-badge`}>
          {doneCount}
          {`/`}
          {exercise.logs.length}
        </span>
        <ChevronRight size={17} className={expanded ? `rotated` : ``} />
      </button>
      {expanded && (
        <div className={`exercise-body`}>
          {exercise.mode === 'timed' && !showTimedLoad && <button type="button" className="text-button" onClick={() => setShowTimedLoad(true)}>Add optional external load</button>}
          {exercise.cue && <p className={`exercise-cue`}>{exercise.cue}</p>}
          <ExerciseGuide exercise={exercise} />
          {exercise.measurement && (
            <p className={`small-note`}>
              {measurementLabel(exercise)}
              {` · optional, best jump in each set`}
            </p>
          )}
          <div className={`exercise-reference`}>
            <span>
              <RotateCcwClock size={14} />
              {firstWorking
                ? `Set 1 · ${firstWorking.session.date} · ${formatPreviousSet(exercise, firstWorking.log)}${firstWorking.log.rir == null ? '' : ' · RIR ' + firstWorking.log.rir}`
                : last ? 'No comparable first set' : 'No previous workout yet'}
            </span>
            {weightDelta !== null && (
              <span className={`delta ${weightDelta > 0 ? `positive` : ``}`}>
                {weightDelta > 0 ? `+` : ``}
                {formatNumber(weightDelta)}
                {' kg vs set 1'}
              </span>
            )}
          </div>
          <Table className={`log-table`}>
            <TableHeader>
              <TableRow>
                <TableHead>{`Set`}</TableHead>
                <TableHead>{`Last time`}</TableHead>
                {showWeightColumn && (
                  <TableHead>
                    {exercise.loadBasis ? 'kg / hand' : 'kg'}
                    {exercise.mode === `bodyweight` ? ` +` : ``}
                  </TableHead>
                )}
                <TableHead>
                  {exercise.mode === `timed`
                    ? timedInMinutes
                      ? `min`
                      : `sec`
                    : exercise.quantityUnit ?? `reps`}
                </TableHead>
                {exercise.measurement && <TableHead>{`cm`}</TableHead>}
                <TableHead className={`done-head`}>{`Done`}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exercise.logs.map((t, n) => {
                const prior = previousSet(t.originalSetIndex ?? n);
                return (
                  <TableRow className={t.done ? `set-done` : ``} key={t.id}>
                    <TableCell className={`set-index`}>{n + 1}</TableCell>
                    <TableCell className={`last-set`}>
                      {prior ? `${formatPreviousSet(exercise, prior.log)} · ${prior.session.date}` : '—'}
                      {t.inputSources?.kg === 'default' && t.kg === exercise.defaultKg && !t.done && ' · Planned load'}
                    </TableCell>
                    {showWeightColumn && (
                      <TableCell>
                        <DecimalWeightInput
                          placeholder={
                            exercise.mode === `bodyweight` ? `BW` : `—`
                          }
                          label={`${exercise.name} set ${n + 1} weight in kilograms`}
                          value={t.kg}
                          onValidityChange={(valid) => {
                            valid
                              ? invalidWeightInputs.current.delete(t.id)
                              : invalidWeightInputs.current.add(t.id);
                          }}
                          onChange={(kg, valid) =>
                            onSet(t.id, {
                              kg,
                              ...(!valid ? { done: !1 } : {}),
                            })
                          }
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <input
                        className={`set-input`}
                        type={`number`}
                        min={`0`}
                        max={
                          exercise.mode === `timed`
                            ? timedInMinutes
                              ? 1440
                              : 86400
                            : 1e3
                        }
                        step={timedInMinutes ? `0.1` : `1`}
                        inputMode={timedInMinutes ? `decimal` : `numeric`}
                        placeholder={exercise.target.match(/\d+/)?.[0] ?? `—`}
                        aria-label={`${exercise.name} set ${n + 1} ${exercise.mode === `timed` ? (timedInMinutes ? `minutes` : `seconds`) : exercise.quantityUnit === `m` ? `distance in metres` : `reps`}`}
                        value={
                          exercise.mode === `timed`
                            ? t.seconds === null
                              ? ``
                              : formatNumber(
                                  t.seconds / (timedInMinutes ? 60 : 1),
                                ).replace(/,/g, ``)
                            : (t.reps ?? ``)
                        }
                        onChange={(n) => {
                          let r = parseAmount(
                            n.target.value,
                            exercise.mode === `timed`
                              ? timedInMinutes
                                ? 1440
                                : 86400
                              : 1e3,
                          );
                          onSet(
                            t.id,
                            exercise.mode === `timed`
                              ? {
                                  seconds:
                                    r === null
                                      ? null
                                      : r * (timedInMinutes ? 60 : 1),
                                }
                              : {
                                  reps: r === null ? null : Math.trunc(r),
                                },
                          );
                        }}
                      />
                    </TableCell>
                    {exercise.measurement && (
                      <TableCell>
                        <input
                          className={`set-input`}
                          type={`number`}
                          min={`0`}
                          max={`1000`}
                          step={`0.1`}
                          inputMode={`decimal`}
                          placeholder={`—`}
                          aria-label={`${exercise.name} set ${n + 1} ${measurementLabel(exercise)}`}
                          value={t.measurementCm ?? ``}
                          onChange={(e) =>
                            onSet(t.id, {
                              measurementCm: parseAmount(e.target.value, 1e3),
                            })
                          }
                        />
                      </TableCell>
                    )}
                    <TableCell className={`done-cell`}>
                      <Checkbox
                        className={`set-check`}
                        checked={t.done}
                        disabled={t.done}
                        aria-label={`Complete ${exercise.name} set ${n + 1}`}
                        onCheckedChange={(e) => {
                          if (e === !0 && invalidWeightInputs.current.has(t.id)) {
                            toast.error(`Enter a weight between 0 and 2,000 kg using . or ,`);
                            return;
                          }
                          if (e === true) onDone(t.id, true);
                        }}
                      />
                      <button type="button" className="set-undo" disabled={!t.done}
                        aria-label={`Undo ${exercise.name} set ${n + 1}`} onClick={() => onDone(t.id, false)}>Undo</button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {removeConfirmationOpen && (
            <div className={`set-details`}>
              <p className={`small-note`}>
                {`RIR = reps left in reserve. Time is in seconds`}
                {exercise.perSide ? `, per side` : ``}
                {`.`}
              </p>
              {exercise.logs.map((e, t) => (
                <div key={e.id}>
                  <span>
                    {`Set `}
                    {t + 1}
                  </span>
                  <label>
                    {`Time`}
                    <input
                      type={`number`}
                      inputMode={`numeric`}
                      min={`0`}
                      max={`86400`}
                      placeholder={`sec`}
                      value={e.seconds ?? ``}
                      onChange={(t) =>
                        onSet(e.id, {
                          seconds: parseAmount(t.target.value, 86400),
                        })
                      }
                    />
                  </label>
                  <label>
                    {`RIR`}
                    <input
                      type={`number`}
                      inputMode={`numeric`}
                      min={`0`}
                      max={`10`}
                      placeholder={`0–10`}
                      value={e.rir ?? ``}
                      onChange={(t) =>
                        onSet(e.id, {
                          rir: parseAmount(t.target.value, 10),
                        })
                      }
                    />
                  </label>
                  {editing && e.done && exercise.mode !== 'timed' && <label className="history-form-check">
                    <input type="checkbox" checked={!!e.formBreak} aria-label={`Form broke down on ${exercise.name} set ${t + 1}`}
                      onChange={event => onSet(e.id, { formBreak: event.target.checked })} />
                    Form broke down
                  </label>}
                </div>
              ))}
            </div>
          )}
          <div className={`exercise-tools`}>
            <div>
              <button
                className={`text-button`}
                disabled={exercise.logs.length >= 30}
                onClick={onAdd}
              >
                <Plus size={14} />
                {` Add set`}
              </button>
              <button
                className={`text-button muted`}
                onClick={() =>
                  setRemoveConfirmationOpen(!removeConfirmationOpen)
                }
              >
                {removeConfirmationOpen ? `Hide` : editing && exercise.mode !== 'timed' ? 'Effort, form & time' : `Time & RIR`}
              </button>
              {exercise.logs.length > 1 && (
                <button
                  className={`text-button muted`}
                  aria-label={`Remove last set of ${exercise.name}`}
                  onClick={onRemove}
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              className={`movement-timer ${exercise.runningSince === null ? `` : `running`}`}
              disabled={editing}
              onClick={onTimer}
              aria-label={`${exercise.runningSince === null ? `Start` : `Stop`} timer for ${exercise.name}`}
            >
              <Timer size={15} />
              <span>{formatElapsedTime(formatDuration(exercise, now))}</span>
              {!editing &&
                (exercise.runningSince === null ? (
                  <Play size={13} />
                ) : (
                  <Pause size={13} />
                ))}
            </button>
          </div>
          {last && (
            <p className={`small-note side-note`}>
              {`Last movement time: `}
              {formatElapsedTime(formatDuration(last.exercise))}
              {` · `}
              {previousLogs.length}
              {` sets.`}
            </p>
          )}
          {exercise.perSide && (
            <p
              className={`small-note side-note`}
            >{`Enter reps or time per side. Use a consistent weight convention each session.`}</p>
          )}
        </div>
      )}
    </section>
  );
}
function ExerciseEditor({
  exercise: exercise,
  onChange: onChange,
  onRemove: onRemove,
}) {
  return (
    <div className={`plan-exercise-editor`}>
      <div className={`edit-exercise-name`}>
        <label className={`field-label`}>
          {`Movement`}
          <input
            value={exercise.name}
            maxLength={120}
            onChange={(n) =>
              onChange({
                ...exercise,
                name: n.target.value,
                key:
                  n.target.value
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, `-`)
                    .slice(0, 110) || exercise.key,
              })
            }
          />
        </label>
        <button
          className={`icon-button`}
          aria-label={`Remove ${exercise.name}`}
          onClick={onRemove}
        >
          <X size={18} />
        </button>
      </div>
      <div className={`exercise-editor-grid`}>
        <label className={`field-label`}>
          {`Sets`}
          <input
            type={`number`}
            min={`1`}
            max={`20`}
            value={exercise.sets}
            onChange={(n) =>
              onChange({
                ...exercise,
                sets: Number(n.target.value),
              })
            }
          />
        </label>
        <label className={`field-label`}>
          {`Target`}
          <input
            maxLength={60}
            value={exercise.target}
            onChange={(n) =>
              onChange({
                ...exercise,
                target: n.target.value,
              })
            }
          />
        </label>
        <label className={`field-label`}>
          {`Rest · sec`}
          <input
            type={`number`}
            min={`0`}
            max={`600`}
            value={exercise.rest}
            onChange={(n) =>
              onChange({
                ...exercise,
                rest: Number(n.target.value),
              })
            }
          />
        </label>
        <label className={`field-label`}>
          {`Logging`}
          <Select
            value={exercise.mode}
            onValueChange={(n) =>
              onChange({
                ...exercise,
                mode: n,
              })
            }
          >
            <SelectTrigger className={`wide-select`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={`weight`}>{`Weight + reps`}</SelectItem>
              <SelectItem
                value={`bodyweight`}
              >{`Bodyweight + reps`}</SelectItem>
              <SelectItem value={`timed`}>{`Time`}</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>
      <label className={`field-label`}>
        {`Technique / pairing notes`}
        <textarea
          maxLength={500}
          value={exercise.cue ?? ``}
          onChange={(n) =>
            onChange({
              ...exercise,
              cue: n.target.value,
            })
          }
        />
      </label>
      <label className={`checkbox-label`}>
        <Checkbox
          checked={exercise.perSide}
          onCheckedChange={(n) =>
            onChange({
              ...exercise,
              perSide: n === !0,
            })
          }
        />
        {` Reps / time are per side`}
      </label>
    </div>
  );
}
var formatNumber = (e) =>
  new Intl.NumberFormat(`en-GB`, {
    maximumFractionDigits: 1,
  }).format(e);
var parseAmount = (e, t = 2e3) =>
  e.trim() === ``
    ? null
    : Math.min(t, Math.max(0, Number(e.replace(`,`, `.`)) || 0));
var sessionKindLabel = (e) =>
  e === `strength` ? `Gym` : e === `sport` ? `Volleyball` : `Recovery`;
var SessionKindIcon = ({ kind: e, ...t }) =>
  e === `strength` ? (
    <Dumbbell {...t} />
  ) : e === `sport` ? (
    <Activity {...t} />
  ) : (
    <Leaf {...t} />
  );
export default GymApp;
