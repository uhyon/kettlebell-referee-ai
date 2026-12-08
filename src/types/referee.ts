export type FederationMode = 'IUKL' | 'WKSF';

export type Discipline = 'JERK' | 'LONG_CYCLE' | 'SNATCH';

export type BellMode = 'DOUBLE' | 'SINGLE';

export type TrainingMode = 'STRICT_COMPETITION' | 'COACHING_PRACTICE';

export type InputSourceMode = 'SIMULATOR' | 'CAMERA' | 'VIDEO_FILE';

export type ActiveHand = 'BOTH' | 'RIGHT' | 'LEFT';

export type LiftPhase =
  | 'IDLE'
  | 'BACKSWING'
  | 'CLEAN_ASCENT'
  | 'RACK_EVAL'
  | 'RACK_FIXATED'
  | 'FIRST_DIP'
  | 'ASCENT_DRIVE'
  | 'OVERHEAD_EVAL'
  | 'FIXATED'
  | 'DESCENT_TO_RACK'
  | 'DESCENT';

export type JudgeOutcome = 'VALID' | 'NO_COUNT' | 'WARNING' | 'SWITCH' | 'STOP' | 'FALSE_START';

export type FoulType =
  | 'PRESS_OUT'
  | 'NO_FIXATION'
  | 'NO_RACK_FIXATION'
  | 'SKIPPED_RACK_DESCENT'
  | 'FIRST_DIP_ARM_SEP'
  | 'ASYMMETRIC_LIFT'
  | 'FREE_HAND_CONTACT'
  | 'DOUBLE_SWING'
  | 'SHOULDER_LINGER'
  | 'SHOULDER_CONTACT'
  | 'BELOW_BELT_DROP'
  | 'THIGH_REST_SUPPORT'
  | 'PLATFORM_DROP'
  | 'DANGLING_REST'
  | 'MULTIPLE_HAND_SWITCH'
  | 'WARNING_LIMIT_EXCEEDED'
  | 'FALSE_START';

export interface PosePoint {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface ReplayFrame {
  offsetMs: number;
  landmarks: PosePoint[];
  kettlebells?: Array<{ x: number; y: number }>;
  phase: LiftPhase;
  activeHand: ActiveHand;
  elbowDeg: number;
  kneeDeg: number;
}

export interface RepMetricSample {
  repNumber: number;
  elapsedSec: number;
  hand: ActiveHand;
  elbowDeg: number;
  kneeDeg: number;
  fixationMs: number;
}

export interface RuleProfile {
  id: FederationMode;
  name: string;
  badgeText: string;
  minFixationMs: number;
  minRackFixationMs: number;
  minElbowLockoutDeg: number;
  minKneeLockoutDeg: number;
  maxTorsoLeanDeg: number;
  maxFixationWristSpeed: number;
  maxFreeHandFixationSpeed: number;
  warningLimitForStop: number;
  snatchFirstHandShoulderAction: 'SWITCH_COMMAND' | 'STOP_SET';
  doubleSwingPolicy: 'WARN_THEN_STOP' | 'ALLOW_AFTER_SWITCH_ONLY';
  allowPlatformGrazeDuringSwing: boolean;
}

export interface SetConfiguration {
  discipline: Discipline;
  bellMode: BellMode;
  federation: FederationMode;
  trainingMode: TrainingMode;
  durationSec: number;
  kettlebellKg: number;
  allowUnlimitedHandSwitch: boolean;
  calibratedRightElbowDeg: number | null;
  calibratedLeftElbowDeg: number | null;
  voiceEnabled: boolean;
}

export interface FrameTelemetry {
  phase: LiftPhase;
  activeHand: ActiveHand;
  handSwitchesUsed: number;
  workingElbowDeg: number;
  secondaryElbowDeg: number;
  supportKneeDeg: number;
  torsoLeanDeg: number;
  wristHeightNorm: number;
  wristAsymmetryNorm: number;
  wristSpeedNorm: number;
  elbowToTorsoNorm: number;
  freeHandDistNorm: number;
  rackFixationProgress: number;
  fixationProgress: number;
  fixationHeldMs: number;
  consecutiveSwings: number;
}

export interface JudgeProtocolEvent {
  id: string;
  discipline: Discipline;
  elapsedSec: number;
  outcome: JudgeOutcome;
  repCountAfter: number;
  hand: ActiveHand;
  foulType?: FoulType;
  titleKo: string;
  voiceCall: string;
  detailMetrics: string;
  ruleClause: string;
  replayClip?: ReplayFrame[];
}

export interface BiathlonRecord {
  jerkReps: number | null;
  snatchReps: number | null;
}

export interface WorkoutHistoryEntry {
  id: string;
  dateIso: string;
  discipline: Discipline;
  bellMode: BellMode;
  federation: FederationMode;
  kettlebellKg: number;
  elapsedSec: number;
  validReps: number;
  noCountReps: number;
  yellowCards: number;
  redCardStopped: boolean;
  stopReasonKo: string | null;
  avgRpm: number;
  avgElbowDeg: number;
  avgFixationMs: number;
}

export interface RefereeSnapshot {
  discipline: Discipline;
  bellMode: BellMode;
  validReps: number;
  rightHandReps: number;
  leftHandReps: number;
  noCountReps: number;
  yellowCards: number;
  redCardStopped: boolean;
  stopReasonKo: string | null;
  telemetry: FrameTelemetry;
  repMetrics: RepMetricSample[];
  latestEvent: JudgeProtocolEvent | null;
  events: JudgeProtocolEvent[];
}

export type SimulatorScenario =
  | 'AUTO_VALID'
  | 'PRESS_OUT'
  | 'NO_FIXATION'
  | 'NO_RACK_FIXATION'
  | 'SKIPPED_RACK_DESCENT'
  | 'FIRST_DIP_ARM_SEP'
  | 'ASYMMETRIC_LIFT'
  | 'SHOULDER_LINGER'
  | 'SHOULDER_REST_STOP'
  | 'BELOW_BELT_DROP'
  | 'THIGH_SUPPORT_STOP'
  | 'FREE_HAND_TOUCH'
  | 'DOUBLE_SWING'
  | 'SHOULDER_TOUCH'
  | 'HAND_SWITCH'
  | 'PLATFORM_DROP';
