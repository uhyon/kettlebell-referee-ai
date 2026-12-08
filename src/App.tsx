import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  FileVideo,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Square,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getDisciplineRuleSummary, RULE_PROFILES } from './engine/ruleProfiles';
import { KettlebellRefereeEngine } from './engine/kettlebellRefereeEngine';
import { SyntheticKettlebellSimulator } from './engine/syntheticSimulator';
import { renderRefereeStage } from './engine/skeletonRenderer';
import { poseVisionService } from './engine/poseVisionService';
import { refereeAudio } from './engine/audioAnnouncer';
import { loadWorkoutHistory, saveWorkoutEntry } from './engine/workoutHistoryStore';
import { PostSetReportModal } from './components/PostSetReportModal';
import { FoulReplayViewer } from './components/FoulReplayViewer';
import { FieldReadinessModal } from './components/FieldReadinessModal';
import type {
  BellMode,
  BiathlonRecord,
  Discipline,
  FederationMode,
  InputSourceMode,
  JudgeProtocolEvent,
  RefereeSnapshot,
  SetConfiguration,
  SimulatorScenario,
  WorkoutHistoryEntry,
} from './types/referee';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const INITIAL_CONFIG: SetConfiguration = {
  discipline: 'JERK',
  bellMode: 'DOUBLE',
  federation: 'IUKL',
  trainingMode: 'STRICT_COMPETITION',
  durationSec: 600,
  kettlebellKg: 24,
  allowUnlimitedHandSwitch: false,
  calibratedRightElbowDeg: null,
  calibratedLeftElbowDeg: null,
  voiceEnabled: true,
};

const INITIAL_SNAPSHOT: RefereeSnapshot = {
  discipline: 'JERK',
  bellMode: 'DOUBLE',
  validReps: 0,
  rightHandReps: 0,
  leftHandReps: 0,
  noCountReps: 0,
  yellowCards: 0,
  redCardStopped: false,
  stopReasonKo: null,
  telemetry: {
    phase: 'IDLE',
    activeHand: 'BOTH',
    handSwitchesUsed: 0,
    workingElbowDeg: 180,
    secondaryElbowDeg: 180,
    supportKneeDeg: 180,
    torsoLeanDeg: 0,
    wristHeightNorm: -0.14,
    wristAsymmetryNorm: 0,
    wristSpeedNorm: 0,
    elbowToTorsoNorm: 0.1,
    freeHandDistNorm: 0.5,
    rackFixationProgress: 0,
    fixationProgress: 0,
    fixationHeldMs: 0,
    consecutiveSwings: 0,
  },
  repMetrics: [],
  latestEvent: null,
  events: [],
};

export function App() {
  const [config, setConfig] = useState<SetConfiguration>(INITIAL_CONFIG);
  const [sourceMode, setSourceMode] = useState<InputSourceMode>('SIMULATOR');
  const [sessionState, setSessionState] = useState<'READY' | 'COUNTDOWN' | 'RUNNING' | 'FINISHED'>('READY');
  const [countdownSec, setCountdownSec] = useState<number>(5);
  const [countdownRestartTick, setCountdownRestartTick] = useState<number>(0);
  const [falseStartRealigning, setFalseStartRealigning] = useState<boolean>(false);
  const [falseStartCount, setFalseStartCount] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [biathlon, setBiathlon] = useState<BiathlonRecord>({ jerkReps: null, snatchReps: null });
  const [history, setHistory] = useState<WorkoutHistoryEntry[]>(() => loadWorkoutHistory());
  const [replayEvent, setReplayEvent] = useState<JudgeProtocolEvent | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [manualBenchmarkTarget, setManualBenchmarkTarget] = useState<string>('');

  const [visionStatus, setVisionStatus] = useState<string>('3대 종목 AI 심판 + 리플레이 버퍼 활성 (60fps)');
  const [visionReady, setVisionReady] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoFileUrl, setVideoFileUrl] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState<boolean>(false);
  const [fieldModalOpen, setFieldModalOpen] = useState<boolean>(false);
  const [calloutBanner, setCalloutBanner] = useState<{
    outcome: RefereeSnapshot['events'][number]['outcome'];
    text: string;
  } | null>(null);

  const engineRef = useRef<KettlebellRefereeEngine>(new KettlebellRefereeEngine(INITIAL_CONFIG));
  const simulatorRef = useRef<SyntheticKettlebellSimulator>(new SyntheticKettlebellSimulator());
  const [snapshot, setSnapshot] = useState<RefereeSnapshot>(INITIAL_SNAPSHOT);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const sessionStateRef = useRef(sessionState);
  const sourceModeRef = useRef(sourceMode);
  const configRef = useRef(config);
  const countdownSecRef = useRef(countdownSec);
  const falseStartRealigningRef = useRef(falseStartRealigning);
  const falseStartTimersRef = useRef<number[]>([]);
  const setStartPerfMsRef = useRef<number | null>(null);
  const elapsedSecRef = useRef<number>(0);
  const bannerTimeoutRef = useRef<number | null>(null);
  const announcedMarksRef = useRef<Set<string>>(new Set());

  const activeRule = useMemo(() => RULE_PROFILES[config.federation], [config.federation]);
  const ruleSummaries = useMemo(
    () => getDisciplineRuleSummary(config.federation, config.discipline),
    [config.federation, config.discipline]
  );

  // Capture PWA Install Prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  useEffect(() => {
    sourceModeRef.current = sourceMode;
  }, [sourceMode]);

  useEffect(() => {
    countdownSecRef.current = countdownSec;
  }, [countdownSec]);

  useEffect(() => {
    falseStartRealigningRef.current = falseStartRealigning;
  }, [falseStartRealigning]);

  useEffect(() => {
    configRef.current = config;
    engineRef.current.updateConfig(config);
    simulatorRef.current.configure(config.discipline, config.bellMode);
    refereeAudio.setEnabled(config.voiceEnabled);
    setSnapshot(engineRef.current.getSnapshot());
  }, [config]);

  const clearFalseStartTimers = useCallback(() => {
    falseStartTimersRef.current.forEach((id) => window.clearTimeout(id));
    falseStartTimersRef.current = [];
  }, []);

  const showBanner = useCallback(
    (outcome: RefereeSnapshot['events'][number]['outcome'], text: string) => {
      setCalloutBanner({ outcome, text });
      if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
      bannerTimeoutRef.current = window.setTimeout(() => setCalloutBanner(null), 2600);
    },
    []
  );

  const triggerFalseStartProcedure = useCallback(() => {
    if (falseStartRealigningRef.current) return;
    clearFalseStartTimers();
    const remAtTrigger = countdownSecRef.current;

    setFalseStartRealigning(true);
    falseStartRealigningRef.current = true;
    setFalseStartCount((c) => c + 1);

    if (sourceModeRef.current === 'SIMULATOR') {
      simulatorRef.current.triggerFalseStartMotion();
    }

    refereeAudio.playTone('FALSE_START');
    refereeAudio.speak('Stop! Put kettlebell on platform and restart', true);
    showBanner(
      'FALSE_START',
      '부정 출발 감지 (IUKL §6.3): 플랫폼 착지 확인 후 5초 카운트다운을 재시작합니다'
    );

    // Record protocol event at the peak of the premature lift so replayClip captures the lift-off
    const logTimer = window.setTimeout(() => {
      engineRef.current.recordFalseStart(remAtTrigger);
      setSnapshot(engineRef.current.getSnapshot());
    }, sourceModeRef.current === 'SIMULATOR' ? 560 : 40);

    // Resume 5s countdown once kettlebell settles back onto platform
    const resumeTimer = window.setTimeout(() => {
      setFalseStartRealigning(false);
      falseStartRealigningRef.current = false;
      setCountdownSec(5);
      setCountdownRestartTick((t) => t + 1);
    }, 1400);

    falseStartTimersRef.current = [logTimer, resumeTimer];
  }, [clearFalseStartTimers, showBanner]);

  const persistCompletedSet = useCallback((snap: RefereeSnapshot, durationDoneSec: number) => {
    if (snap.validReps === 0 && snap.noCountReps === 0 && snap.yellowCards === 0) return;
    const avgElbow = snap.repMetrics.length
      ? snap.repMetrics.reduce((a, b) => a + b.elbowDeg, 0) / snap.repMetrics.length
      : 0;
    const avgFix = snap.repMetrics.length
      ? snap.repMetrics.reduce((a, b) => a + b.fixationMs, 0) / snap.repMetrics.length
      : 0;
    const entry: WorkoutHistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateIso: new Date().toISOString(),
      discipline: snap.discipline,
      bellMode: snap.bellMode,
      federation: configRef.current.federation,
      kettlebellKg: configRef.current.kettlebellKg,
      elapsedSec: durationDoneSec,
      validReps: snap.validReps,
      noCountReps: snap.noCountReps,
      yellowCards: snap.yellowCards,
      redCardStopped: snap.redCardStopped,
      stopReasonKo: snap.stopReasonKo,
      avgRpm: durationDoneSec >= 4 ? snap.validReps / (durationDoneSec / 60) : 0,
      avgElbowDeg: avgElbow,
      avgFixationMs: avgFix,
    };
    setHistory(saveWorkoutEntry(entry));
  }, []);

  const stopCameraStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current && sourceModeRef.current === 'CAMERA') {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleSelectDiscipline = (disc: Discipline) => {
    const nextBell: BellMode = disc === 'SNATCH' ? 'SINGLE' : config.bellMode;
    setConfig((prev) => ({ ...prev, discipline: disc, bellMode: nextBell }));
    setSessionState('READY');
    setElapsedSec(0);
    elapsedSecRef.current = 0;
    setCalloutBanner(null);
  };

  const handleSelectSource = useCallback(
    async (nextMode: InputSourceMode) => {
      setCameraError(null);
      if (nextMode === sourceMode) return;
      if (sourceMode === 'CAMERA') stopCameraStream();

      setSourceMode(nextMode);
      engineRef.current.reset();
      simulatorRef.current.reset();
      setSnapshot(engineRef.current.getSnapshot());
      setSessionState('READY');
      setElapsedSec(0);
      elapsedSecRef.current = 0;

      if (nextMode === 'SIMULATOR') {
        setVisionReady(true);
        setVisionStatus('3대 종목 AI 심판 + 리플레이 버퍼 활성 (60fps)');
        return;
      }

      setVisionReady(false);
      setVisionStatus('MediaPipe Pose Landmarker (3D Full) 로딩 중...');
      try {
        const { delegate } = await poseVisionService.initialize('FULL');
        setVisionReady(true);
        setVisionStatus(`MediaPipe Pose 3D 준비 완료 (${delegate} 가속)`);

        if (nextMode === 'CAMERA') {
          if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError('현재 브라우저에서 카메라 장치 접근(getUserMedia)을 지원하지 않습니다.');
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: false,
          });
          mediaStreamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '초기화 실패';
        setCameraError(`카메라 연결 실패 (${msg}). [시뮬레이터] 또는 [영상 파일 판정] 탭을 이용해 주세요.`);
      }
    },
    [sourceMode, stopCameraStream]
  );

  // 5-4-3-2-1 Countdown Timer (pauses during false-start platform realignment)
  useEffect(() => {
    if (sessionState !== 'COUNTDOWN' || falseStartRealigning) return;
    refereeAudio.playTone('COUNTDOWN');
    refereeAudio.speak(String(countdownSec), true);

    const id = window.setTimeout(() => {
      if (countdownSec > 1) {
        setCountdownSec((c) => c - 1);
      } else {
        announcedMarksRef.current.clear();
        refereeAudio.playTone('START_HORN');
        refereeAudio.speak('Start!', true);
        setStartPerfMsRef.current = performance.now();
        elapsedSecRef.current = 0;
        setElapsedSec(0);
        setSessionState('RUNNING');
        if (sourceModeRef.current === 'VIDEO_FILE' && videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.play().catch(() => {});
        }
      }
    }, 1000);

    return () => window.clearTimeout(id);
  }, [sessionState, countdownSec, falseStartRealigning, countdownRestartTick]);

  // 60fps Main Vision + Official Time Control + Referee FSM Loop
  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = performance.now();
    let lastUiSyncMs = 0;

    const loop = (nowMs: number) => {
      const dtSec = Math.min(0.08, Math.max(0.005, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const isRunning = sessionStateRef.current === 'RUNNING';
      const isCountdown = sessionStateRef.current === 'COUNTDOWN';

      // Phase 3 Official Competition Time Announcements (IUKL §6.4)
      if (isRunning && setStartPerfMsRef.current !== null) {
        const nextElapsed = (nowMs - setStartPerfMsRef.current) / 1000;
        elapsedSecRef.current = nextElapsed;
        const dur = configRef.current.durationSec;
        const rem = dur - nextElapsed;

        // Every full minute elapsed
        const wholeMin = Math.floor(nextElapsed / 60);
        if (wholeMin >= 1 && nextElapsed < dur - 55) {
          const key = `m-${wholeMin}`;
          if (!announcedMarksRef.current.has(key)) {
            announcedMarksRef.current.add(key);
            refereeAudio.speak(`${wholeMin} ${wholeMin === 1 ? 'minute' : 'minutes'}`, false);
            showBanner('SWITCH', `경과 시간 ${wholeMin}분 (남은 시간 ${Math.round(rem / 60)}분)`);
          }
        }

        // Final-minute control announcements: 50s, 30s, 10s, 5, 4, 3, 2, 1
        for (const secMark of [50, 30, 10, 5, 4, 3, 2, 1]) {
          if (rem <= secMark && rem > secMark - 0.85) {
            const key = `r-${secMark}`;
            if (!announcedMarksRef.current.has(key)) {
              announcedMarksRef.current.add(key);
              if (secMark <= 5) refereeAudio.playTone('COUNTDOWN');
              refereeAudio.speak(secMark >= 10 ? `${secMark} seconds` : String(secMark), secMark <= 5);
            }
          }
        }

        if (nextElapsed >= dur) {
          refereeAudio.playTone('STOP');
          refereeAudio.speak('Stop! Time is up', true);
          setSessionState('FINISHED');
          setElapsedSec(dur);
          if (sourceModeRef.current === 'VIDEO_FILE' && videoRef.current) {
            videoRef.current.pause();
          }
          persistCompletedSet(engineRef.current.getSnapshot(), dur);
        }
      }

      let landmarks = null;
      let kettlebells: Array<{ x: number; y: number }> | undefined;

      if (sourceModeRef.current === 'SIMULATOR') {
        const simStep = simulatorRef.current.step(dtSec, isRunning, isCountdown);
        landmarks = simStep.landmarks;
        kettlebells = simStep.kettlebells;
      } else if (videoRef.current && videoRef.current.readyState >= 2) {
        landmarks = poseVisionService.detectVideoFrame(videoRef.current, nowMs);
      }

      // IUKL §6.3 False Start Detection during Countdown in Live Camera
      if (isCountdown && !falseStartRealigningRef.current && sourceModeRef.current === 'CAMERA' && landmarks) {
        if (engineRef.current.detectCountdownFalseStart(landmarks)) {
          triggerFalseStartProcedure();
        }
      }

      if (landmarks) {
        const ev = engineRef.current.processFrame(
          landmarks,
          nowMs,
          elapsedSecRef.current,
          isRunning,
          kettlebells
        );

        if (ev) {
          refereeAudio.playTone(ev.outcome);
          refereeAudio.speak(ev.voiceCall, ev.outcome !== 'VALID');
          showBanner(ev.outcome, ev.titleKo);

          if (ev.outcome === 'SWITCH' && sourceModeRef.current === 'SIMULATOR') {
            simulatorRef.current.notifyExternalSwitch();
          }
          if (ev.outcome === 'STOP') {
            setSessionState('FINISHED');
            if (sourceModeRef.current === 'VIDEO_FILE' && videoRef.current) {
              videoRef.current.pause();
            }
            persistCompletedSet(engineRef.current.getSnapshot(), elapsedSecRef.current);
          }
          setSnapshot(engineRef.current.getSnapshot());
        }
      }

      const snap = engineRef.current.getSnapshot();
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.max(640, Math.round(rect.width));
        const targetH = Math.max(400, Math.round(rect.height));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderRefereeStage({
            ctx,
            width: canvas.width,
            height: canvas.height,
            landmarks,
            telemetry: snap.telemetry,
            discipline: configRef.current.discipline,
            mirrored: sourceModeRef.current === 'CAMERA',
            isSimulator: sourceModeRef.current === 'SIMULATOR',
            kettlebells,
            kettlebellKg: configRef.current.kettlebellKg,
            redCardStopped: snap.redCardStopped,
          });
        }
      }

      if (nowMs - lastUiSyncMs >= 66) {
        lastUiSyncMs = nowMs;
        setSnapshot(snap);
        if (sessionStateRef.current === 'RUNNING') {
          setElapsedSec(elapsedSecRef.current);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearFalseStartTimers();
      stopCameraStream();
    };
  }, [clearFalseStartTimers, persistCompletedSet, showBanner, stopCameraStream, triggerFalseStartProcedure]);

  const handleReset = () => {
    clearFalseStartTimers();
    setFalseStartRealigning(false);
    falseStartRealigningRef.current = false;
    setFalseStartCount(0);
    engineRef.current.reset();
    simulatorRef.current.configure(config.discipline, config.bellMode);
    simulatorRef.current.reset();
    announcedMarksRef.current.clear();
    setSnapshot(engineRef.current.getSnapshot());
    setCalloutBanner(null);
    setElapsedSec(0);
    elapsedSecRef.current = 0;
    setManualBenchmarkTarget('');
    setSessionState('READY');
    if (sourceMode === 'VIDEO_FILE' && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const handleStartWithCountdown = () => {
    handleReset();
    setCountdownSec(5);
    setSessionState('COUNTDOWN');
  };

  const handleQuickStart = () => {
    handleReset();
    refereeAudio.playTone('START_HORN');
    refereeAudio.speak('Start!', true);
    setStartPerfMsRef.current = performance.now();
    elapsedSecRef.current = 0;
    setElapsedSec(0);
    setSessionState('RUNNING');
    if (sourceMode === 'VIDEO_FILE' && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleStopManual = () => {
    setSessionState('FINISHED');
    refereeAudio.playTone('STOP');
    refereeAudio.speak('Stop!', true);
    if (sourceMode === 'VIDEO_FILE' && videoRef.current) {
      videoRef.current.pause();
    }
    persistCompletedSet(engineRef.current.getSnapshot(), elapsedSecRef.current);
    setReportOpen(true);
  };

  const handleRun100Benchmark = () => {
    handleReset();
    const cycleSec =
      config.discipline === 'JERK' ? 3.2 : config.discipline === 'LONG_CYCLE' ? 4.0 : 3.1;
    const totalSec = 100 * cycleSec;
    const dt = 1 / 60;
    const steps = Math.round(totalSec * 60) + 12;
    let simMs = 1000;

    for (let i = 0; i < steps; i++) {
      const stepRes = simulatorRef.current.step(dt, true);
      engineRef.current.processFrame(stepRes.landmarks, simMs, i * dt, true, stepRes.kettlebells);
      simMs += dt * 1000;
    }

    const finalSnap = engineRef.current.getSnapshot();
    elapsedSecRef.current = totalSec;
    setElapsedSec(totalSec);
    setSessionState('FINISHED');
    setSnapshot(finalSnap);
    persistCompletedSet(finalSnap, totalSec);
    setManualBenchmarkTarget('100');
    setReportOpen(true);
  };

  const handleSaveToBiathlon = () => {
    if (config.discipline === 'JERK') {
      setBiathlon((prev) => ({ ...prev, jerkReps: snapshot.validReps }));
      showBanner('VALID', `바이애슬론 저크 기록 저장 완료: ${snapshot.validReps}점`);
    } else if (config.discipline === 'SNATCH') {
      setBiathlon((prev) => ({ ...prev, snatchReps: snapshot.validReps }));
      showBanner('VALID', `바이애슬론 스내치 기록 저장 완료: ${(snapshot.validReps * 0.5).toFixed(1)}점`);
    }
  };

  const handleCalibrateElbow = () => {
    const currentDeg = Math.round(snapshot.telemetry.workingElbowDeg);
    const hand = snapshot.telemetry.activeHand;
    setConfig((prev) => ({
      ...prev,
      calibratedRightElbowDeg: hand !== 'LEFT' ? currentDeg : prev.calibratedRightElbowDeg,
      calibratedLeftElbowDeg: hand !== 'RIGHT' ? currentDeg : prev.calibratedLeftElbowDeg,
    }));
    showBanner('SWITCH', `해부학적 최대 팔꿈치 신전 각도 ${currentDeg}° 등록 완료`);
  };

  const handleInjectScenario = (scenario: SimulatorScenario) => {
    if (sessionState !== 'RUNNING') {
      handleQuickStart();
    }
    simulatorRef.current.enqueueScenario(scenario);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoFileUrl) URL.revokeObjectURL(videoFileUrl);
    setVideoFileUrl(URL.createObjectURL(file));
    handleReset();
  };

  const remainingSec = Math.max(0, config.durationSec - elapsedSec);
  const currentRpm = elapsedSec >= 4 ? (snapshot.validReps / (elapsedSec / 60)).toFixed(1) : '0.0';
  const biathlonPoints =
    biathlon.jerkReps === 0
      ? 0
      : (biathlon.jerkReps ?? 0) * 1.0 + (biathlon.snatchReps ?? 0) * 0.5;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <Activity size={19} color="var(--signal-valid)" />
          </div>
          <div>
            <h1 className="brand-title">GirevoyJudge AI</h1>
            <p className="brand-subtitle">
              국제 케틀벨 스포츠 AI 심판 PWA · v1.0 정식 배포 (Phase 4 필드 검증 · 투명 성능 공시)
            </p>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="segmented-group" role="group" aria-label="종목 선택">
            {(
              [
                ['JERK', '① 저크'],
                ['LONG_CYCLE', '② 롱사이클'],
                ['SNATCH', '③ 스내치'],
              ] as Array<[Discipline, string]>
            ).map(([disc, label]) => (
              <button
                key={disc}
                id={`btn-disc-${disc.toLowerCase()}`}
                className={`segmented-btn ${config.discipline === disc ? 'active' : ''}`}
                onClick={() => handleSelectDiscipline(disc)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="segmented-group" role="group" aria-label="국제 연맹 규정 선택">
            {(['IUKL', 'WKSF'] as FederationMode[]).map((fed) => (
              <button
                key={fed}
                id={`btn-fed-${fed.toLowerCase()}`}
                className={`segmented-btn ${config.federation === fed ? 'active' : ''}`}
                onClick={() => setConfig((prev) => ({ ...prev, federation: fed }))}
              >
                <span>{fed}</span>
                {fed === 'IUKL' && <span className="segmented-tag">기본</span>}
              </button>
            ))}
          </div>

          <button
            id="btn-mode-toggle"
            className={`icon-btn ${config.trainingMode === 'STRICT_COMPETITION' ? 'active' : ''}`}
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                trainingMode:
                  prev.trainingMode === 'STRICT_COMPETITION'
                    ? 'COACHING_PRACTICE'
                    : 'STRICT_COMPETITION',
              }))
            }
          >
            <ShieldAlert size={15} />
            {config.trainingMode === 'STRICT_COMPETITION' ? '실전 심판' : '연습 코칭'}
          </button>

          <button
            id="btn-voice-toggle"
            className={`icon-btn ${config.voiceEnabled ? 'active' : ''}`}
            onClick={() => setConfig((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }))}
          >
            {config.voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {config.voiceEnabled ? '음성 ON' : '음성 OFF'}
          </button>

          {installPrompt && (
            <button
              id="btn-install-pwa"
              className="icon-btn active"
              onClick={() => {
                installPrompt.prompt().catch(() => {});
                setInstallPrompt(null);
              }}
            >
              <Download size={15} />
              앱 설치
            </button>
          )}

          <button
            id="btn-open-field-readiness"
            className="icon-btn"
            onClick={() => setFieldModalOpen(true)}
          >
            <ShieldCheck size={15} color="var(--signal-valid)" />
            필드 점검 · 성능 공시
          </button>

          <button id="btn-open-report" className="icon-btn" onClick={() => setReportOpen(true)}>
            <BarChart3 size={15} />
            리포트 · 기록 ({history.length})
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="stage-panel" aria-label="실시간 심판 플랫폼 화면">
          <div className="stage-header">
            <div className="source-tabs" role="tablist">
              <button
                id="tab-source-sim"
                role="tab"
                aria-selected={sourceMode === 'SIMULATOR'}
                className={`source-tab ${sourceMode === 'SIMULATOR' ? 'active' : ''}`}
                onClick={() => handleSelectSource('SIMULATOR')}
              >
                <Cpu size={15} />
                시뮬레이터 (규정 검증)
              </button>
              <button
                id="tab-source-camera"
                role="tab"
                aria-selected={sourceMode === 'CAMERA'}
                className={`source-tab ${sourceMode === 'CAMERA' ? 'active' : ''}`}
                onClick={() => handleSelectSource('CAMERA')}
              >
                <Camera size={15} />
                실시간 카메라
              </button>
              <button
                id="tab-source-video"
                role="tab"
                aria-selected={sourceMode === 'VIDEO_FILE'}
                className={`source-tab ${sourceMode === 'VIDEO_FILE' ? 'active' : ''}`}
                onClick={() => handleSelectSource('VIDEO_FILE')}
              >
                <FileVideo size={15} />
                훈련 영상 파일 판정
              </button>
            </div>

            <div className="engine-status-line">
              <span className={`status-dot ${visionReady ? 'ready' : 'warn'}`} />
              <span>{visionStatus}</span>
            </div>
          </div>

          <div className="viewport-frame">
            <video
              ref={videoRef}
              className={`viewport-video ${sourceMode === 'CAMERA' ? 'mirrored' : ''}`}
              src={sourceMode === 'VIDEO_FILE' && videoFileUrl ? videoFileUrl : undefined}
              playsInline
              muted
              onEnded={() => {
                if (sourceMode === 'VIDEO_FILE' && sessionState === 'RUNNING') {
                  setSessionState('FINISHED');
                  persistCompletedSet(engineRef.current.getSnapshot(), elapsedSecRef.current);
                  setReportOpen(true);
                }
              }}
              style={{ display: sourceMode === 'SIMULATOR' ? 'none' : 'block' }}
            />
            <canvas ref={canvasRef} className="viewport-canvas" />

            <div className="hud-top-row tabular">
              <div className="hud-scoreboard">
                <div className="hud-rep-block">
                  <span className="hud-label">
                    {config.discipline} · {config.bellMode === 'DOUBLE' ? '2 KB' : '1 KB'}
                  </span>
                  <span className="hud-rep-value">{snapshot.validReps}</span>
                </div>
                <div className="hud-divider" />
                <div className="hud-meta-stack">
                  <div>
                    <span className="hud-label">REMAINING · {config.federation}</span>
                    <div className="hud-timer">{formatClock(remainingSec)}</div>
                  </div>
                  <div className="hud-hand-chip">
                    <span>
                      {snapshot.telemetry.activeHand === 'BOTH'
                        ? '양손(2KB)'
                        : snapshot.telemetry.activeHand === 'RIGHT'
                          ? '오른손(R)'
                          : '왼손(L)'}
                    </span>
                    {config.bellMode === 'SINGLE' && (
                      <>
                        <span>·</span>
                        <span>
                          전환 {snapshot.telemetry.handSwitchesUsed}/
                          {config.allowUnlimitedHandSwitch ? '∞' : '1'}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>{currentRpm} RPM</span>
                  </div>
                </div>
              </div>

              <div className="hud-cards-cluster">
                <div className="ref-card-badge">
                  <span className="card-swatch yellow" />
                  <span>경고 {snapshot.yellowCards}</span>
                  <span style={{ color: 'var(--text-muted)' }}>·</span>
                  <span>노카운트 {snapshot.noCountReps}</span>
                </div>
                {snapshot.redCardStopped && (
                  <div className="ref-card-badge">
                    <span className="card-swatch red" />
                    <span style={{ color: 'var(--signal-stop)' }}>STOP</span>
                  </div>
                )}
              </div>
            </div>

            {sourceMode === 'CAMERA' && cameraError && (
              <div className="countdown-overlay" style={{ padding: '1.5rem', textAlign: 'center' }}>
                <ShieldAlert size={36} color="var(--signal-warning)" />
                <p style={{ maxWidth: '460px', fontSize: '0.9rem' }}>{cameraError}</p>
                <button
                  id="btn-fallback-sim"
                  className="btn-secondary"
                  onClick={() => handleSelectSource('SIMULATOR')}
                >
                  시뮬레이터 모드로 전환
                </button>
              </div>
            )}

            {sourceMode === 'VIDEO_FILE' && !videoFileUrl && (
              <div className="countdown-overlay">
                <FileVideo size={40} color="var(--text-secondary)" />
                <p className="countdown-sub">판정할 운동 영상 파일(.mp4, .webm, .mov)을 선택하세요</p>
                <button
                  id="btn-choose-video"
                  className="btn-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  영상 파일 불러오기
                </button>
              </div>
            )}

            {sessionState === 'COUNTDOWN' && (
              <div className={`countdown-overlay tabular ${falseStartRealigning ? 'realigning' : ''}`}>
                <div
                  className="countdown-digit"
                  style={falseStartRealigning ? { color: 'var(--signal-stop)', fontSize: 'clamp(3rem, 7vw, 4.8rem)' } : undefined}
                >
                  {falseStartRealigning ? 'HOLD!' : countdownSec}
                </div>
                {falseStartRealigning ? (
                  <div className="false-start-alert-card">
                    🚨 부정 출발 감지 (IUKL §6.3) — 케틀벨 조기 거상 제지 · 플랫폼 착지 확인 후 5초 재카운트
                  </div>
                ) : (
                  <>
                    {falseStartCount > 0 && (
                      <div className="false-start-settled-pill">
                        ✓ 부정 출발 {falseStartCount}회 감지 기록됨 · 플랫폼 착지 확인 완료 — 5초 재카운트 진행 중
                      </div>
                    )}
                    <div className="countdown-sub">
                      플랫폼 대기 — &quot;Start!&quot; 구령 전 거상 시 부정 출발 재시작 (IUKL §6.3)
                    </div>
                  </>
                )}
                {sourceMode === 'SIMULATOR' && (
                  <button
                    className="btn-secondary"
                    disabled={falseStartRealigning}
                    style={falseStartRealigning ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                    onClick={triggerFalseStartProcedure}
                  >
                    {falseStartRealigning
                      ? '플랫폼 재정렬 동작 진행 중...'
                      : '⚡ 부정 출발(False Start) 감지 테스트'}
                  </button>
                )}
              </div>
            )}

            {snapshot.redCardStopped && (
              <div className="stop-overlay">
                <div className="red-card-graphic" aria-hidden="true" />
                <div className="stop-title">STOP! 세트 강제 종료</div>
                <p className="stop-reason">{snapshot.stopReasonKo}</p>
                <p className="tabular" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem' }}>
                  종료 직전 인정 기록 확정: <strong>{snapshot.validReps}회</strong>
                </p>
                <div className="btn-group" style={{ marginTop: '0.35rem' }}>
                  {snapshot.latestEvent?.replayClip && (
                    <button
                      className="btn-primary"
                      onClick={() => setReplayEvent(snapshot.latestEvent)}
                    >
                      <Play size={15} />
                      강제 종료 순간 리플레이
                    </button>
                  )}
                  <button className="btn-secondary" onClick={() => setReportOpen(true)}>
                    상세 리포트 확인
                  </button>
                  <button className="btn-secondary" onClick={handleReset}>
                    플랫폼 초기화
                  </button>
                </div>
              </div>
            )}

            {calloutBanner && !snapshot.redCardStopped && (
              <div className={`judge-callout-banner ${calloutBanner.outcome}`}>
                {calloutBanner.outcome === 'VALID' && <CheckCircle2 size={20} />}
                <span>{calloutBanner.text}</span>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            style={{ display: 'none' }}
            onChange={handleVideoUpload}
          />

          <div className="stage-controls-bar">
            <div className="primary-actions-row">
              <div className="btn-group">
                {sessionState !== 'RUNNING' && sessionState !== 'COUNTDOWN' ? (
                  <>
                    <button
                      id="btn-start-set"
                      className="btn-primary"
                      onClick={handleStartWithCountdown}
                    >
                      <Play size={16} />
                      대회 카운트다운 출발 (5초)
                    </button>
                    <button
                      id="btn-quick-start"
                      className="btn-secondary"
                      onClick={handleQuickStart}
                    >
                      즉시 출발 (Start!)
                    </button>
                  </>
                ) : (
                  <button id="btn-finish-set" className="btn-danger" onClick={handleStopManual}>
                    <Square size={15} />
                    세트 종료 (Stop!)
                  </button>
                )}

                <button id="btn-reset-set" className="btn-secondary" onClick={handleReset}>
                  <RotateCcw size={15} />
                  초기화
                </button>
              </div>

              <div className="btn-group">
                {sourceMode === 'SIMULATOR' && (
                  <button
                    id="btn-run-100-bench"
                    className="btn-secondary"
                    onClick={handleRun100Benchmark}
                  >
                    <Zap size={15} color="var(--signal-valid)" />
                    100회 고속 검증
                  </button>
                )}

                {(config.discipline === 'JERK' || config.discipline === 'SNATCH') && (
                  <button
                    id="btn-save-biathlon"
                    className="btn-secondary"
                    onClick={handleSaveToBiathlon}
                  >
                    <Trophy size={15} color="var(--signal-warning)" />
                    바이애슬론 반영
                  </button>
                )}

                <button
                  id="btn-calibrate-elbow"
                  className="btn-secondary"
                  onClick={handleCalibrateElbow}
                >
                  <Sliders size={15} />
                  팔꿈치 보정
                </button>
              </div>
            </div>

            {sourceMode === 'SIMULATOR' && (
              <div className="sim-injector">
                <div className="sim-injector-header">
                  <strong>
                    {config.discipline} 파울·규정 시나리오 테스트 ({config.federation} 룰셋 즉시 반영)
                  </strong>
                  <span>연속 클릭 시 대기열에 쌓여 매 회 빠짐없이 판정·북마크됩니다</span>
                </div>

                <div className="sim-chip-grid">
                  <button
                    className="sim-chip"
                    onClick={() => handleInjectScenario('AUTO_VALID')}
                  >
                    <span className="dot" style={{ background: 'var(--signal-valid)' }} />
                    정상 반복 (Valid Count)
                  </button>
                  <button
                    className="sim-chip"
                    onClick={() => handleInjectScenario('PRESS_OUT')}
                  >
                    <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                    프레스 아웃 (No-Count)
                  </button>
                  <button
                    className="sim-chip"
                    onClick={() => handleInjectScenario('NO_FIXATION')}
                  >
                    <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                    상단 픽세이션 미달 (No-Count)
                  </button>

                  {(config.discipline === 'JERK' || config.discipline === 'LONG_CYCLE') && (
                    <>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('NO_RACK_FIXATION')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                        Rack 정지 누락 (No-Count)
                      </button>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('FIRST_DIP_ARM_SEP')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                        첫 딥 팔 분리 (No-Count)
                      </button>
                      {config.bellMode === 'DOUBLE' && (
                        <button
                          className="sim-chip"
                          onClick={() => handleInjectScenario('ASYMMETRIC_LIFT')}
                        >
                          <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                          양손 비동시 거상 (No-Count)
                        </button>
                      )}
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('SHOULDER_REST_STOP')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-stop)' }} />
                        어깨 관절 거치 휴식 (Stop!)
                      </button>
                    </>
                  )}

                  {config.discipline === 'JERK' && (
                    <>
                      {config.federation === 'IUKL' && (
                        <button
                          className="sim-chip"
                          onClick={() => handleInjectScenario('SHOULDER_LINGER')}
                        >
                          <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                          하강 어깨 머무름 (상단 인정 후 경고 §6.12)
                        </button>
                      )}
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('BELOW_BELT_DROP')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-stop)' }} />
                        벨트선 아래 추락 (Stop!)
                      </button>
                    </>
                  )}

                  {config.discipline === 'LONG_CYCLE' && (
                    <>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('SKIPPED_RACK_DESCENT')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                        하강 Rack 생략 직행 (상단 인정 후 경고)
                      </button>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('DOUBLE_SWING')}
                      >
                        <span
                          className="dot"
                          style={{
                            background:
                              config.federation === 'IUKL'
                                ? 'var(--signal-warning)'
                                : 'var(--signal-stop)',
                          }}
                        />
                        클린 전 더블 스윙 ({config.federation === 'IUKL' ? '1회 경고' : '즉시 Stop'})
                      </button>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('THIGH_SUPPORT_STOP')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-stop)' }} />
                        허벅지 지지 휴식 (Stop!)
                      </button>
                    </>
                  )}

                  {config.bellMode === 'SINGLE' && (
                    <>
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('FREE_HAND_TOUCH')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-warning)' }} />
                        자유 손 허벅지 접촉 (No-Count)
                      </button>
                      {config.discipline === 'SNATCH' && (
                        <>
                          <button
                            className="sim-chip"
                            onClick={() => handleInjectScenario('DOUBLE_SWING')}
                          >
                            <span
                              className="dot"
                              style={{
                                background:
                                  config.federation === 'IUKL'
                                    ? 'var(--signal-warning)'
                                    : 'var(--signal-stop)',
                              }}
                            />
                            더블 스윙 ({config.federation === 'IUKL' ? '1회 경고' : '즉시 Stop'})
                          </button>
                          <button
                            className="sim-chip"
                            onClick={() => handleInjectScenario('SHOULDER_TOUCH')}
                          >
                            <span
                              className="dot"
                              style={{
                                background:
                                  config.federation === 'IUKL' &&
                                  snapshot.telemetry.handSwitchesUsed === 0
                                    ? 'var(--signal-switch)'
                                    : 'var(--signal-stop)',
                              }}
                            />
                            어깨 접촉 (
                            {config.federation === 'IUKL' &&
                            snapshot.telemetry.handSwitchesUsed === 0
                              ? 'Switch!'
                              : 'Stop!'}
                            )
                          </button>
                        </>
                      )}
                      <button
                        className="sim-chip"
                        onClick={() => handleInjectScenario('HAND_SWITCH')}
                      >
                        <span className="dot" style={{ background: 'var(--signal-switch)' }} />
                        손 바꿈 (Hand Switch)
                      </button>
                    </>
                  )}

                  <button
                    className="sim-chip"
                    onClick={() => handleInjectScenario('PLATFORM_DROP')}
                  >
                    <span className="dot" style={{ background: 'var(--signal-stop)' }} />
                    바닥 내려놓기 (Stop!)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="side-column" aria-label="세부 규정 설정 및 생체역학 지표">
          <div className="panel-card tabular" style={{ padding: '0.85rem 1.05rem', gap: '0.45rem' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <Trophy size={16} color="var(--signal-warning)" />
                클래식 바이애슬론 합산 보드
              </h2>
              <span className="phase-pill" style={{ color: 'var(--signal-valid)' }}>
                {biathlonPoints.toFixed(1)} PTS
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <span>저크(×1.0): {biathlon.jerkReps !== null ? `${biathlon.jerkReps}회` : '-'}</span>
              <span>스내치(×0.5): {biathlon.snatchReps !== null ? `${biathlon.snatchReps}회` : '-'}</span>
              {(biathlon.jerkReps !== null || biathlon.snatchReps !== null) && (
                <button
                  onClick={() => setBiathlon({ jerkReps: null, snatchReps: null })}
                  style={{ color: 'var(--text-muted)', textDecoration: 'underline', fontSize: '0.74rem' }}
                >
                  기록 리셋
                </button>
              )}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <h2 className="panel-title">종목 · 그립 · 중량 설정</h2>
              <span className="panel-badge">{activeRule.badgeText}</span>
            </div>

            <div className="config-grid">
              {config.discipline !== 'SNATCH' && (
                <div className="field-block">
                  <label className="field-label" htmlFor="select-bell-mode">
                    케틀벨 개수 (양손 / 원암)
                  </label>
                  <select
                    id="select-bell-mode"
                    className="field-select"
                    value={config.bellMode}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, bellMode: e.target.value as BellMode }))
                    }
                  >
                    <option value="DOUBLE">양손 더블 (2 KB · 클래식 표준)</option>
                    <option value="SINGLE">원암 싱글 (1 KB · 손 전환 1회)</option>
                  </select>
                </div>
              )}

              <div className="field-block">
                <label className="field-label" htmlFor="select-duration">
                  제한 시간 / 전환 규정
                </label>
                <select
                  id="select-duration"
                  className="field-select"
                  value={`${config.durationSec}-${config.allowUnlimitedHandSwitch ? 'multi' : 'single'}`}
                  onChange={(e) => {
                    const [secStr, mode] = e.target.value.split('-');
                    setConfig((prev) => ({
                      ...prev,
                      durationSec: Number(secStr),
                      allowUnlimitedHandSwitch: mode === 'multi',
                    }));
                  }}
                >
                  <option value="600-single">10분 클래식 (원암 전환 1회)</option>
                  <option value="300-single">5분 스프린트 (원암 전환 1회)</option>
                  <option value="60-single">1분 타임컨트롤 테스트 (50·30·10·5초 콜)</option>
                  <option value="720-multi">12분 R12 (다회 손 전환)</option>
                  <option value="1800-multi">30분 하프마라톤 (다회 전환)</option>
                </select>
              </div>

              <div className="field-block">
                <label className="field-label" htmlFor="select-kb-weight">
                  케틀벨 공인 중량
                </label>
                <select
                  id="select-kb-weight"
                  className="field-select"
                  value={config.kettlebellKg}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, kettlebellKg: Number(e.target.value) }))
                  }
                >
                  <option value={8}>8 kg (Pink)</option>
                  <option value={12}>12 kg (Blue)</option>
                  <option value={16}>16 kg (Yellow · 표준)</option>
                  <option value={20}>20 kg (Purple)</option>
                  <option value={24}>24 kg (Green · 표준)</option>
                  <option value={28}>28 kg (Orange)</option>
                  <option value={32}>32 kg (Red · 프로)</option>
                </select>
              </div>
            </div>

            <div className="rule-diff-list">
              {ruleSummaries.map((item) => (
                <div key={item.label} className="rule-diff-item">
                  <span className="rule-diff-key">{item.label}</span>
                  <span className="rule-diff-val">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card tabular">
            <div className="panel-header">
              <h2 className="panel-title">실시간 픽세이션 · 대칭성 계측</h2>
              <span className="phase-pill">{snapshot.telemetry.phase}</span>
            </div>

            {config.discipline !== 'SNATCH' && (
              <div className="fixation-meter">
                <div className="fixation-row">
                  <span style={{ color: 'var(--text-secondary)' }}>시작 Rack 정지 확인</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {Math.round(snapshot.telemetry.rackFixationProgress * 100)}%
                  </span>
                </div>
                <div className="metric-bar-track" style={{ height: '6px' }}>
                  <div
                    className="metric-bar-fill"
                    style={{
                      width: `${Math.round(snapshot.telemetry.rackFixationProgress * 100)}%`,
                      background:
                        snapshot.telemetry.rackFixationProgress >= 1
                          ? 'var(--signal-valid)'
                          : 'var(--signal-warning)',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="fixation-meter">
              <div className="fixation-row">
                <span style={{ color: 'var(--text-secondary)' }}>상단 Overhead 정지(Fixation)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {Math.round(snapshot.telemetry.fixationHeldMs)} / {activeRule.minFixationMs} ms
                </span>
              </div>
              <div className="metric-bar-track" style={{ height: '7px' }}>
                <div
                  className="metric-bar-fill"
                  style={{
                    width: `${Math.round(snapshot.telemetry.fixationProgress * 100)}%`,
                    background:
                      snapshot.telemetry.fixationProgress >= 1
                        ? 'var(--signal-valid)'
                        : 'var(--signal-switch)',
                  }}
                />
              </div>
            </div>

            <div className="telemetry-grid">
              <div className="metric-tile">
                <div className="metric-head">
                  <span>팔꿈치 신전각</span>
                  <span>≥{activeRule.minElbowLockoutDeg}°</span>
                </div>
                <div className="metric-val">{Math.round(snapshot.telemetry.workingElbowDeg)}°</div>
              </div>

              <div className="metric-tile">
                <div className="metric-head">
                  <span>지지 무릎각</span>
                  <span>≥{activeRule.minKneeLockoutDeg}°</span>
                </div>
                <div className="metric-val">{Math.round(snapshot.telemetry.supportKneeDeg)}°</div>
              </div>

              <div className="metric-tile">
                <div className="metric-head">
                  <span>{config.bellMode === 'DOUBLE' ? '좌우 높이 편차' : '자유 손 이격'}</span>
                  <span>{config.bellMode === 'DOUBLE' ? '≤0.22' : '>0.14'}</span>
                </div>
                <div className="metric-val">
                  {config.bellMode === 'DOUBLE'
                    ? snapshot.telemetry.wristAsymmetryNorm.toFixed(2)
                    : snapshot.telemetry.freeHandDistNorm.toFixed(2)}
                </div>
              </div>

              <div className="metric-tile">
                <div className="metric-head">
                  <span>팔꿈치-몸통 거리</span>
                  <span>Rack ≤0.33</span>
                </div>
                <div className="metric-val">{snapshot.telemetry.elbowToTorsoNorm.toFixed(2)}</div>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <h2 className="panel-title">실시간 심판 판정 기록부 (Protocol)</h2>
              <span className="panel-badge tabular">{snapshot.events.length}건</span>
            </div>

            <div className="protocol-list tabular">
              {snapshot.events.length === 0 ? (
                <div className="protocol-empty">
                  출발 또는 시나리오 테스트 시 판정 근거와 오류 구간 북마크 리플레이가 생성됩니다.
                </div>
              ) : (
                snapshot.events.map((ev) => (
                  <div key={ev.id} className="protocol-item">
                    <span className={`protocol-tag ${ev.outcome}`}>
                      {ev.outcome === 'FALSE_START' ? 'FALSE START' : ev.outcome}
                    </span>
                    <div className="protocol-desc">
                      <span className="protocol-main">{ev.titleKo}</span>
                      <span className="protocol-sub">
                        {ev.ruleClause} · {ev.detailMetrics}
                      </span>
                    </div>
                    {ev.replayClip ? (
                      <button
                        className="icon-btn"
                        style={{ padding: '0.22rem 0.5rem', fontSize: '0.72rem' }}
                        onClick={() => setReplayEvent(ev)}
                      >
                        <Play size={12} />
                        복기
                      </button>
                    ) : (
                      <span className="protocol-time">{formatClock(ev.elapsedSec)}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </main>

      <PostSetReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        snapshot={snapshot}
        elapsedSec={elapsedSec}
        federation={config.federation}
        kettlebellKg={config.kettlebellKg}
        biathlon={biathlon}
        history={history}
        onClearHistory={() => setHistory([])}
        onOpenReplay={(ev) => setReplayEvent(ev)}
        manualDefaultCount={manualBenchmarkTarget}
      />

      <FoulReplayViewer
        key={replayEvent?.id ?? 'none'}
        event={replayEvent}
        kettlebellKg={config.kettlebellKg}
        onClose={() => setReplayEvent(null)}
      />

      <FieldReadinessModal
        isOpen={fieldModalOpen}
        onClose={() => setFieldModalOpen(false)}
        calibratedRightDeg={config.calibratedRightElbowDeg}
        calibratedLeftDeg={config.calibratedLeftElbowDeg}
        currentLiveElbowDeg={snapshot.telemetry.workingElbowDeg}
        onCalibrateNow={handleCalibrateElbow}
        onResetCalibration={() => {
          setConfig((prev) => ({
            ...prev,
            calibratedRightElbowDeg: null,
            calibratedLeftElbowDeg: null,
          }));
          showBanner('SWITCH', '팔꿈치 신전 기준을 국제 공인 표준(165°)으로 복원했습니다');
        }}
      />
    </div>
  );
}

export default App;
