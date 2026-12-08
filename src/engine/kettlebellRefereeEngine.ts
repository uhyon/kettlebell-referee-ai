import { PoseOneEuroFilterBank } from './oneEuroFilter.ts';
import { RULE_PROFILES } from './ruleProfiles.ts';
import type {
  ActiveHand,
  FoulType,
  FrameTelemetry,
  JudgeOutcome,
  JudgeProtocolEvent,
  LiftPhase,
  PosePoint,
  RefereeSnapshot,
  RuleProfile,
  SetConfiguration,
} from '../types/referee.ts';

function angleBetween3D(a: PosePoint, b: PosePoint, c: PosePoint): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const abz = (a.z - b.z) * 0.35;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const cbz = (c.z - b.z) * 0.35;

  const dot = abx * cbx + aby * cby + abz * cbz;
  const magA = Math.hypot(abx, aby, abz);
  const magC = Math.hypot(cbx, cby, cbz);
  if (magA < 1e-5 || magC < 1e-5) return 180;
  const cos = Math.max(-1, Math.min(1, dot / (magA * magC)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function dist2D(a: PosePoint, b: PosePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegmentDist2D(p: PosePoint, v: PosePoint, w: PosePoint): number {
  const l2 = (w.x - v.x) ** 2 + (w.y - v.y) ** 2;
  if (l2 < 1e-6) return dist2D(p, v);
  const t = Math.max(0, Math.min(1, ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

export class KettlebellRefereeEngine {
  private filterBank = new PoseOneEuroFilterBank(33, 1.45, 0.055);
  private config: SetConfiguration;

  // Counters & Cards
  private validReps = 0;
  private rightHandReps = 0;
  private leftHandReps = 0;
  private noCountReps = 0;
  private yellowCards = 0;
  private redCardStopped = false;
  private stopReasonKo: string | null = null;

  // Hand & Cycle State
  private activeHand: ActiveHand = 'BOTH';
  private handSwitchesUsed = 0;
  private justSwitchedHands = false;
  private forcedSwitchPending = false;
  private setStartedLift = false;
  private hasEnteredInitialRack = false;

  // FSM State
  private phase: LiftPhase = 'IDLE';
  private rackAccumMs = 0;
  private rackFixatedForRep = false;
  private descentRackAccumMs = 0;
  private checkedRackOnDescent = true;
  private hadOverheadInCycle = false;

  private currentRepCounted = false;
  private currentRepFoul: FoulType | null = null;
  private peakOverheadHeight = 0;
  private peakOverheadElbow = 0;
  private fixationAccumMs = 0;

  // Foul Timers
  private pressStallMs = 0;
  private firstDipArmSepMs = 0;
  private asymmetryMs = 0;
  private freeHandTouchMs = 0;
  private shoulderRestMs = 0;
  private shoulderLingerWarnedInCycle = false;
  private thighRestMs = 0;
  private platformTouchMs = 0;
  private danglingRestMs = 0;
  private consecutiveSwings = 0;
  private inBackswingTrough = false;
  private doubleSwingWarnings = 0;
  private foulCooldownUntilMs = 0;

  // Kinematic History
  private lastTimestampMs: number | null = null;
  private prevRightWrist: PosePoint | null = null;
  private prevLeftWrist: PosePoint | null = null;
  private baselineAnkleY: number | null = null;

  // Protocol Log, Replay Ring Buffer & Fatigue Metrics
  private events: JudgeProtocolEvent[] = [];
  private latestEvent: JudgeProtocolEvent | null = null;
  private repMetrics: import('../types/referee.ts').RepMetricSample[] = [];
  private replayRing: Array<{ tsMs: number; frame: import('../types/referee.ts').ReplayFrame }> = [];
  private lastRingSampleMs = -1000;

  private telemetry: FrameTelemetry = {
    phase: 'IDLE',
    activeHand: 'BOTH',
    handSwitchesUsed: 0,
    workingElbowDeg: 180,
    secondaryElbowDeg: 180,
    supportKneeDeg: 180,
    torsoLeanDeg: 0,
    wristHeightNorm: -1.0,
    wristAsymmetryNorm: 0,
    wristSpeedNorm: 0,
    elbowToTorsoNorm: 0.12,
    freeHandDistNorm: 0.5,
    rackFixationProgress: 0,
    fixationProgress: 0,
    fixationHeldMs: 0,
    consecutiveSwings: 0,
  };

  constructor(config: SetConfiguration) {
    this.config = this.normalizeConfig(config);
    this.activeHand = this.config.bellMode === 'DOUBLE' ? 'BOTH' : 'RIGHT';
    this.telemetry.activeHand = this.activeHand;
  }

  private normalizeConfig(cfg: SetConfiguration): SetConfiguration {
    const bellMode = cfg.discipline === 'SNATCH' ? 'SINGLE' : cfg.bellMode;
    return { ...cfg, bellMode };
  }

  updateConfig(config: SetConfiguration): void {
    const prevDisc = this.config.discipline;
    const prevBell = this.config.bellMode;
    this.config = this.normalizeConfig(config);
    if (prevDisc !== this.config.discipline || prevBell !== this.config.bellMode) {
      this.reset();
    }
  }

  reset(): void {
    this.filterBank.reset();
    this.validReps = 0;
    this.rightHandReps = 0;
    this.leftHandReps = 0;
    this.noCountReps = 0;
    this.yellowCards = 0;
    this.redCardStopped = false;
    this.stopReasonKo = null;

    this.activeHand = this.config.bellMode === 'DOUBLE' ? 'BOTH' : 'RIGHT';
    this.handSwitchesUsed = 0;
    this.justSwitchedHands = false;
    this.forcedSwitchPending = false;
    this.setStartedLift = false;
    this.hasEnteredInitialRack = false;

    this.phase = 'IDLE';
    this.rackAccumMs = 0;
    this.rackFixatedForRep = false;
    this.descentRackAccumMs = 0;
    this.checkedRackOnDescent = true;
    this.hadOverheadInCycle = false;

    this.currentRepCounted = false;
    this.currentRepFoul = null;
    this.peakOverheadHeight = 0;
    this.peakOverheadElbow = 0;
    this.fixationAccumMs = 0;

    this.pressStallMs = 0;
    this.firstDipArmSepMs = 0;
    this.asymmetryMs = 0;
    this.freeHandTouchMs = 0;
    this.shoulderRestMs = 0;
    this.shoulderLingerWarnedInCycle = false;
    this.thighRestMs = 0;
    this.platformTouchMs = 0;
    this.danglingRestMs = 0;
    this.consecutiveSwings = 0;
    this.inBackswingTrough = false;
    this.doubleSwingWarnings = 0;
    this.foulCooldownUntilMs = 0;

    this.lastTimestampMs = null;
    this.prevRightWrist = null;
    this.prevLeftWrist = null;
    this.baselineAnkleY = null;
    this.events = [];
    this.latestEvent = null;
    this.repMetrics = [];
    this.replayRing = [];
    this.lastRingSampleMs = -1000;
    this.telemetry.activeHand = this.activeHand;
    this.telemetry.phase = 'IDLE';
    this.telemetry.rackFixationProgress = 0;
    this.telemetry.fixationProgress = 0;
    this.telemetry.fixationHeldMs = 0;
  }

  getRuleProfile(): RuleProfile {
    return RULE_PROFILES[this.config.federation];
  }

  getSnapshot(): RefereeSnapshot {
    return {
      discipline: this.config.discipline,
      bellMode: this.config.bellMode,
      validReps: this.validReps,
      rightHandReps: this.rightHandReps,
      leftHandReps: this.leftHandReps,
      noCountReps: this.noCountReps,
      yellowCards: this.yellowCards,
      redCardStopped: this.redCardStopped,
      stopReasonKo: this.stopReasonKo,
      telemetry: { ...this.telemetry },
      repMetrics: [...this.repMetrics],
      latestEvent: this.latestEvent,
      events: [...this.events],
    };
  }

  /**
   * IUKL §6.3 False-Start detector during 5-4-3-2-1 countdown.
   */
  detectCountdownFalseStart(rawLandmarks: PosePoint[]): boolean {
    if (rawLandmarks.length < 29) return false;
    const midShoulderY = (rawLandmarks[11].y + rawLandmarks[12].y) / 2;
    const midHipY = (rawLandmarks[23].y + rawLandmarks[24].y) / 2;
    const torso = Math.max(0.11, Math.hypot(rawLandmarks[11].x - rawLandmarks[23].x, midHipY - midShoulderY));
    const rH = (midShoulderY - rawLandmarks[16].y) / torso;
    const lH = (midShoulderY - rawLandmarks[15].y) / torso;
    // Lifting hands/kettlebells above hip level before "Start!"
    return Math.max(rH, lH) > -0.45;
  }

  recordFalseStart(countdownRemainingSec: number): JudgeProtocolEvent {
    return this.recordEvent({
      elapsedSec: 0,
      outcome: 'FALSE_START',
      foulType: 'FALSE_START',
      titleKo: '부정 출발 감지 (플랫폼 착지 후 5초 재카운트)',
      voiceCall: 'Stop! Put kettlebell on platform and restart',
      detailMetrics: `출발 ${countdownRemainingSec}초 전 조기 거상 · 경고/노카운트 미부과`,
      ruleClause: this.config.federation === 'IUKL' ? 'IUKL §6.3' : 'WKSF §11.5',
    });
  }

  processFrame(
    rawLandmarks: PosePoint[],
    timestampMs: number,
    elapsedSetSec: number,
    isRunningSet: boolean,
    simKettlebells?: Array<{ x: number; y: number }>
  ): JudgeProtocolEvent | null {
    if (rawLandmarks.length < 29) return null;

    const pts = this.filterBank.filterLandmarks(rawLandmarks, timestampMs);
    const dtMs =
      this.lastTimestampMs !== null ? Math.min(100, Math.max(8, timestampMs - this.lastTimestampMs)) : 16.67;
    const dtSec = dtMs / 1000;
    this.lastTimestampMs = timestampMs;

    const lShoulder = pts[11];
    const rShoulder = pts[12];
    const lElbow = pts[13];
    const rElbow = pts[14];
    const lWrist = pts[15];
    const rWrist = pts[16];
    const lHip = pts[23];
    const rHip = pts[24];
    const lKnee = pts[25];
    const rKnee = pts[26];
    const lAnkle = pts[27];
    const rAnkle = pts[28];

    const midShoulder: PosePoint = {
      x: (lShoulder.x + rShoulder.x) / 2,
      y: (lShoulder.y + rShoulder.y) / 2,
      z: (lShoulder.z + rShoulder.z) / 2,
    };
    const midHip: PosePoint = {
      x: (lHip.x + rHip.x) / 2,
      y: (lHip.y + rHip.y) / 2,
      z: (lHip.z + rHip.z) / 2,
    };

    const torsoLen = Math.max(0.11, dist2D(midShoulder, midHip));
    const ankleY = Math.max(lAnkle.y, rAnkle.y);
    this.baselineAnkleY =
      this.baselineAnkleY === null ? ankleY : 0.985 * this.baselineAnkleY + 0.015 * ankleY;

    const rSpeed = this.prevRightWrist ? dist2D(rWrist, this.prevRightWrist) / (dtSec * torsoLen) : 0;
    const lSpeed = this.prevLeftWrist ? dist2D(lWrist, this.prevLeftWrist) / (dtSec * torsoLen) : 0;
    const rVyUp = this.prevRightWrist ? -(rWrist.y - this.prevRightWrist.y) / (dtSec * torsoLen) : 0;
    const lVyUp = this.prevLeftWrist ? -(lWrist.y - this.prevLeftWrist.y) / (dtSec * torsoLen) : 0;

    this.prevRightWrist = { ...rWrist };
    this.prevLeftWrist = { ...lWrist };

    const rHeight = (midShoulder.y - rWrist.y) / torsoLen;
    const lHeight = (midShoulder.y - lWrist.y) / torsoLen;

    const rElbowDeg = angleBetween3D(rShoulder, rElbow, rWrist);
    const lElbowDeg = angleBetween3D(lShoulder, lElbow, lWrist);
    const leftKneeDeg = angleBetween3D(lHip, lKnee, lAnkle);
    const rightKneeDeg = angleBetween3D(rHip, rKnee, rAnkle);
    const supportKneeDeg = Math.min(leftKneeDeg, rightKneeDeg);

    const dxTorso = midShoulder.x - midHip.x;
    const dyTorso = midHip.y - midShoulder.y;
    const torsoLeanDeg = (Math.atan2(Math.abs(dxTorso), Math.max(0.01, dyTorso)) * 180) / Math.PI;

    const rElbowToTorso = pointToSegmentDist2D(rElbow, rShoulder, rHip) / torsoLen;
    const lElbowToTorso = pointToSegmentDist2D(lElbow, lShoulder, lHip) / torsoLen;

    const rule = this.getRuleProfile();
    let emittedEvent: JudgeProtocolEvent | null = null;

    // Active Hand Management (SINGLE vs DOUBLE)
    if (this.config.bellMode === 'DOUBLE') {
      this.activeHand = 'BOTH';
      if (isRunningSet && !this.setStartedLift) {
        this.setStartedLift = true;
      }
    } else {
      if (!this.setStartedLift) {
        if (isRunningSet) {
          this.activeHand = lHeight > rHeight + 0.25 || lSpeed > rSpeed * 1.4 + 0.3 ? 'LEFT' : 'RIGHT';
          this.setStartedLift = true;
        }
      } else if (isRunningSet && !this.redCardStopped) {
        const inactiveHeight = this.activeHand === 'RIGHT' ? lHeight : rHeight;
        const activeHeight = this.activeHand === 'RIGHT' ? rHeight : lHeight;
        if (inactiveHeight > -0.25 && activeHeight < -0.42) {
          this.activeHand = this.activeHand === 'RIGHT' ? 'LEFT' : 'RIGHT';
          if (!this.forcedSwitchPending) {
            this.handSwitchesUsed += 1;
          }
          this.forcedSwitchPending = false;
          this.justSwitchedHands = true;
          this.consecutiveSwings = 0;
          this.shoulderRestMs = 0;

          if (!this.config.allowUnlimitedHandSwitch && this.handSwitchesUsed > 1) {
            emittedEvent = this.triggerStop(
              elapsedSetSec,
              'MULTIPLE_HAND_SWITCH',
              '손 바꿈 횟수 초과 (1회 제한 위반)',
              'Stop! Multiple hand changes',
              `전환 횟수: ${this.handSwitchesUsed}`,
              this.config.federation === 'IUKL' ? 'IUKL §6.18' : 'WKSF §11.14'
            );
          }
        }
      }
    }

    // Aggregate kinematic metrics based on activeHand ('BOTH' | 'RIGHT' | 'LEFT')
    const workingElbowDeg =
      this.activeHand === 'BOTH'
        ? Math.min(rElbowDeg, lElbowDeg)
        : this.activeHand === 'RIGHT'
          ? rElbowDeg
          : lElbowDeg;
    const secondaryElbowDeg =
      this.activeHand === 'BOTH'
        ? Math.max(rElbowDeg, lElbowDeg)
        : this.activeHand === 'RIGHT'
          ? lElbowDeg
          : rElbowDeg;

    const wristHeightNorm =
      this.activeHand === 'BOTH'
        ? (rHeight + lHeight) / 2
        : this.activeHand === 'RIGHT'
          ? rHeight
          : lHeight;
    const minBellHeightNorm =
      this.activeHand === 'BOTH' ? Math.min(rHeight, lHeight) : wristHeightNorm;
    const maxBellHeightNorm =
      this.activeHand === 'BOTH' ? Math.max(rHeight, lHeight) : wristHeightNorm;
    const wristAsymmetryNorm = this.activeHand === 'BOTH' ? Math.abs(rHeight - lHeight) : 0;

    const wristSpeedNorm =
      this.activeHand === 'BOTH'
        ? Math.max(rSpeed, lSpeed)
        : this.activeHand === 'RIGHT'
          ? rSpeed
          : lSpeed;
    const wristVyUp =
      this.activeHand === 'BOTH'
        ? (rVyUp + lVyUp) / 2
        : this.activeHand === 'RIGHT'
          ? rVyUp
          : lVyUp;

    const elbowToTorsoNorm =
      this.activeHand === 'BOTH'
        ? Math.max(rElbowToTorso, lElbowToTorso)
        : this.activeHand === 'RIGHT'
          ? rElbowToTorso
          : lElbowToTorso;

    // Free hand metrics (for SINGLE bell mode)
    const freeWrist = this.activeHand === 'LEFT' ? rWrist : lWrist;
    const freeHip = this.activeHand === 'LEFT' ? rHip : lHip;
    const freeKnee = this.activeHand === 'LEFT' ? rKnee : lKnee;
    const workingWristSingle = this.activeHand === 'LEFT' ? lWrist : rWrist;
    const freeHandSpeedNorm =
      this.activeHand === 'BOTH' ? 0 : this.activeHand === 'RIGHT' ? lSpeed : rSpeed;
    const freeHandDistNorm =
      this.activeHand === 'BOTH'
        ? 0.5
        : Math.min(
            pointToSegmentDist2D(freeWrist, freeHip, freeKnee),
            pointToSegmentDist2D(freeWrist, midShoulder, midHip)
          ) / torsoLen;
    const distFreeToWorking =
      this.activeHand === 'BOTH' ? 1.0 : dist2D(freeWrist, workingWristSingle) / torsoLen;

    const calibratedTarget =
      this.activeHand === 'LEFT'
        ? this.config.calibratedLeftElbowDeg
        : this.config.calibratedRightElbowDeg;
    const requiredElbowDeg = calibratedTarget
      ? Math.max(145, calibratedTarget - 6)
      : rule.minElbowLockoutDeg;

    // Sample into ~3.4s Pose Ring Buffer (15fps) for Phase 3 Foul & False-Start Bookmark Replay
    if (!this.redCardStopped && timestampMs - this.lastRingSampleMs >= 65) {
      this.lastRingSampleMs = timestampMs;
      this.replayRing.push({
        tsMs: timestampMs,
        frame: {
          offsetMs: timestampMs,
          landmarks: pts.map((lm) => ({ x: lm.x, y: lm.y, z: lm.z, visibility: lm.visibility })),
          kettlebells: simKettlebells ? simKettlebells.map((k) => ({ ...k })) : undefined,
          phase: this.phase,
          activeHand: this.activeHand,
          elbowDeg: workingElbowDeg,
          kneeDeg: supportKneeDeg,
        },
      });
      if (this.replayRing.length > 52) {
        this.replayRing.shift();
      }
    }

    if (!isRunningSet || this.redCardStopped) {
      this.syncTelemetry({
        workingElbowDeg,
        secondaryElbowDeg,
        supportKneeDeg,
        torsoLeanDeg,
        wristHeightNorm,
        wristAsymmetryNorm,
        wristSpeedNorm,
        elbowToTorsoNorm,
        freeHandDistNorm,
        rule,
      });
      return emittedEvent;
    }

    // Common Check: Platform Floor Contact
    if (!emittedEvent && this.setStartedLift && this.baselineAnkleY !== null) {
      const lowestWristY =
        this.activeHand === 'BOTH'
          ? Math.max(rWrist.y, lWrist.y)
          : workingWristSingle.y;
      const bellBottomY = lowestWristY + 0.19 * torsoLen;
      if (bellBottomY >= this.baselineAnkleY) {
        this.platformTouchMs += dtMs;
        const allowGraze =
          this.config.discipline === 'SNATCH' && rule.allowPlatformGrazeDuringSwing;
        const stopImmediate = !allowGraze && this.platformTouchMs >= 90;
        const stopResting = this.platformTouchMs >= 260 && wristSpeedNorm < 0.7;

        if ((stopImmediate || stopResting) && timestampMs > this.foulCooldownUntilMs) {
          emittedEvent = this.triggerStop(
            elapsedSetSec,
            'PLATFORM_DROP',
            '케틀벨 플랫폼(바닥) 접촉',
            'Stop! Kettlebell touched platform',
            `바닥 접촉 ${Math.round(this.platformTouchMs)}ms`,
            this.config.federation === 'IUKL' ? 'IUKL §6.10/6.20' : 'WKSF §11.10/11.15'
          );
        }
      } else {
        this.platformTouchMs = 0;
      }
    }

    // Dispatch discipline-specific FSM
    if (!emittedEvent && !this.redCardStopped) {
      if (this.config.discipline === 'SNATCH') {
        emittedEvent = this.evaluateSnatch({
          dtMs,
          timestampMs,
          elapsedSetSec,
          workingWrist: workingWristSingle,
          workingShoulder: this.activeHand === 'LEFT' ? lShoulder : rShoulder,
          torsoLen,
          workingElbowDeg,
          supportKneeDeg,
          torsoLeanDeg,
          wristHeightNorm,
          wristSpeedNorm,
          wristVyUp,
          freeHandSpeedNorm,
          freeHandDistNorm,
          distFreeToWorking,
          requiredElbowDeg,
          rule,
        });
      } else {
        emittedEvent = this.evaluateJerkOrLongCycle({
          dtMs,
          timestampMs,
          elapsedSetSec,
          workingElbowDeg,
          supportKneeDeg,
          torsoLeanDeg,
          wristHeightNorm,
          minBellHeightNorm,
          maxBellHeightNorm,
          wristAsymmetryNorm,
          wristSpeedNorm,
          wristVyUp,
          elbowToTorsoNorm,
          freeHandDistNorm,
          requiredElbowDeg,
          rule,
        });
      }
    }

    this.syncTelemetry({
      workingElbowDeg,
      secondaryElbowDeg,
      supportKneeDeg,
      torsoLeanDeg,
      wristHeightNorm,
      wristAsymmetryNorm,
      wristSpeedNorm,
      elbowToTorsoNorm,
      freeHandDistNorm,
      rule,
    });

    return emittedEvent;
  }

  private evaluateJerkOrLongCycle(p: {
    dtMs: number;
    timestampMs: number;
    elapsedSetSec: number;
    workingElbowDeg: number;
    supportKneeDeg: number;
    torsoLeanDeg: number;
    wristHeightNorm: number;
    minBellHeightNorm: number;
    maxBellHeightNorm: number;
    wristAsymmetryNorm: number;
    wristSpeedNorm: number;
    wristVyUp: number;
    elbowToTorsoNorm: number;
    freeHandDistNorm: number;
    requiredElbowDeg: number;
    rule: RuleProfile;
  }): JudgeProtocolEvent | null {
    const isLongCycle = this.config.discipline === 'LONG_CYCLE';

    // 1. JERK Specific: Dropping Kettlebell Below Belt Line -> STOP! (IUKL §6.10 / WKSF §11.10)
    if (!isLongCycle && this.hasEnteredInitialRack && p.minBellHeightNorm < -0.92) {
      const canSwitchSwing =
        this.config.bellMode === 'SINGLE' &&
        (this.handSwitchesUsed === 0 || this.config.allowUnlimitedHandSwitch);
      if (!canSwitchSwing && p.timestampMs > this.foulCooldownUntilMs) {
        return this.triggerStop(
          p.elapsedSetSec,
          'BELOW_BELT_DROP',
          '저크 중 케틀벨 벨트(허리)선 아래 하강 위반',
          'Stop! Kettlebells below belt line',
          `높이 ${p.minBellHeightNorm.toFixed(2)} torso`,
          this.config.federation === 'IUKL' ? 'IUKL §6.10' : 'WKSF §11.10'
        );
      }
    }

    // 2. LONG CYCLE Specific: Resting Kettlebells on Thighs/Legs -> STOP! (IUKL §6.16)
    if (
      isLongCycle &&
      this.hasEnteredInitialRack &&
      p.wristHeightNorm > -0.96 &&
      p.wristHeightNorm < -0.62 &&
      p.wristSpeedNorm < 0.36
    ) {
      this.thighRestMs += p.dtMs;
      if (this.thighRestMs >= 320 && p.timestampMs > this.foulCooldownUntilMs) {
        this.thighRestMs = 0;
        return this.triggerStop(
          p.elapsedSetSec,
          'THIGH_REST_SUPPORT',
          '롱사이클 하강 중 다리(허벅지) 위 케틀벨 지지 위반',
          'Stop! Resting kettlebells on legs',
          `허벅지 구간 정지 ≥320ms`,
          this.config.federation === 'IUKL' ? 'IUKL §6.16' : 'WKSF §11.12'
        );
      }
    } else {
      this.thighRestMs = 0;
    }

    // 3. LONG CYCLE Specific: Backswing Trough & Double Swing / Skipped Rack Descent
    if (isLongCycle) {
      if (p.wristHeightNorm < -0.98) {
        if (!this.inBackswingTrough) {
          this.inBackswingTrough = true;

          // Did athlete drop from Overhead straight to Backswing without checking Rack?
          if (this.hadOverheadInCycle && !this.checkedRackOnDescent) {
            this.hadOverheadInCycle = false;
            this.yellowCards += 1;
            const warnEv = this.recordEvent({
              elapsedSec: p.elapsedSetSec,
              outcome: 'WARNING',
              foulType: 'SKIPPED_RACK_DESCENT',
              titleKo: '경고(옐로카드): 상단 하강 시 랙(Rack) 경유 생략 직행',
              voiceCall: 'Warning! Fix rack before swing',
              detailMetrics: `하강 Rack 체류 ${Math.round(this.descentRackAccumMs)}ms`,
              ruleClause: this.config.federation === 'IUKL' ? 'IUKL §6.14' : 'WKSF §11.12',
            });
            const stopCheck = this.checkWarningLimit(p.elapsedSetSec);
            if (stopCheck) return stopCheck;
            return warnEv;
          }

          this.hadOverheadInCycle = false;
          this.consecutiveSwings += 1;

          // Evaluate Double Swing before Clean
          if (this.consecutiveSwings >= 2 && p.timestampMs > this.foulCooldownUntilMs) {
            this.foulCooldownUntilMs = p.timestampMs + 900;
            const allowSwitchSwing =
              this.config.bellMode === 'SINGLE' &&
              this.justSwitchedHands &&
              this.consecutiveSwings === 2;

            if (!allowSwitchSwing) {
              if (p.rule.doubleSwingPolicy === 'ALLOW_AFTER_SWITCH_ONLY') {
                return this.triggerStop(
                  p.elapsedSetSec,
                  'DOUBLE_SWING',
                  '클린 전 추가 스윙 위반 (WKSF 즉시 종료)',
                  'Stop! Extra swing before clean',
                  `연속 스윙 ${this.consecutiveSwings}회`,
                  'WKSF §11.12'
                );
              } else if (this.doubleSwingWarnings === 0 && this.consecutiveSwings === 2) {
                this.doubleSwingWarnings += 1;
                this.yellowCards += 1;
                const ev = this.recordEvent({
                  elapsedSec: p.elapsedSetSec,
                  outcome: 'WARNING',
                  foulType: 'DOUBLE_SWING',
                  titleKo: '경고(옐로카드): 클린 전 연속 2회 스윙 (재발 시 Stop)',
                  voiceCall: 'Warning! Double swing',
                  detailMetrics: `연속 스윙 ${this.consecutiveSwings}회`,
                  ruleClause: 'IUKL §6.15',
                });
                return this.checkWarningLimit(p.elapsedSetSec) ?? ev;
              } else {
                return this.triggerStop(
                  p.elapsedSetSec,
                  'DOUBLE_SWING',
                  '클린 전 연속 스윙 재발/3회 이상 — 세트 종료',
                  'Stop! Repeated swing violation',
                  `연속 스윙 ${this.consecutiveSwings}회`,
                  'IUKL §6.15'
                );
              }
            }
          }
        }

        this.phase = 'BACKSWING';
        this.rackAccumMs = 0;
        this.rackFixatedForRep = false;
        this.currentRepCounted = false;
        this.currentRepFoul = null;
        this.peakOverheadHeight = 0;
        this.peakOverheadElbow = 0;
        this.fixationAccumMs = 0;
        this.pressStallMs = 0;
        this.firstDipArmSepMs = 0;
        this.asymmetryMs = 0;
        this.freeHandTouchMs = 0;
        this.shoulderLingerWarnedInCycle = false;
      } else if (p.wristHeightNorm > -0.82) {
        this.inBackswingTrough = false;
      }
    }

    // 4. Illegal Resting / Lingering on Shoulder Joints (elbows flared wide, bells perched high)
    const inShoulderJointRest =
      this.hasEnteredInitialRack &&
      p.wristHeightNorm >= 0.04 &&
      p.wristHeightNorm <= 0.36 &&
      p.elbowToTorsoNorm >= 0.37 &&
      p.wristSpeedNorm <= 0.58;

    if (inShoulderJointRest) {
      this.shoulderRestMs += p.dtMs;
      if (
        this.config.federation === 'IUKL' &&
        !this.shoulderLingerWarnedInCycle &&
        this.phase === 'DESCENT_TO_RACK' &&
        this.shoulderRestMs >= 200 &&
        this.shoulderRestMs < 620
      ) {
        this.shoulderLingerWarnedInCycle = true;
        this.yellowCards += 1;
        const ev = this.recordEvent({
          elapsedSec: p.elapsedSetSec,
          outcome: 'WARNING',
          foulType: 'SHOULDER_LINGER',
          titleKo: '경고(옐로카드): 상단 인정 후 하강 중 어깨 머무름',
          voiceCall: 'Warning! Shoulder pause',
          detailMetrics: `팔꿈치 이격 ${p.elbowToTorsoNorm.toFixed(2)}`,
          ruleClause: 'IUKL §6.12',
        });
        return this.checkWarningLimit(p.elapsedSetSec) ?? ev;
      }

      const stopThresholdMs = this.config.federation === 'WKSF' ? 360 : 650;
      if (this.shoulderRestMs >= stopThresholdMs && p.timestampMs > this.foulCooldownUntilMs) {
        this.shoulderRestMs = 0;
        return this.triggerStop(
          p.elapsedSetSec,
          'SHOULDER_CONTACT',
          '어깨 관절(삼각근) 위 케틀벨 거치 휴식 위반',
          'Stop! Resting kettlebells on shoulders',
          `팔꿈치 몸통 이격 ${p.elbowToTorsoNorm.toFixed(2)}`,
          this.config.federation === 'IUKL' ? 'IUKL §6.10' : 'WKSF §11.10'
        );
      }
    } else {
      this.shoulderRestMs = Math.max(0, this.shoulderRestMs - p.dtMs * 0.5);
    }

    // 5. Legal Chest Rack Zone Evaluation & Fixation
    const inRackZone =
      p.wristHeightNorm >= -0.44 &&
      p.wristHeightNorm <= 0.12 &&
      p.workingElbowDeg <= 112 &&
      p.elbowToTorsoNorm <= 0.33;

    if (inRackZone) {
      this.hasEnteredInitialRack = true;
      this.consecutiveSwings = 0;

      // Track Rack check during Long Cycle descent from overhead
      if (this.hadOverheadInCycle && Math.abs(p.wristVyUp) <= 1.9) {
        this.descentRackAccumMs += p.dtMs;
        if (this.descentRackAccumMs >= 70) {
          this.checkedRackOnDescent = true;
        }
      }

      // Reset cycle flags once returned to Rack after overhead (or aborted drive) in JERK!
      if (
        !isLongCycle &&
        (this.phase === 'DESCENT_TO_RACK' ||
          this.phase === 'FIXATED' ||
          this.phase === 'OVERHEAD_EVAL' ||
          (this.phase === 'ASCENT_DRIVE' && p.wristVyUp < -0.3))
      ) {
        this.phase = 'RACK_EVAL';
        this.hadOverheadInCycle = false;
        this.rackAccumMs = 0;
        this.rackFixatedForRep = false;
        this.currentRepCounted = false;
        this.currentRepFoul = null;
        this.peakOverheadHeight = 0;
        this.peakOverheadElbow = 0;
        this.fixationAccumMs = 0;
        this.pressStallMs = 0;
        this.firstDipArmSepMs = 0;
        this.asymmetryMs = 0;
        this.freeHandTouchMs = 0;
        this.shoulderLingerWarnedInCycle = false;
      }

      // Check stationary Rack Fixation (knees straight + wrists steady + arms pressed to trunk)
      if (!this.hadOverheadInCycle || !isLongCycle) {
        if (p.supportKneeDeg >= p.rule.minKneeLockoutDeg - 2 && p.wristSpeedNorm <= 0.62) {
          this.rackAccumMs += p.dtMs;
          if (this.rackAccumMs >= p.rule.minRackFixationMs) {
            this.rackFixatedForRep = true;
            this.phase = 'RACK_FIXATED';
          } else if (this.phase !== 'RACK_FIXATED') {
            this.phase = 'RACK_EVAL';
          }
        }
      }
    }

    // 6. First Dip & Arm Separation Check (IUKL §6.11)
    if (
      (this.phase === 'RACK_FIXATED' || this.phase === 'RACK_EVAL' || this.phase === 'FIRST_DIP') &&
      p.wristHeightNorm >= -0.46 &&
      p.wristHeightNorm <= 0.18 &&
      p.supportKneeDeg < 160
    ) {
      this.phase = 'FIRST_DIP';
      if (p.elbowToTorsoNorm > 0.36 && p.wristVyUp < 0.5) {
        this.firstDipArmSepMs += p.dtMs;
        if (this.firstDipArmSepMs >= 70 && !this.currentRepFoul) {
          this.currentRepFoul = 'FIRST_DIP_ARM_SEP';
        }
      }
    }

    // 7. Single-Bell Free Hand Touch Check (for 1-KB Jerk / 1-KB Long Cycle)
    if (this.config.bellMode === 'SINGLE' && p.wristHeightNorm > -0.35) {
      if (p.freeHandDistNorm < 0.135) {
        this.freeHandTouchMs += p.dtMs;
        if (this.freeHandTouchMs >= 95 && !this.currentRepFoul) {
          this.currentRepFoul = 'FREE_HAND_CONTACT';
        }
      } else {
        this.freeHandTouchMs = Math.max(0, this.freeHandTouchMs - p.dtMs * 0.5);
      }
    }

    // 8. Drive / Ascent to Overhead
    if (
      !this.hadOverheadInCycle &&
      p.wristHeightNorm > 0.18 &&
      p.wristHeightNorm < 0.74 &&
      p.wristVyUp > -0.35
    ) {
      this.phase = 'ASCENT_DRIVE';

      // Missing Rack Fixation before launching Jerk!
      if (!this.rackFixatedForRep && p.wristHeightNorm > 0.32 && !this.currentRepFoul) {
        this.currentRepFoul = 'NO_RACK_FIXATION';
      }

      // Double-KB Asymmetry / Alternating Lift Check (WKSF §11.11)
      if (this.config.bellMode === 'DOUBLE' && p.maxBellHeightNorm > 0.28 && p.wristAsymmetryNorm > 0.35) {
        this.asymmetryMs += p.dtMs;
        if (this.asymmetryMs >= 75 && !this.currentRepFoul) {
          this.currentRepFoul = 'ASYMMETRIC_LIFT';
        }
      }

      // Press-Out Check (mid-drive stall with bent elbows before overhead lockout)
      const pressElbowCutoff = Math.min(152, p.requiredElbowDeg - 6);
      if (
        p.wristHeightNorm > 0.24 &&
        p.wristHeightNorm < 0.70 &&
        p.workingElbowDeg < pressElbowCutoff &&
        p.wristVyUp < 0.38
      ) {
        this.pressStallMs += p.dtMs;
        if (this.pressStallMs >= 85 && !this.currentRepFoul) {
          this.currentRepFoul = 'PRESS_OUT';
        }
      }
    }

    // 9. Overhead Zone Evaluation & Fixation
    if (p.minBellHeightNorm >= 0.66) {
      if (!this.rackFixatedForRep && !this.currentRepFoul) {
        this.currentRepFoul = 'NO_RACK_FIXATION';
      }
      if (this.phase !== 'FIXATED') {
        this.phase = 'OVERHEAD_EVAL';
      }
      this.hadOverheadInCycle = true;
      this.checkedRackOnDescent = false;
      this.descentRackAccumMs = 0;

      this.peakOverheadHeight = Math.max(this.peakOverheadHeight, p.minBellHeightNorm);
      this.peakOverheadElbow = Math.max(this.peakOverheadElbow, p.workingElbowDeg);

      const isAligned =
        p.workingElbowDeg >= p.requiredElbowDeg &&
        p.supportKneeDeg >= p.rule.minKneeLockoutDeg &&
        p.torsoLeanDeg <= p.rule.maxTorsoLeanDeg &&
        p.wristAsymmetryNorm <= 0.22;

      const isMotionless = p.wristSpeedNorm <= p.rule.maxFixationWristSpeed;

      if (isAligned && isMotionless) {
        this.fixationAccumMs += p.dtMs;
        if (this.fixationAccumMs >= p.rule.minFixationMs && !this.currentRepCounted) {
          this.currentRepCounted = true;
          this.justSwitchedHands = false;
          this.phase = 'FIXATED';

          if (this.currentRepFoul) {
            return this.emitNoCount(
              p.elapsedSetSec,
              this.currentRepFoul,
              p.workingElbowDeg,
              p.supportKneeDeg,
              this.fixationAccumMs
            );
          }

          this.validReps += 1;
          if (this.activeHand === 'RIGHT') this.rightHandReps += 1;
          else if (this.activeHand === 'LEFT') this.leftHandReps += 1;

          this.repMetrics.push({
            repNumber: this.validReps,
            elapsedSec: p.elapsedSetSec,
            hand: this.activeHand,
            elbowDeg: p.workingElbowDeg,
            kneeDeg: p.supportKneeDeg,
            fixationMs: this.fixationAccumMs,
          });

          const discLabel = isLongCycle ? '롱사이클' : '저크';
          return this.recordEvent({
            elapsedSec: p.elapsedSetSec,
            outcome: 'VALID',
            titleKo: `${this.validReps}회 인정 (${discLabel} Fixation)`,
            voiceCall: `${this.validReps}`,
            detailMetrics: `팔꿈치 ${Math.round(p.workingElbowDeg)}° · 무릎 ${Math.round(p.supportKneeDeg)}° · 정지 ${Math.round(this.fixationAccumMs)}ms`,
            ruleClause:
              this.config.federation === 'IUKL'
                ? isLongCycle
                  ? 'IUKL §6.13'
                  : 'IUKL §6.9'
                : isLongCycle
                  ? 'WKSF §11.12'
                  : 'WKSF §11.9',
          });
        }
      } else {
        this.fixationAccumMs = Math.max(0, this.fixationAccumMs - p.dtMs * 0.45);
      }
    }

    // 10. Descent from Overhead
    if (
      (this.phase === 'OVERHEAD_EVAL' || this.phase === 'FIXATED') &&
      p.minBellHeightNorm < 0.46 &&
      p.wristVyUp < -0.45
    ) {
      let ev: JudgeProtocolEvent | null = null;
      if (!this.currentRepCounted && this.peakOverheadHeight >= 0.66) {
        const foul: FoulType = this.currentRepFoul ?? 'NO_FIXATION';
        this.currentRepCounted = true;
        ev = this.emitNoCount(
          p.elapsedSetSec,
          foul,
          this.peakOverheadElbow,
          p.supportKneeDeg,
          this.fixationAccumMs
        );
      }
      this.phase = 'DESCENT_TO_RACK';
      this.fixationAccumMs = 0;
      this.rackAccumMs = 0;
      this.rackFixatedForRep = false;
      return ev;
    }

    return null;
  }

  private evaluateSnatch(p: {
    dtMs: number;
    timestampMs: number;
    elapsedSetSec: number;
    workingWrist: PosePoint;
    workingShoulder: PosePoint;
    torsoLen: number;
    workingElbowDeg: number;
    supportKneeDeg: number;
    torsoLeanDeg: number;
    wristHeightNorm: number;
    wristSpeedNorm: number;
    wristVyUp: number;
    freeHandSpeedNorm: number;
    freeHandDistNorm: number;
    distFreeToWorking: number;
    requiredElbowDeg: number;
    rule: RuleProfile;
  }): JudgeProtocolEvent | null {
    // 1. Dangling Rest Check
    if (p.wristHeightNorm < -0.92 && p.wristSpeedNorm < 0.42) {
      this.danglingRestMs += p.dtMs;
      if (this.danglingRestMs >= 1350 && p.timestampMs > this.foulCooldownUntilMs) {
        this.danglingRestMs = 0;
        return this.triggerStop(
          p.elapsedSetSec,
          'DANGLING_REST',
          '하단 행잉 정지 휴식 (진자 스윙 중단)',
          'Stop! Resting in hang position',
          'Hang stationary > 1.3s',
          this.config.federation === 'IUKL' ? 'IUKL §6.17' : 'WKSF §11.15'
        );
      }
    } else {
      this.danglingRestMs = 0;
    }

    // 2. Shoulder Contact Check
    const distWristToShoulder = dist2D(p.workingWrist, p.workingShoulder) / p.torsoLen;
    if (
      p.wristHeightNorm > -0.32 &&
      p.wristHeightNorm < 0.24 &&
      p.workingElbowDeg < 108 &&
      distWristToShoulder < 0.46 &&
      p.wristSpeedNorm < 0.75
    ) {
      this.shoulderRestMs += p.dtMs;
      if (this.shoulderRestMs >= 330 && p.timestampMs > this.foulCooldownUntilMs) {
        this.shoulderRestMs = 0;
        this.foulCooldownUntilMs = p.timestampMs + 1400;

        if (p.rule.snatchFirstHandShoulderAction === 'SWITCH_COMMAND' && this.handSwitchesUsed === 0) {
          this.handSwitchesUsed = 1;
          this.forcedSwitchPending = true;
          this.consecutiveSwings = 0;
          return this.recordEvent({
            elapsedSec: p.elapsedSetSec,
            outcome: 'SWITCH',
            foulType: 'SHOULDER_CONTACT',
            titleKo: '첫 손 어깨 접촉 — "Switch!" 손 전환 명령',
            voiceCall: 'Switch!',
            detailMetrics: `팔꿈치 ${Math.round(p.workingElbowDeg)}° · 1st Hand`,
            ruleClause: 'IUKL §6.19',
          });
        }

        return this.triggerStop(
          p.elapsedSetSec,
          'SHOULDER_CONTACT',
          this.config.federation === 'WKSF'
            ? '어깨 거치 위반 (WKSF 즉시 종료)'
            : '두 번째 손 어깨 거치 위반',
          'Stop! Shoulder contact',
          `팔꿈치 ${Math.round(p.workingElbowDeg)}°`,
          this.config.federation === 'IUKL' ? 'IUKL §6.20' : 'WKSF §11.15'
        );
      }
    } else {
      this.shoulderRestMs = Math.max(0, this.shoulderRestMs - p.dtMs * 0.5);
    }

    // 3. Backswing & Double Swing Check (-0.95 supports short-limbed 0.88x arm-to-torso athletes)
    if (p.wristHeightNorm < -0.95) {
      if (!this.inBackswingTrough) {
        this.inBackswingTrough = true;
        this.consecutiveSwings += 1;

        if (!this.forcedSwitchPending && this.consecutiveSwings >= 2 && p.timestampMs > this.foulCooldownUntilMs) {
          this.foulCooldownUntilMs = p.timestampMs + 900;
          if (p.rule.doubleSwingPolicy === 'ALLOW_AFTER_SWITCH_ONLY') {
            if (!(this.justSwitchedHands && this.consecutiveSwings === 2)) {
              return this.triggerStop(
                p.elapsedSetSec,
                'DOUBLE_SWING',
                '추가 스윙 위반 (WKSF 연속 스윙 즉시 종료)',
                'Stop! Extra swing',
                `연속 스윙: ${this.consecutiveSwings}`,
                'WKSF §11.15'
              );
            }
          } else if (this.doubleSwingWarnings === 0 && this.consecutiveSwings === 2) {
            this.doubleSwingWarnings += 1;
            this.yellowCards += 1;
            const ev = this.recordEvent({
              elapsedSec: p.elapsedSetSec,
              outcome: 'WARNING',
              foulType: 'DOUBLE_SWING',
              titleKo: '경고(옐로카드): 연속 2회 스윙 (재발 시 Stop)',
              voiceCall: 'Warning! Double swing',
              detailMetrics: `연속 스윙 ${this.consecutiveSwings}회`,
              ruleClause: 'IUKL §6.22',
            });
            return this.checkWarningLimit(p.elapsedSetSec) ?? ev;
          } else {
            return this.triggerStop(
              p.elapsedSetSec,
              'DOUBLE_SWING',
              '연속 스윙 재발/초과 — 세트 종료',
              'Stop! Repeated swing violation',
              `연속 스윙 ${this.consecutiveSwings}회`,
              'IUKL §6.22'
            );
          }
        }
      }

      this.phase = 'BACKSWING';
      this.currentRepCounted = false;
      this.currentRepFoul = null;
      this.peakOverheadHeight = 0;
      this.peakOverheadElbow = 0;
      this.fixationAccumMs = 0;
      this.pressStallMs = 0;
      this.freeHandTouchMs = 0;
    } else if (p.wristHeightNorm > -0.80) {
      this.inBackswingTrough = false;
    }

    // 4. Free Hand Contact
    if (p.wristHeightNorm > -0.55) {
      const touchingBody = p.freeHandDistNorm < 0.135;
      const touchingBell = p.distFreeToWorking < 0.21 && p.wristHeightNorm > 0.15;
      if (touchingBody || touchingBell) {
        this.freeHandTouchMs += p.dtMs;
        if (this.freeHandTouchMs >= 95 && !this.currentRepFoul) {
          if (touchingBell && p.wristHeightNorm > 0.55 && this.config.federation === 'WKSF') {
            return this.triggerStop(
              p.elapsedSetSec,
              'FREE_HAND_CONTACT',
              '상단 케틀벨 자유 손 접촉 (WKSF 즉시 종료)',
              'Stop! Free hand touched kettlebell',
              `이격 ${p.distFreeToWorking.toFixed(2)}`,
              'WKSF §11.15'
            );
          }
          this.currentRepFoul = 'FREE_HAND_CONTACT';
        }
      } else {
        this.freeHandTouchMs = Math.max(0, this.freeHandTouchMs - p.dtMs * 0.5);
      }
    }

    // 5. Ascent & Press-Out
    if (
      (this.phase === 'BACKSWING' || this.phase === 'IDLE' || this.phase === 'ASCENT_DRIVE') &&
      p.wristHeightNorm > -0.5 &&
      p.wristHeightNorm < 0.78 &&
      p.wristVyUp > -0.4
    ) {
      this.phase = 'ASCENT_DRIVE';
      const pressElbowCutoff = Math.min(152, p.requiredElbowDeg - 6);
      if (
        p.wristHeightNorm > 0.14 &&
        p.wristHeightNorm < 0.72 &&
        p.workingElbowDeg < pressElbowCutoff &&
        p.wristVyUp < 0.42
      ) {
        this.pressStallMs += p.dtMs;
        if (this.pressStallMs >= 85 && !this.currentRepFoul) {
          this.currentRepFoul = 'PRESS_OUT';
        }
      }
    }

    // 6. Overhead Fixation
    if (p.wristHeightNorm >= 0.68) {
      if (this.phase !== 'FIXATED') this.phase = 'OVERHEAD_EVAL';
      this.peakOverheadHeight = Math.max(this.peakOverheadHeight, p.wristHeightNorm);
      this.peakOverheadElbow = Math.max(this.peakOverheadElbow, p.workingElbowDeg);

      const isAligned =
        p.workingElbowDeg >= p.requiredElbowDeg &&
        p.supportKneeDeg >= p.rule.minKneeLockoutDeg &&
        p.torsoLeanDeg <= p.rule.maxTorsoLeanDeg;
      const isMotionless =
        p.wristSpeedNorm <= p.rule.maxFixationWristSpeed &&
        p.freeHandSpeedNorm <= p.rule.maxFreeHandFixationSpeed;

      if (isAligned && isMotionless) {
        this.fixationAccumMs += p.dtMs;
        if (this.fixationAccumMs >= p.rule.minFixationMs && !this.currentRepCounted) {
          this.currentRepCounted = true;
          this.consecutiveSwings = 0;
          this.justSwitchedHands = false;
          this.phase = 'FIXATED';

          if (this.currentRepFoul) {
            return this.emitNoCount(
              p.elapsedSetSec,
              this.currentRepFoul,
              p.workingElbowDeg,
              p.supportKneeDeg,
              this.fixationAccumMs
            );
          }

          this.validReps += 1;
          if (this.activeHand === 'RIGHT') this.rightHandReps += 1;
          else this.leftHandReps += 1;

          this.repMetrics.push({
            repNumber: this.validReps,
            elapsedSec: p.elapsedSetSec,
            hand: this.activeHand,
            elbowDeg: p.workingElbowDeg,
            kneeDeg: p.supportKneeDeg,
            fixationMs: this.fixationAccumMs,
          });

          return this.recordEvent({
            elapsedSec: p.elapsedSetSec,
            outcome: 'VALID',
            titleKo: `${this.validReps}회 인정 (${this.activeHand === 'RIGHT' ? '오른손' : '왼손'} 스내치 Fixation)`,
            voiceCall: `${this.validReps}`,
            detailMetrics: `팔꿈치 ${Math.round(p.workingElbowDeg)}° · 무릎 ${Math.round(p.supportKneeDeg)}° · 정지 ${Math.round(this.fixationAccumMs)}ms`,
            ruleClause: this.config.federation === 'IUKL' ? 'IUKL §6.17' : 'WKSF §11.14',
          });
        }
      } else {
        this.fixationAccumMs = Math.max(0, this.fixationAccumMs - p.dtMs * 0.45);
      }
    }

    // 7. Descent
    if (
      (this.phase === 'OVERHEAD_EVAL' || this.phase === 'FIXATED') &&
      p.wristHeightNorm < 0.48 &&
      p.wristVyUp < -0.5
    ) {
      let ev: JudgeProtocolEvent | null = null;
      if (!this.currentRepCounted && this.peakOverheadHeight >= 0.68) {
        const foul: FoulType = this.currentRepFoul ?? 'NO_FIXATION';
        this.currentRepCounted = true;
        this.consecutiveSwings = 0;
        this.justSwitchedHands = false;
        ev = this.emitNoCount(
          p.elapsedSetSec,
          foul,
          this.peakOverheadElbow,
          p.supportKneeDeg,
          this.fixationAccumMs
        );
      }
      this.phase = 'DESCENT';
      this.fixationAccumMs = 0;
      return ev;
    }

    return null;
  }

  private syncTelemetry(p: {
    workingElbowDeg: number;
    secondaryElbowDeg: number;
    supportKneeDeg: number;
    torsoLeanDeg: number;
    wristHeightNorm: number;
    wristAsymmetryNorm: number;
    wristSpeedNorm: number;
    elbowToTorsoNorm: number;
    freeHandDistNorm: number;
    rule: RuleProfile;
  }): void {
    this.telemetry = {
      phase: this.phase,
      activeHand: this.activeHand,
      handSwitchesUsed: this.handSwitchesUsed,
      workingElbowDeg: p.workingElbowDeg,
      secondaryElbowDeg: p.secondaryElbowDeg,
      supportKneeDeg: p.supportKneeDeg,
      torsoLeanDeg: p.torsoLeanDeg,
      wristHeightNorm: p.wristHeightNorm,
      wristAsymmetryNorm: p.wristAsymmetryNorm,
      wristSpeedNorm: p.wristSpeedNorm,
      elbowToTorsoNorm: p.elbowToTorsoNorm,
      freeHandDistNorm: p.freeHandDistNorm,
      rackFixationProgress: Math.min(1, this.rackAccumMs / p.rule.minRackFixationMs),
      fixationProgress: Math.min(1, this.fixationAccumMs / p.rule.minFixationMs),
      fixationHeldMs: this.fixationAccumMs,
      consecutiveSwings: this.consecutiveSwings,
    };
  }

  private emitNoCount(
    elapsedSec: number,
    foul: FoulType,
    elbowDeg: number,
    kneeDeg: number,
    fixMs: number
  ): JudgeProtocolEvent {
    this.noCountReps += 1;
    this.yellowCards += 1;

    let titleKo = '노카운트(옐로카드): 상단 픽세이션 미달';
    let voiceCall = 'No count! Fixation';
    let clause =
      this.config.discipline === 'SNATCH'
        ? this.config.federation === 'IUKL'
          ? 'IUKL §6.21'
          : 'WKSF §11.16'
        : this.config.federation === 'IUKL'
          ? 'IUKL §6.11'
          : 'WKSF §11.11';

    if (foul === 'PRESS_OUT') {
      titleKo = '노카운트(옐로카드): 프레스 아웃 (중간 멈춤 후 밀어올림)';
      voiceCall = 'No count! Press out';
    } else if (foul === 'NO_RACK_FIXATION') {
      titleKo = '노카운트(옐로카드): 시작 랙(Rack) 자세 정지 누락';
      voiceCall = 'No count! Fix rack position';
    } else if (foul === 'FIRST_DIP_ARM_SEP') {
      titleKo = '노카운트(옐로카드): 첫 딥(First dip) 중 팔-몸통 분리';
      voiceCall = 'No count! Arms separated on dip';
      clause = 'IUKL §6.11';
    } else if (foul === 'ASYMMETRIC_LIFT') {
      titleKo = '노카운트(옐로카드): 양손 케틀벨 비동시(교대) 거상';
      voiceCall = 'No count! Uneven lift';
      clause = 'WKSF §11.11';
    } else if (foul === 'FREE_HAND_CONTACT') {
      titleKo = '노카운트(옐로카드): 자유 손 신체/케틀벨 접촉';
      voiceCall = 'No count! Free hand touch';
    }

    const ev = this.recordEvent({
      elapsedSec,
      outcome: 'NO_COUNT',
      foulType: foul,
      titleKo,
      voiceCall,
      detailMetrics: `팔꿈치 ${Math.round(elbowDeg)}° · 무릎 ${Math.round(kneeDeg)}° · 정지 ${Math.round(fixMs)}ms`,
      ruleClause: clause,
    });

    return this.checkWarningLimit(elapsedSec) ?? ev;
  }

  private checkWarningLimit(elapsedSec: number): JudgeProtocolEvent | null {
    const rule = this.getRuleProfile();
    if (
      this.config.trainingMode === 'STRICT_COMPETITION' &&
      this.yellowCards >= rule.warningLimitForStop
    ) {
      return this.triggerStop(
        elapsedSec,
        'WARNING_LIMIT_EXCEEDED',
        `경고 누적 ${this.yellowCards}회 (기술적 준비 부족으로 세트 강제 종료)`,
        'Stop! Technical unpreparedness',
        `옐로카드 누적 ${this.yellowCards}/${rule.warningLimitForStop}`,
        this.config.federation === 'IUKL' ? 'IUKL §6.10/6.20' : 'WKSF §11.6'
      );
    }
    return null;
  }

  private triggerStop(
    elapsedSec: number,
    foulType: FoulType,
    reasonKo: string,
    voiceCall: string,
    detailMetrics: string,
    ruleClause: string
  ): JudgeProtocolEvent {
    if (this.config.trainingMode === 'COACHING_PRACTICE') {
      this.yellowCards += 1;
      return this.recordEvent({
        elapsedSec,
        outcome: 'WARNING',
        foulType,
        titleKo: `[연습 알림 · 실전 Stop 사유] ${reasonKo}`,
        voiceCall: `Warning! ${voiceCall.replace('Stop! ', '')}`,
        detailMetrics,
        ruleClause,
      });
    }

    this.redCardStopped = true;
    this.stopReasonKo = `${reasonKo} (${ruleClause})`;
    return this.recordEvent({
      elapsedSec,
      outcome: 'STOP',
      foulType,
      titleKo: `STOP(레드카드): ${reasonKo}`,
      voiceCall,
      detailMetrics,
      ruleClause,
    });
  }

  private recordEvent(params: {
    elapsedSec: number;
    outcome: JudgeOutcome;
    foulType?: FoulType;
    titleKo: string;
    voiceCall: string;
    detailMetrics: string;
    ruleClause: string;
  }): JudgeProtocolEvent {
    let replayClip: import('../types/referee.ts').ReplayFrame[] | undefined;
    if (params.outcome !== 'VALID' && this.replayRing.length > 0) {
      const t0 = this.replayRing[0].tsMs;
      replayClip = this.replayRing.map((item) => ({
        ...item.frame,
        offsetMs: Math.round(item.tsMs - t0),
      }));
    }

    const ev: JudgeProtocolEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      discipline: this.config.discipline,
      elapsedSec: params.elapsedSec,
      outcome: params.outcome,
      repCountAfter: this.validReps,
      hand: this.activeHand,
      foulType: params.foulType,
      titleKo: params.titleKo,
      voiceCall: params.voiceCall,
      detailMetrics: params.detailMetrics,
      ruleClause: params.ruleClause,
      replayClip,
    };
    this.latestEvent = ev;
    this.events.unshift(ev);
    return ev;
  }
}
