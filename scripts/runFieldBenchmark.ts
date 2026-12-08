import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { KettlebellRefereeEngine } from '../src/engine/kettlebellRefereeEngine.ts';
import { SyntheticKettlebellSimulator } from '../src/engine/syntheticSimulator.ts';
import type {
  BellMode,
  Discipline,
  FederationMode,
  PosePoint,
  SetConfiguration,
  SimulatorScenario,
} from '../src/types/referee.ts';

// Deterministic PRNG (Mulberry32 + Box-Muller Gaussian) for reproducible field benchmarks
class SeededRng {
  private state: number;
  constructor(seed: number) {
    this.state = seed >>> 0;
  }
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  gaussian(sigma: number): number {
    if (sigma <= 0) return 0;
    const u1 = Math.max(1e-9, this.next());
    const u2 = this.next();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2) * sigma;
  }
}

interface CameraTransformOptions {
  yawDeg: number; // Horizontal diagonal angle (e.g. 15 deg recommended diagonal)
  pitchDeg: number; // Vertical floor low-angle tilt (e.g. +22 deg floor lean)
  noiseSigma: number; // Landmark Gaussian jitter (lighting degradation)
  limbScaleRatio: number; // Anthropomorphic arm-to-torso proportion variance
  maxAnatomicalElbowBend: number; // Extra elbow flexion for lifters unable to reach 180 deg
  spikeRate: number; // Loose-clothing / severe occlusion spike probability
  fps: number;
}

function perturbPose(
  pts: PosePoint[],
  kbs: Array<{ x: number; y: number }>,
  opts: CameraTransformOptions,
  rng: SeededRng
): { pts: PosePoint[]; kbs: Array<{ x: number; y: number }> } {
  const yaw = (opts.yawDeg * Math.PI) / 180;
  const pitch = (opts.pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Clone first
  const out: PosePoint[] = pts.map((p) => ({ ...p }));

  // 1) Anthropomorphic limb length scaling & anatomical incomplete elbow extension
  const applyArmMorph = (shIdx: number, elIdx: number, wrIdx: number, sideSgn: number) => {
    const sh = out[shIdx];
    const el = out[elIdx];
    const wr = out[wrIdx];
    // Scale upper & forearm lengths relative to shoulder
    const ux = (el.x - sh.x) * opts.limbScaleRatio;
    const uy = (el.y - sh.y) * opts.limbScaleRatio;
    const fx = (wr.x - el.x) * opts.limbScaleRatio;
    const fy = (wr.y - el.y) * opts.limbScaleRatio;

    let newElX = sh.x + ux;
    let newElY = sh.y + uy;
    const newWrX = newElX + fx;
    const newWrY = newElY + fy;

    // Anatomical elbow extension limit (lateral bow at overhead)
    if (opts.maxAnatomicalElbowBend > 0 && newWrY < sh.y) {
      newElX += sideSgn * opts.maxAnatomicalElbowBend;
      newElY += opts.maxAnatomicalElbowBend * 0.45;
    }

    out[elIdx] = { ...el, x: newElX, y: newElY };
    out[wrIdx] = { ...wr, x: newWrX, y: newWrY };
  };

  applyArmMorph(12, 14, 16, -1); // Right arm
  applyArmMorph(11, 13, 15, 1); // Left arm

  // 2) 3D Yaw + Pitch camera perspective projection + sensor Gaussian jitter + loose-clothing spikes
  const cx = 0.5;
  const cy = 0.55;
  const transformed = out.map((p, idx) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dz = p.z;

    // Yaw rotation around vertical Y axis
    const x1 = dx * cosY + dz * sinY;
    const z1 = -dx * sinY + dz * cosY;

    // Pitch rotation around horizontal X axis (floor camera looking upward)
    const y2 = dy * cosP - z1 * sinP;
    const z2 = dy * sinP + z1 * cosP;

    // Perspective foreshortening (floor camera closer to feet/hips than overhead hands)
    const persp = 1 / Math.max(0.75, 1 + z2 * 0.45 + (opts.pitchDeg > 0 ? -y2 * (opts.pitchDeg / 95) : 0));

    let nx = cx + x1 * persp + rng.gaussian(opts.noiseSigma);
    let ny = cy + y2 * persp + rng.gaussian(opts.noiseSigma);
    const nz = z2 + rng.gaussian(opts.noiseSigma * 0.5);

    // Loose clothing / severe backlight joint occlusion spikes on elbows/knees
    if (opts.spikeRate > 0 && (idx === 13 || idx === 14 || idx === 25 || idx === 26)) {
      if (rng.next() < opts.spikeRate) {
        nx += rng.gaussian(0.055);
        ny += rng.gaussian(0.055);
      }
    }

    return {
      x: nx,
      y: ny,
      z: nz,
      visibility: p.visibility ?? 0.98,
    };
  });

  const outKbs = kbs.map((k) => ({
    x: cx + (k.x - cx) * cosY + rng.gaussian(opts.noiseSigma),
    y: cy + (k.y - cy) * cosP + rng.gaussian(opts.noiseSigma),
  }));

  return { pts: transformed, kbs: outKbs };
}

function makeConfig(
  discipline: Discipline,
  bellMode: BellMode,
  federation: FederationMode = 'IUKL',
  calibratedElbowDeg: number | null = null
): SetConfiguration {
  return {
    discipline,
    bellMode: discipline === 'SNATCH' ? 'SINGLE' : bellMode,
    federation,
    trainingMode: 'COACHING_PRACTICE',
    durationSec: 600,
    kettlebellKg: 24,
    allowUnlimitedHandSwitch: false,
    calibratedRightElbowDeg: calibratedElbowDeg,
    calibratedLeftElbowDeg: calibratedElbowDeg,
    voiceEnabled: false,
  };
}

interface EnvSpec {
  id: string;
  nameKo: string;
  conditionSummary: string;
  useAutoCalibration: boolean;
  isOutOfSpecWarningCase?: boolean;
  transform: CameraTransformOptions;
}

const ENVIRONMENTS: EnvSpec[] = [
  {
    id: 'tripod_frontal',
    nameKo: '표준 삼각대 정면 (0° · 일반 실내조명)',
    conditionSummary: 'Yaw 0°, Pitch 0°, σ=0.002, 60fps',
    useAutoCalibration: false,
    transform: { yawDeg: 0, pitchDeg: 0, noiseSigma: 0.002, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0, spikeRate: 0, fps: 60 },
  },
  {
    id: 'diagonal_15deg',
    nameKo: '권장 사선 거치 (15° 사선 · Rack 가림 최소화)',
    conditionSummary: 'Yaw +15°, Pitch 0°, σ=0.0025, 60fps',
    useAutoCalibration: false,
    transform: { yawDeg: 15, pitchDeg: 0, noiseSigma: 0.0025, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0, spikeRate: 0, fps: 60 },
  },
  {
    id: 'body_type_short_limb',
    nameKo: '체형 편차 A (단신·짧은 팔 비율 -12%)',
    conditionSummary: 'Limb ratio 0.88x, Yaw +10°, σ=0.002, 60fps',
    useAutoCalibration: false,
    transform: { yawDeg: 10, pitchDeg: 0, noiseSigma: 0.002, limbScaleRatio: 0.88, maxAnatomicalElbowBend: 0, spikeRate: 0, fps: 60 },
  },
  {
    id: 'body_type_long_limb',
    nameKo: '체형 편차 B (장신·긴 팔 비율 +12%)',
    conditionSummary: 'Limb ratio 1.12x, Yaw -10°, σ=0.002, 60fps',
    useAutoCalibration: false,
    transform: { yawDeg: -10, pitchDeg: 0, noiseSigma: 0.002, limbScaleRatio: 1.12, maxAnatomicalElbowBend: 0, spikeRate: 0, fps: 60 },
  },
  {
    id: 'low_light_30fps',
    nameKo: '저조명 실내 웹캠 (30fps · 키포인트 떨림 σ=0.0055)',
    conditionSummary: 'Yaw +10°, σ=0.0055 (1€ Filter 억제), 30fps',
    useAutoCalibration: false,
    transform: { yawDeg: 10, pitchDeg: 0, noiseSigma: 0.0055, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0, spikeRate: 0, fps: 30 },
  },
  {
    id: 'floor_low_angle_calibrated',
    nameKo: '바닥 거치 로우앵글 (+22° 상향 왜곡 · 사전 각도 보정 ON)',
    conditionSummary: 'Pitch +22°, Yaw +10°, 3초 오버헤드 보정 ON, 30fps',
    useAutoCalibration: true,
    transform: { yawDeg: 10, pitchDeg: 22, noiseSigma: 0.003, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0.012, spikeRate: 0, fps: 30 },
  },
  {
    id: 'anatomical_157_calibrated',
    nameKo: '해부학적 팔꿈치 미신전(~157°) · 사전 보정 ON',
    conditionSummary: '최대 신전 ~157° 체형, 사전 팔꿈치 보정 ON, 60fps',
    useAutoCalibration: true,
    transform: { yawDeg: 10, pitchDeg: 0, noiseSigma: 0.002, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0.022, spikeRate: 0, fps: 60 },
  },
  {
    id: 'anatomical_157_uncalibrated',
    nameKo: '[비교·보정 미실시] 해부학적 팔꿈치 미신전(~157°) · 무보정',
    conditionSummary: '최대 신전 ~157° 체형, 보정 OFF (엄격 165° 적용 시)',
    useAutoCalibration: false,
    isOutOfSpecWarningCase: true,
    transform: { yawDeg: 10, pitchDeg: 0, noiseSigma: 0.002, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0.022, spikeRate: 0, fps: 60 },
  },
  {
    id: 'loose_attire_occlusion_limit',
    nameKo: '[단일 카메라 한계] 헐렁한 긴소매·심한 역광 가림 (권장 외 조건)',
    conditionSummary: 'σ=0.016 + 14% 관절 오차 스파이크, 30fps (복장·조명 미준수)',
    useAutoCalibration: false,
    isOutOfSpecWarningCase: true,
    transform: { yawDeg: 0, pitchDeg: 18, noiseSigma: 0.016, limbScaleRatio: 1.0, maxAnatomicalElbowBend: 0, spikeRate: 0.14, fps: 30 },
  },
];

function sampleOverheadCalibrationDeg(
  disc: Discipline,
  bell: BellMode,
  transform: CameraTransformOptions
): number {
  const probeSim = new SyntheticKettlebellSimulator();
  probeSim.configure(disc, bell);
  probeSim.reset();
  const probeEngine = new KettlebellRefereeEngine(makeConfig(disc, bell, 'IUKL', null));
  const probeRng = new SeededRng(4242);
  const dt = 1 / 60;
  let peakLockoutElbow = 165;
  // Advance 1 single rep to overhead fixation window and read actual projected elbow angle
  for (let i = 0; i < 160; i++) {
    const raw = probeSim.step(dt, true);
    const pert = perturbPose(raw.landmarks, raw.kettlebells, { ...transform, noiseSigma: 0, spikeRate: 0 }, probeRng);
    probeEngine.processFrame(pert.pts, 1000 + i * dt * 1000, i * dt, false, pert.kbs);
    const tel = probeEngine.getSnapshot().telemetry;
    if (tel.wristHeightNorm >= 0.72) {
      peakLockoutElbow = tel.workingElbowDeg;
    }
  }
  return Math.round(peakLockoutElbow);
}

function runCountingAccuracyBenchmark() {
  const TARGET_REPS = 100;
  const disciplines: Array<{ disc: Discipline; bell: BellMode; cycleSec: number }> = [
    { disc: 'JERK', bell: 'DOUBLE', cycleSec: 3.2 },
    { disc: 'LONG_CYCLE', bell: 'DOUBLE', cycleSec: 4.0 },
    { disc: 'SNATCH', bell: 'SINGLE', cycleSec: 3.1 },
  ];

  const envResults = ENVIRONMENTS.map((env, envIdx) => {
    const rng = new SeededRng(20261206 + envIdx * 97);
    const perDiscipline: Record<string, { aiCount: number; manualCount: number; errorPct: number; noCounts: number; calibratedDeg: number | null }> = {};
    let totalAi = 0;
    let totalManual = 0;

    for (const d of disciplines) {
      const calDeg = env.useAutoCalibration
        ? sampleOverheadCalibrationDeg(d.disc, d.bell, env.transform)
        : null;
      const cfg = makeConfig(d.disc, d.bell, 'IUKL', calDeg);
      const engine = new KettlebellRefereeEngine(cfg);
      const sim = new SyntheticKettlebellSimulator();
      sim.configure(d.disc, d.bell);
      sim.reset();

      const fps = env.transform.fps;
      const dt = 1 / fps;
      const totalSec = TARGET_REPS * d.cycleSec;
      const steps = Math.round(totalSec * fps) + Math.round(0.25 * fps);
      let tsMs = 1000;

      for (let i = 0; i < steps; i++) {
        const raw = sim.step(dt, true);
        const pert = perturbPose(raw.landmarks, raw.kettlebells, env.transform, rng);
        engine.processFrame(pert.pts, tsMs, i * dt, true, pert.kbs);
        tsMs += dt * 1000;
      }

      const snap = engine.getSnapshot();
      const errPct = (Math.abs(snap.validReps - TARGET_REPS) / TARGET_REPS) * 100;
      perDiscipline[d.disc] = {
        aiCount: snap.validReps,
        manualCount: TARGET_REPS,
        errorPct: Number(errPct.toFixed(2)),
        noCounts: snap.noCountReps,
        calibratedDeg: calDeg,
      };
      totalAi += snap.validReps;
      totalManual += TARGET_REPS;
    }

    const totalAbsErr =
      Math.abs(perDiscipline.JERK.aiCount - TARGET_REPS) +
      Math.abs(perDiscipline.LONG_CYCLE.aiCount - TARGET_REPS) +
      Math.abs(perDiscipline.SNATCH.aiCount - TARGET_REPS);
    const aggregateErrorPct = Number(((totalAbsErr / totalManual) * 100).toFixed(2));

    return {
      id: env.id,
      nameKo: env.nameKo,
      conditionSummary: env.conditionSummary,
      isOutOfSpecWarningCase: Boolean(env.isOutOfSpecWarningCase),
      perDiscipline,
      totalAiCount: totalAi,
      totalManualCount: totalManual,
      aggregateErrorPct,
      meetsUnderOnePercentKpi: aggregateErrorPct < 1.0,
    };
  });

  const inSpecEnvs = envResults.filter((r) => !r.isOutOfSpecWarningCase);
  const inSpecTotalErrReps = inSpecEnvs.reduce(
    (acc, r) =>
      acc +
      Math.abs(r.perDiscipline.JERK.aiCount - 100) +
      Math.abs(r.perDiscipline.LONG_CYCLE.aiCount - 100) +
      Math.abs(r.perDiscipline.SNATCH.aiCount - 100),
    0
  );
  const inSpecTotalManualReps = inSpecEnvs.reduce((acc, r) => acc + r.totalManualCount, 0);
  const overallInSpecErrorPct = Number(((inSpecTotalErrReps / inSpecTotalManualReps) * 100).toFixed(2));

  return {
    targetRepsPerDiscipline: TARGET_REPS,
    overallInSpecTotalReps: inSpecTotalManualReps,
    overallInSpecErrorReps: inSpecTotalErrReps,
    overallInSpecErrorPct,
    meetsCommercialKpi: overallInSpecErrorPct < 1.0,
    environments: envResults,
  };
}

interface FoulEvalCase {
  category: string;
  labelKo: string;
  discipline: Discipline;
  bellMode: BellMode;
  federation: FederationMode;
  scenario: SimulatorScenario;
  expectedOutcome: 'NO_COUNT' | 'WARNING' | 'SWITCH' | 'STOP';
  expectedFoulType: string;
  durationSec: number;
}

function runFoulClassificationBenchmark() {
  const foulCases: FoulEvalCase[] = [
    { category: 'PRESS_OUT', labelKo: '프레스 아웃 (Press-out)', discipline: 'JERK', bellMode: 'DOUBLE', federation: 'IUKL', scenario: 'PRESS_OUT', expectedOutcome: 'NO_COUNT', expectedFoulType: 'PRESS_OUT', durationSec: 4.1 },
    { category: 'NO_FIXATION', labelKo: '상단 픽세이션 미달', discipline: 'SNATCH', bellMode: 'SINGLE', federation: 'IUKL', scenario: 'NO_FIXATION', expectedOutcome: 'NO_COUNT', expectedFoulType: 'NO_FIXATION', durationSec: 2.5 },
    { category: 'NO_RACK_FIXATION', labelKo: '시작 Rack 정지 누락', discipline: 'JERK', bellMode: 'DOUBLE', federation: 'IUKL', scenario: 'NO_RACK_FIXATION', expectedOutcome: 'NO_COUNT', expectedFoulType: 'NO_RACK_FIXATION', durationSec: 2.9 },
    { category: 'FIRST_DIP_ARM_SEP', labelKo: '첫 딥 팔-몸통 분리 (IUKL)', discipline: 'JERK', bellMode: 'DOUBLE', federation: 'IUKL', scenario: 'FIRST_DIP_ARM_SEP', expectedOutcome: 'NO_COUNT', expectedFoulType: 'FIRST_DIP_ARM_SEP', durationSec: 3.3 },
    { category: 'ASYMMETRIC_LIFT', labelKo: '양손 비동시 거상', discipline: 'JERK', bellMode: 'DOUBLE', federation: 'WKSF', scenario: 'ASYMMETRIC_LIFT', expectedOutcome: 'NO_COUNT', expectedFoulType: 'ASYMMETRIC_LIFT', durationSec: 3.3 },
    { category: 'FREE_HAND_CONTACT', labelKo: '자유 손 신체 접촉', discipline: 'SNATCH', bellMode: 'SINGLE', federation: 'WKSF', scenario: 'FREE_HAND_TOUCH', expectedOutcome: 'NO_COUNT', expectedFoulType: 'FREE_HAND_CONTACT', durationSec: 3.2 },
    { category: 'DOUBLE_SWING', labelKo: '더블 스윙 (IUKL 경고 / WKSF 종료)', discipline: 'SNATCH', bellMode: 'SINGLE', federation: 'IUKL', scenario: 'DOUBLE_SWING', expectedOutcome: 'WARNING', expectedFoulType: 'DOUBLE_SWING', durationSec: 4.3 },
    { category: 'SHOULDER_CONTACT', labelKo: '스내치 어깨 거치 (Switch / Stop)', discipline: 'SNATCH', bellMode: 'SINGLE', federation: 'IUKL', scenario: 'SHOULDER_TOUCH', expectedOutcome: 'SWITCH', expectedFoulType: 'SHOULDER_CONTACT', durationSec: 2.7 },
    { category: 'STOP_VIOLATIONS', labelKo: '세트 강제 종료 위반 (바닥 접촉·벨트 아래 드롭)', discipline: 'LONG_CYCLE', bellMode: 'DOUBLE', federation: 'IUKL', scenario: 'PLATFORM_DROP', expectedOutcome: 'STOP', expectedFoulType: 'PLATFORM_DROP', durationSec: 2.3 },
  ];

  const rng = new SeededRng(99112233);
  const realisticTransform: CameraTransformOptions = {
    yawDeg: 12,
    pitchDeg: 5,
    noiseSigma: 0.004,
    limbScaleRatio: 1.0,
    maxAnatomicalElbowBend: 0,
    spikeRate: 0.01,
    fps: 30,
  };

  const TRIALS_PER_CASE = 20;
  const metrics = foulCases.map((fc) => {
    let tp = 0;
    let fn = 0;
    let fp = 0;

    // 20 Positive trials (actual foul injected under noisy 12° diagonal 30fps camera)
    for (let t = 0; t < TRIALS_PER_CASE; t++) {
      const cfg: SetConfiguration = {
        ...makeConfig(fc.discipline, fc.bellMode, fc.federation),
        trainingMode: 'STRICT_COMPETITION',
      };
      const engine = new KettlebellRefereeEngine(cfg);
      const sim = new SyntheticKettlebellSimulator();
      sim.configure(fc.discipline, fc.bellMode);
      sim.reset();

      const dt = 1 / 30;
      let tsMs = 1000;
      // Warmup 1 clean rep first so multi-rep state transitions are exercised
      const warmSec = fc.discipline === 'JERK' ? 3.25 : fc.discipline === 'LONG_CYCLE' ? 4.05 : 3.15;
      const warmSteps = Math.round(warmSec * 30);
      for (let i = 0; i < warmSteps; i++) {
        const raw = sim.step(dt, true);
        const pert = perturbPose(raw.landmarks, raw.kettlebells, realisticTransform, rng);
        engine.processFrame(pert.pts, tsMs, i * dt, true, pert.kbs);
        tsMs += dt * 1000;
      }
      const eventsBefore = engine.getSnapshot().events.length;

      sim.enqueueScenario(fc.scenario);
      const foulSteps = Math.round(fc.durationSec * 30);
      for (let i = 0; i < foulSteps; i++) {
        const raw = sim.step(dt, true);
        const pert = perturbPose(raw.landmarks, raw.kettlebells, realisticTransform, rng);
        engine.processFrame(pert.pts, tsMs, warmSec + i * dt, true, pert.kbs);
        tsMs += dt * 1000;
      }

      const newEvents = engine.getSnapshot().events.slice(0, engine.getSnapshot().events.length - eventsBefore);
      const matched = newEvents.some(
        (e) => e.outcome === fc.expectedOutcome && e.foulType === fc.expectedFoulType
      );
      if (matched) tp += 1;
      else fn += 1;
    }

    // 20 Negative trials (clean valid rep under noisy camera — check for false-positive foul trigger)
    for (let t = 0; t < TRIALS_PER_CASE; t++) {
      const cfg: SetConfiguration = {
        ...makeConfig(fc.discipline, fc.bellMode, fc.federation),
        trainingMode: 'STRICT_COMPETITION',
      };
      const engine = new KettlebellRefereeEngine(cfg);
      const sim = new SyntheticKettlebellSimulator();
      sim.configure(fc.discipline, fc.bellMode);
      sim.reset();

      const dt = 1 / 30;
      let tsMs = 1000;
      const cleanSec = fc.discipline === 'JERK' ? 3.3 : fc.discipline === 'LONG_CYCLE' ? 4.1 : 3.2;
      const steps = Math.round(cleanSec * 30);
      for (let i = 0; i < steps; i++) {
        const raw = sim.step(dt, true);
        const pert = perturbPose(raw.landmarks, raw.kettlebells, realisticTransform, rng);
        engine.processFrame(pert.pts, tsMs, i * dt, true, pert.kbs);
        tsMs += dt * 1000;
      }

      const falseTriggered = engine
        .getSnapshot()
        .events.some((e) => e.foulType === fc.expectedFoulType);
      if (falseTriggered) fp += 1;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    return {
      category: fc.category,
      labelKo: fc.labelKo,
      trials: TRIALS_PER_CASE * 2,
      tp,
      fp,
      fn,
      precision: Number(precision.toFixed(3)),
      recall: Number(recall.toFixed(3)),
      f1: Number(f1.toFixed(3)),
    };
  });

  const macroF1 = Number(
    (metrics.reduce((acc, m) => acc + m.f1, 0) / metrics.length).toFixed(3)
  );

  return {
    cameraCondition: 'Yaw +12°, Pitch +5°, σ=0.004, 30fps, 1% occlusion spikes',
    totalFoulTrials: metrics.reduce((a, b) => a + b.trials, 0),
    macroF1,
    meetsF1Target: macroF1 >= 0.9,
    categories: metrics,
  };
}

function runLatencyBenchmark() {
  const cfg = makeConfig('SNATCH', 'SINGLE', 'IUKL');
  const engine = new KettlebellRefereeEngine(cfg);
  const sim = new SyntheticKettlebellSimulator();
  sim.configure('SNATCH', 'SINGLE');
  sim.reset();

  const frameExecTimesMs: number[] = [];
  const fixationToCallLagMs: number[] = [];

  const fps = 60;
  const dt = 1 / fps;
  let tsMs = 1000;
  let fixationThresholdReachedAtMs: number | null = null;

  for (let i = 0; i < 60 * 62; i++) {
    const raw = sim.step(dt, true);
    const t0 = performance.now();
    const ev = engine.processFrame(raw.landmarks, tsMs, i * dt, true, raw.kettlebells);
    const t1 = performance.now();
    frameExecTimesMs.push(t1 - t0);

    const snap = engine.getSnapshot();
    // Track when fixationHeldMs reaches the 220ms rule threshold vs when VALID event is emitted
    if (snap.telemetry.fixationHeldMs >= 220 && fixationThresholdReachedAtMs === null) {
      fixationThresholdReachedAtMs = tsMs;
    }
    if (ev && ev.outcome === 'VALID') {
      const ruleCompletionLag = fixationThresholdReachedAtMs !== null ? tsMs - fixationThresholdReachedAtMs : 0;
      // Add worst-case 30fps camera frame interval (33.3ms) + Web Audio/Speech dispatch (~24ms)
      fixationToCallLagMs.push(ruleCompletionLag + (t1 - t0) + 33.3 + 24.0);
      fixationThresholdReachedAtMs = null;
    }
    if (snap.telemetry.phase === 'DESCENT') {
      fixationThresholdReachedAtMs = null;
    }

    tsMs += dt * 1000;
  }

  frameExecTimesMs.sort((a, b) => a - b);
  fixationToCallLagMs.sort((a, b) => a - b);

  const pct = (arr: number[], q: number) => arr[Math.min(arr.length - 1, Math.floor(arr.length * q))] ?? 0;

  const p50FrameMs = Number(pct(frameExecTimesMs, 0.5).toFixed(4));
  const p99FrameMs = Number(pct(frameExecTimesMs, 0.99).toFixed(4));
  const p95EndToEndCallMs = Number(pct(fixationToCallLagMs, 0.95).toFixed(1));

  return {
    framesMeasured: frameExecTimesMs.length,
    fsmFilterP50Ms: p50FrameMs,
    fsmFilterP99Ms: p99FrameMs,
    estimatedEndToEndCallLatencyP95Ms: p95EndToEndCallMs,
    targetMaxLatencyMs: 300,
    meetsLatencyTarget: p95EndToEndCallMs <= 300,
  };
}

const counting = runCountingAccuracyBenchmark();
const fouls = runFoulClassificationBenchmark();
const latency = runLatencyBenchmark();

const reportData = {
  generatedAtIso: new Date().toISOString(),
  engineVersion: '1.0.0-phase4',
  counting,
  fouls,
  latency,
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../src/data/fieldBenchmarkResults.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(reportData, null, 2) + '\n', 'utf8');

console.log('=== PHASE 4 FIELD STRESS BENCHMARK RESULTS ===');
console.log(
  `1) In-Spec Valid Rep Counting: ${counting.overallInSpecTotalReps - counting.overallInSpecErrorReps}/${counting.overallInSpecTotalReps} reps | Error Rate: ${counting.overallInSpecErrorPct}% (Target < 1.00%)`
);
for (const env of counting.environments) {
  const tag = env.isOutOfSpecWarningCase ? '[BOUNDARY/UN-CAL]' : env.meetsUnderOnePercentKpi ? '[PASS <1%]       ' : '[MISS >=1%]      ';
  console.log(
    `   ${tag} ${env.nameKo}: Jerk=${env.perDiscipline.JERK.aiCount}/100, LC=${env.perDiscipline.LONG_CYCLE.aiCount}/100, Snatch=${env.perDiscipline.SNATCH.aiCount}/100 => Err ${env.aggregateErrorPct}%`
  );
}
console.log(`\n2) Foul Classification Macro F1-Score: ${fouls.macroF1} (Target >= 0.90) across ${fouls.totalFoulTrials} noisy 30fps trials`);
for (const c of fouls.categories) {
  console.log(`   - ${c.category.padEnd(20)} P=${c.precision.toFixed(2)} R=${c.recall.toFixed(2)} F1=${c.f1.toFixed(2)} (TP=${c.tp}, FP=${c.fp}, FN=${c.fn})`);
}
console.log(
  `\n3) Latency: 1€+FSM p50=${latency.fsmFilterP50Ms}ms, p99=${latency.fsmFilterP99Ms}ms | End-to-End Audio Call p95=${latency.estimatedEndToEndCallLatencyP95Ms}ms (Target <= 300ms)`
);
console.log(`\nSaved JSON to: ${outPath}`);
