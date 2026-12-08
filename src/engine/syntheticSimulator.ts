import type {
  BellMode,
  Discipline,
  PosePoint,
  SimulatorScenario,
} from '../types/referee.ts';

export interface SimStepResult {
  landmarks: PosePoint[];
  kettlebells: Array<{ x: number; y: number }>;
}

interface ArmTarget {
  heightNorm: number;
  rackBlend: number;
  elbowFlare: number;
  overheadBend: number;
}

export class SyntheticKettlebellSimulator {
  private discipline: Discipline = 'JERK';
  private bellMode: BellMode = 'DOUBLE';
  private singleHand: 'RIGHT' | 'LEFT' = 'RIGHT';
  private queue: SimulatorScenario[] = [];
  private activeScenario: SimulatorScenario = 'AUTO_VALID';
  private cycleTimeSec = 0;
  private cycleDurationSec = 3.2;
  private falseStartElapsedSec: number | null = null;
  private readonly falseStartDurationSec = 1.4;

  configure(discipline: Discipline, bellMode: BellMode): void {
    const normBell: BellMode = discipline === 'SNATCH' ? 'SINGLE' : bellMode;
    if (this.discipline !== discipline || this.bellMode !== normBell) {
      this.discipline = discipline;
      this.bellMode = normBell;
      this.reset();
    }
  }

  reset(): void {
    this.singleHand = 'RIGHT';
    this.queue = [];
    this.activeScenario = 'AUTO_VALID';
    this.cycleTimeSec = 0;
    this.falseStartElapsedSec = null;
    this.configureDuration('AUTO_VALID');
  }

  triggerFalseStartMotion(): void {
    this.falseStartElapsedSec = 0;
  }

  enqueueScenario(scenario: SimulatorScenario): void {
    const immediateFouls: SimulatorScenario[] = [
      'PLATFORM_DROP',
      'SHOULDER_TOUCH',
      'SHOULDER_REST_STOP',
      'BELOW_BELT_DROP',
      'THIGH_SUPPORT_STOP',
    ];
    if (immediateFouls.includes(scenario)) {
      this.activeScenario = scenario;
      this.cycleTimeSec = 0;
      this.configureDuration(scenario);
      return;
    }
    const progressU = this.cycleDurationSec > 0 ? this.cycleTimeSec / this.cycleDurationSec : 0;
    if (
      scenario !== 'AUTO_VALID' &&
      this.activeScenario === 'AUTO_VALID' &&
      this.queue.length === 0 &&
      progressU < 0.45
    ) {
      this.activeScenario = scenario;
      this.cycleTimeSec = 0;
      this.configureDuration(scenario);
    } else {
      this.queue.push(scenario);
    }
  }

  notifyExternalSwitch(): void {
    this.activeScenario = 'HAND_SWITCH';
    this.cycleTimeSec = 0;
    this.configureDuration('HAND_SWITCH');
  }

  private configureDuration(sc: SimulatorScenario): void {
    if (sc === 'HAND_SWITCH') {
      this.cycleDurationSec = 1.6;
      return;
    }
    if (sc === 'PLATFORM_DROP' || sc === 'BELOW_BELT_DROP' || sc === 'THIGH_SUPPORT_STOP') {
      this.cycleDurationSec = 2.2;
      return;
    }
    if (sc === 'SHOULDER_REST_STOP' || sc === 'SHOULDER_TOUCH') {
      this.cycleDurationSec = 2.6;
      return;
    }

    if (this.discipline === 'JERK') {
      if (sc === 'NO_RACK_FIXATION') this.cycleDurationSec = 2.8;
      else if (sc === 'NO_FIXATION') this.cycleDurationSec = 2.4;
      else if (sc === 'SHOULDER_LINGER') this.cycleDurationSec = 4.0;
      else if (sc === 'PRESS_OUT') this.cycleDurationSec = 4.0;
      else this.cycleDurationSec = 3.2;
    } else if (this.discipline === 'LONG_CYCLE') {
      if (sc === 'DOUBLE_SWING') this.cycleDurationSec = 5.0;
      else if (sc === 'NO_FIXATION') this.cycleDurationSec = 3.3;
      else if (sc === 'PRESS_OUT') this.cycleDurationSec = 4.6;
      else this.cycleDurationSec = 4.0;
    } else {
      if (sc === 'DOUBLE_SWING') this.cycleDurationSec = 4.2;
      else if (sc === 'PRESS_OUT') this.cycleDurationSec = 3.6;
      else if (sc === 'NO_FIXATION') this.cycleDurationSec = 2.35;
      else this.cycleDurationSec = 3.1;
    }
  }

  step(dtSec: number, isRunning: boolean, isCountdown = false): SimStepResult {
    if (!isRunning) {
      if (this.falseStartElapsedSec !== null) {
        this.falseStartElapsedSec += dtSec;
        const p = Math.min(1, this.falseStartElapsedSec / this.falseStartDurationSec);
        if (this.falseStartElapsedSec >= this.falseStartDurationSec) {
          this.falseStartElapsedSec = null;
        }
        // 0..0.36: premature lift off platform (-2.04 -> -0.18)
        // 0.36..0.58: halted mid-lift by referee "Stop!"
        // 0.58..1.00: placed back onto platform (-0.18 -> -2.04)
        let liftProgress = 0;
        if (p < 0.36) {
          const k = p / 0.36;
          liftProgress = 1 - (1 - k) * (1 - k);
        } else if (p < 0.58) {
          liftProgress = 1;
        } else {
          const k = (p - 0.58) / 0.42;
          liftProgress = 1 - k * k;
        }
        const h = -2.04 + 1.86 * liftProgress;
        const rack = 0.78 * liftProgress;
        const hinge = 0.24 * (1 - liftProgress);
        const knee = 0.18 * (1 - liftProgress);
        return this.composeBody({
          hipHinge: hinge,
          kneeBend: knee,
          rightArm: { heightNorm: h, rackBlend: rack, elbowFlare: 0.08 * liftProgress, overheadBend: 0.04 },
          leftArm: { heightNorm: h, rackBlend: rack, elbowFlare: 0.08 * liftProgress, overheadBend: 0.04 },
          freeHandTouchBlend: 0,
        });
      }

      if (isCountdown) {
        return this.composeBody({
          hipHinge: 0.24,
          kneeBend: 0.18,
          rightArm: { heightNorm: -2.04, rackBlend: 0, elbowFlare: 0, overheadBend: 0.02 },
          leftArm: { heightNorm: -2.04, rackBlend: 0, elbowFlare: 0, overheadBend: 0.02 },
          freeHandTouchBlend: 0,
        });
      }

      const idleH = this.discipline === 'JERK' ? -0.14 : -1.15;
      const idleRack = this.discipline === 'JERK' ? 1 : 0;
      return this.composeBody({
        hipHinge: 0.01,
        kneeBend: 0,
        rightArm: { heightNorm: idleH, rackBlend: idleRack, elbowFlare: 0, overheadBend: 0.02 },
        leftArm: { heightNorm: idleH, rackBlend: idleRack, elbowFlare: 0, overheadBend: 0.02 },
        freeHandTouchBlend: 0,
      });
    }

    this.cycleTimeSec += dtSec;
    if (this.cycleTimeSec >= this.cycleDurationSec) {
      this.cycleTimeSec -= this.cycleDurationSec;
      if (this.activeScenario === 'HAND_SWITCH') {
        this.singleHand = this.singleHand === 'RIGHT' ? 'LEFT' : 'RIGHT';
      }
      const next = this.queue.shift() ?? 'AUTO_VALID';
      this.activeScenario = next;
      this.configureDuration(next);
    }

    const u = this.cycleTimeSec / this.cycleDurationSec;
    if (this.discipline === 'SNATCH') {
      return this.stepSnatch(u, this.activeScenario);
    }
    if (this.discipline === 'JERK') {
      return this.stepJerk(u, this.activeScenario);
    }
    return this.stepLongCycle(u, this.activeScenario);
  }

  private stepJerk(u: number, sc: SimulatorScenario): SimStepResult {
    let h = -0.14;
    let rackBlend = 1;
    let elbowFlare = 0;
    let overheadBend = 0.01;
    let kneeBend = 0;
    let hipHinge = 0;
    let asymOffset = 0;
    let freeHandTouchBlend = 0;

    if (sc === 'PLATFORM_DROP') {
      const p = Math.min(1, u * 2.2);
      h = -0.14 - 2.08 * p;
      rackBlend = Math.max(0, 1 - p * 2);
      hipHinge = 0.28 * p;
      kneeBend = 0.22 * p;
    } else if (sc === 'BELOW_BELT_DROP') {
      const p = Math.min(1, u * 2.2);
      h = -0.14 - 1.1 * p;
      rackBlend = Math.max(0, 1 - p * 1.8);
      hipHinge = 0.16 * p;
    } else if (sc === 'SHOULDER_REST_STOP') {
      h = 0.18;
      rackBlend = 0.6;
      elbowFlare = 1.0;
    } else if (sc === 'HAND_SWITCH' && this.bellMode === 'SINGLE') {
      const wave = Math.sin(u * Math.PI);
      h = -1.1 + 0.45 * wave;
      rackBlend = 0;
      hipHinge = 0.16 * (1 - wave * 0.5);
    } else if (sc === 'NO_RACK_FIXATION') {
      // Unfixed pop-and-bounce out of rack with bent knees (clears any prior idle Rack hold!)
      if (u < 0.1) {
        const k = u / 0.1;
        h = -0.14 + 0.42 * k; // rises to +0.28
        rackBlend = 1 - k * 0.5;
        kneeBend = 0.2 * k;
      } else if (u < 0.22) {
        const k = (u - 0.1) / 0.12;
        h = 0.28 - 0.54 * k; // drops back to -0.26 with bent knees
        rackBlend = 0.5 + 0.5 * k;
        kneeBend = 0.44;
      } else if (u < 0.48) {
        const k = (u - 0.22) / 0.26;
        h = -0.26 + 1.25 * k;
        rackBlend = 1 - k;
        kneeBend = 0.44 * (1 - k);
      } else if (u < 0.8) {
        h = 0.99;
        rackBlend = 0;
      } else {
        const k = (u - 0.8) / 0.2;
        h = 0.99 - 1.25 * k;
        rackBlend = k;
        kneeBend = 0.42 * k;
      }
    } else {
      // Standard Jerk Timing (with optional fouls)
      if (u < 0.2) {
        // Stationary Rack Fixation
        h = -0.14;
        rackBlend = 1;
        kneeBend = 0;
      } else if (u < 0.31) {
        // First Dip (knees bend clearly < 150 deg)
        const k = (u - 0.2) / 0.11;
        const dip = Math.sin(k * Math.PI);
        kneeBend = 0.44 * dip;
        h = -0.14 - 0.08 * dip;
        rackBlend = 1;
        if (sc === 'FIRST_DIP_ARM_SEP') {
          elbowFlare = 0.98;
        }
      } else if (u < 0.55) {
        // Drive & Undersquat Recovery
        const k = (u - 0.31) / 0.24;
        if (sc === 'PRESS_OUT') {
          if (k < 0.25) {
            h = -0.14 + 0.56 * (k / 0.25);
            overheadBend = 0.68;
            rackBlend = 1 - k / 0.25;
          } else if (k < 0.78) {
            // Distinct mid-press stall (~510ms) with bent elbows!
            h = 0.42 + 0.015 * ((k - 0.25) / 0.53);
            overheadBend = 0.65;
            rackBlend = 0;
          } else {
            const p = (k - 0.78) / 0.22;
            h = 0.435 + 0.555 * p;
            overheadBend = 0.65 * (1 - p);
            rackBlend = 0;
          }
        } else {
          const ease = 1 - (1 - k) * (1 - k);
          h = -0.14 + 1.13 * ease;
          rackBlend = Math.max(0, 1 - k * 1.6);
          kneeBend = Math.sin(k * Math.PI) * 0.22;
          overheadBend = Math.sin(k * Math.PI) * 0.2;
          if (sc === 'ASYMMETRIC_LIFT' && this.bellMode === 'DOUBLE') {
            asymOffset = Math.sin(k * Math.PI) * 0.52;
          }
        }
      } else if (u < 0.8) {
        // Overhead Fixation
        if (sc === 'NO_FIXATION') {
          if (u < 0.58) {
            h = 0.92;
            rackBlend = 0;
            overheadBend = 0.24;
            kneeBend = 0.35;
          } else {
            const k = (u - 0.58) / 0.42;
            h = 0.92 - 1.06 * Math.min(1, k * 1.4);
            rackBlend = Math.min(1, k * 1.4);
            kneeBend = 0.2 * (1 - Math.min(1, k * 1.4));
          }
        } else {
          h = 0.99;
          rackBlend = 0;
          overheadBend = 0.01;
          kneeBend = 0;
        }
      } else {
        // Descent to Rack
        const k = (u - 0.8) / 0.2;
        if (sc === 'SHOULDER_LINGER') {
          if (k < 0.18) {
            const p = k / 0.18;
            h = 0.99 - 0.81 * p;
            rackBlend = p * 0.55;
          } else if (k < 0.78) {
            // Linger ~480ms on shoulder joints -> Yellow card warning in IUKL!
            h = 0.18;
            rackBlend = 0.55;
            elbowFlare = 0.98;
          } else {
            const p = (k - 0.78) / 0.22;
            h = 0.18 - 0.32 * p;
            rackBlend = 0.55 + 0.45 * p;
            elbowFlare = 0.98 * (1 - p);
          }
        } else if (sc !== 'NO_FIXATION') {
          h = 0.99 - 1.13 * k;
          rackBlend = k;
          kneeBend = Math.sin(k * Math.PI) * 0.12;
        }
      }

      if (sc === 'FREE_HAND_TOUCH' && this.bellMode === 'SINGLE' && u > 0.28 && u < 0.78) {
        freeHandTouchBlend = 1;
      }
    }

    return this.composeBody({
      hipHinge,
      kneeBend,
      rightArm: {
        heightNorm: h,
        rackBlend,
        elbowFlare,
        overheadBend,
      },
      leftArm: {
        heightNorm: h - asymOffset,
        rackBlend,
        elbowFlare,
        overheadBend,
      },
      freeHandTouchBlend,
    });
  }

  private stepLongCycle(u: number, sc: SimulatorScenario): SimStepResult {
    let h = -1.2;
    let rackBlend = 0;
    let elbowFlare = 0;
    let overheadBend = 0.01;
    let kneeBend = 0;
    let hipHinge = 0;
    let asymOffset = 0;
    let freeHandTouchBlend = 0;

    if (sc === 'PLATFORM_DROP') {
      const p = Math.min(1, u * 2.2);
      h = -1.1 - 1.12 * p;
      hipHinge = 0.28 * p;
      kneeBend = 0.22 * p;
    } else if (sc === 'THIGH_SUPPORT_STOP') {
      if (u < 0.2) {
        const k = u / 0.2;
        h = -0.14 - 0.66 * k;
        rackBlend = 1 - k;
      } else {
        h = -0.8;
        rackBlend = 0;
        hipHinge = 0.08;
      }
    } else if (sc === 'SHOULDER_REST_STOP') {
      h = 0.18;
      rackBlend = 0.6;
      elbowFlare = 1.0;
    } else if (sc === 'HAND_SWITCH' && this.bellMode === 'SINGLE') {
      const wave = Math.sin(u * Math.PI);
      h = -1.18 + 0.42 * wave;
      hipHinge = 0.18 * (1 - wave * 0.5);
    } else if (sc === 'DOUBLE_SWING') {
      if (u < 0.28) {
        const osc = Math.sin((u / 0.28) * Math.PI);
        h = -1.26 + 0.52 * osc;
        hipHinge = 0.24 * (1 - osc * 0.6);
      } else {
        const subU = (u - 0.28) / 0.72;
        return this.stepLongCycle(subU, 'AUTO_VALID');
      }
    } else {
      // Standard Long Cycle Curve (4.0s) with sustained deep backswing trough
      if (u < 0.08) {
        // Deep Backswing Trough (-1.26)
        h = -1.26;
        rackBlend = 0;
        hipHinge = 0.25;
        kneeBend = 0.1;
      } else if (u < 0.19) {
        // Clean up to Rack
        const k = (u - 0.08) / 0.11;
        h = -1.26 + 1.12 * k;
        rackBlend = k;
        hipHinge = 0.25 * (1 - k);
        kneeBend = 0.1 * (1 - k);
      } else if (u < 0.32) {
        // Rack Fixation (~520ms)
        if (sc === 'NO_RACK_FIXATION') {
          const k = (u - 0.19) / 0.13;
          h = -0.14 + 0.65 * k;
          rackBlend = 1 - k;
          kneeBend = 0.32 * (1 - k);
        } else {
          h = -0.14;
          rackBlend = 1;
        }
      } else if (u < 0.39) {
        // First Dip
        const k = (u - 0.32) / 0.07;
        if (sc === 'NO_RACK_FIXATION') {
          h = 0.51 + 0.48 * k;
          rackBlend = 0;
        } else {
          const dip = Math.sin(k * Math.PI);
          kneeBend = 0.44 * dip;
          h = -0.14 - 0.08 * dip;
          rackBlend = 1;
          if (sc === 'FIRST_DIP_ARM_SEP') elbowFlare = 0.98;
        }
      } else if (u < 0.58) {
        // Drive to Overhead
        const k = (u - 0.39) / 0.19;
        if (sc === 'NO_RACK_FIXATION') {
          h = 0.99;
          rackBlend = 0;
        } else if (sc === 'PRESS_OUT') {
          if (k < 0.25) {
            h = -0.14 + 0.56 * (k / 0.25);
            overheadBend = 0.68;
            rackBlend = 1 - k / 0.25;
          } else if (k < 0.78) {
            h = 0.42 + 0.015 * ((k - 0.25) / 0.53);
            overheadBend = 0.65;
            rackBlend = 0;
          } else {
            const p = (k - 0.78) / 0.22;
            h = 0.435 + 0.555 * p;
            overheadBend = 0.65 * (1 - p);
            rackBlend = 0;
          }
        } else {
          const ease = 1 - (1 - k) * (1 - k);
          h = -0.14 + 1.13 * ease;
          rackBlend = Math.max(0, 1 - k * 1.6);
          kneeBend = Math.sin(k * Math.PI) * 0.2;
          overheadBend = Math.sin(k * Math.PI) * 0.2;
          if (sc === 'ASYMMETRIC_LIFT' && this.bellMode === 'DOUBLE') {
            asymOffset = Math.sin(k * Math.PI) * 0.52;
          }
        }
      } else if (u < 0.77) {
        // Overhead Fixation (~760ms)
        if (sc === 'NO_FIXATION') {
          if (u < 0.61) {
            h = 0.91;
            overheadBend = 0.24;
            kneeBend = 0.35;
          } else {
            const k = (u - 0.61) / 0.16;
            h = 0.91 - 1.05 * k;
            rackBlend = k;
          }
        } else {
          h = 0.99;
          rackBlend = 0;
          overheadBend = 0.01;
        }
      } else if (u < 0.9) {
        // Drop to Rack Check
        const k = (u - 0.77) / 0.13;
        if (sc === 'SKIPPED_RACK_DESCENT') {
          h = 0.99 - 2.25 * k;
          rackBlend = 0;
          elbowFlare = 0.45;
          hipHinge = 0.25 * k;
        } else if (sc === 'NO_FIXATION') {
          h = -0.14;
          rackBlend = 1;
        } else {
          if (k < 0.45) {
            const p = k / 0.45;
            h = 0.99 - 1.13 * p;
            rackBlend = p;
          } else {
            h = -0.14;
            rackBlend = 1;
          }
        }
      } else {
        // Drop from Rack into Backswing Trough
        const k = (u - 0.9) / 0.1;
        if (sc === 'SKIPPED_RACK_DESCENT') {
          h = -1.26;
          rackBlend = 0;
          hipHinge = 0.25;
        } else {
          h = -0.14 - 1.12 * k;
          rackBlend = 1 - k;
          hipHinge = 0.25 * k;
          kneeBend = 0.1 * k;
        }
      }

      if (sc === 'FREE_HAND_TOUCH' && this.bellMode === 'SINGLE' && u > 0.34 && u < 0.74) {
        freeHandTouchBlend = 1;
      }
    }

    return this.composeBody({
      hipHinge,
      kneeBend,
      rightArm: { heightNorm: h, rackBlend, elbowFlare, overheadBend },
      leftArm: { heightNorm: h - asymOffset, rackBlend, elbowFlare, overheadBend },
      freeHandTouchBlend,
    });
  }

  private stepSnatch(u: number, sc: SimulatorScenario): SimStepResult {
    let h = -1.2;
    let eb = 0.05;
    let hipHinge = 0;
    let kneeBend = 0;
    let freeHandTouchBlend = 0;

    if (sc === 'PLATFORM_DROP') {
      const p = Math.min(1, u * 2.2);
      h = -1.1 - 1.12 * p;
      hipHinge = 0.28 * p;
      kneeBend = 0.22 * p;
    } else if (sc === 'SHOULDER_TOUCH' || sc === 'SHOULDER_REST_STOP') {
      if (u < 0.22) {
        const k = u / 0.22;
        h = -1.22 + 1.25 * k;
        hipHinge = 0.18 * (1 - k);
      } else {
        h = 0.02;
        eb = 0.85;
      }
    } else if (sc === 'HAND_SWITCH') {
      const wave = Math.sin(u * Math.PI);
      h = -1.18 + 0.42 * wave;
      hipHinge = 0.18 * (1 - wave * 0.5);
    } else if (sc === 'DOUBLE_SWING') {
      if (u < 0.36) {
        const osc = Math.sin((u / 0.36) * Math.PI);
        h = -1.24 + 0.55 * osc;
        hipHinge = 0.24 * (1 - osc * 0.7);
      } else {
        return this.stepSnatch((u - 0.36) / 0.64, 'AUTO_VALID');
      }
    } else if (sc === 'PRESS_OUT') {
      if (u < 0.18) {
        const k = u / 0.18;
        h = -1.24 + 0.3 * (1 - Math.cos(k * Math.PI));
        hipHinge = 0.24 * (1 - k * 0.5);
      } else if (u < 0.36) {
        h = -0.64 + 1.02 * ((u - 0.18) / 0.18);
        eb = 0.58;
      } else if (u < 0.54) {
        h = 0.38 + 0.03 * ((u - 0.36) / 0.18);
        eb = 0.54;
      } else if (u < 0.68) {
        const k = (u - 0.54) / 0.14;
        h = 0.41 + 0.56 * k;
        eb = 0.54 * (1 - k);
      } else if (u < 0.84) {
        h = 0.97;
        eb = 0.015;
      } else {
        const k = (u - 0.84) / 0.16;
        h = 0.97 - 2.15 * k;
        hipHinge = 0.2 * k;
      }
    } else if (sc === 'NO_FIXATION') {
      if (u < 0.24) {
        h = -1.24;
        hipHinge = 0.24;
      } else if (u < 0.55) {
        const k = (u - 0.24) / 0.31;
        h = -1.24 + 2.12 * k;
        eb = 0.22 * (1 - k * 0.3);
        kneeBend = 0.18;
      } else if (u < 0.6) {
        h = 0.88;
        eb = 0.2;
        kneeBend = 0.18;
      } else {
        const k = (u - 0.6) / 0.4;
        h = 0.88 - 2.12 * k;
        hipHinge = 0.22 * k;
      }
    } else {
      if (u < 0.2) {
        const k = u / 0.2;
        h = -1.24 + 0.28 * k;
        eb = 0.06;
        hipHinge = 0.25 * (1 - k * 0.6);
        kneeBend = 0.08 * (1 - k * 0.5);
      } else if (u < 0.44) {
        const k = (u - 0.2) / 0.24;
        const ease = 1 - (1 - k) * (1 - k);
        h = -0.96 + 1.95 * ease;
        eb = Math.sin(k * Math.PI) * 0.26;
        hipHinge = 0.1 * (1 - k);
        kneeBend = 0.04 * (1 - k);
      } else if (u < 0.76) {
        h = 0.99;
        eb = 0.01;
      } else {
        const k = (u - 0.76) / 0.24;
        h = 0.99 - 2.23 * k;
        eb = Math.sin(k * Math.PI) * 0.18;
        hipHinge = 0.24 * k;
        kneeBend = 0.07 * k;
      }

      if (sc === 'FREE_HAND_TOUCH') {
        if (u >= 0.16 && u < 0.26) freeHandTouchBlend = (u - 0.16) / 0.1;
        else if (u >= 0.26 && u <= 0.76) freeHandTouchBlend = 1;
        else if (u > 0.76 && u < 0.88) freeHandTouchBlend = 1 - (u - 0.76) / 0.12;
      }
    }

    return this.composeBody({
      hipHinge,
      kneeBend,
      rightArm: { heightNorm: h, rackBlend: 0, elbowFlare: 0, overheadBend: eb },
      leftArm: { heightNorm: h, rackBlend: 0, elbowFlare: 0, overheadBend: eb },
      freeHandTouchBlend,
    });
  }

  private composeBody(params: {
    hipHinge: number;
    kneeBend: number;
    rightArm: ArmTarget;
    leftArm: ArmTarget;
    freeHandTouchBlend: number;
  }): SimStepResult {
    const pts: PosePoint[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: 0.99,
    }));

    const torsoLen = 0.22;
    const ankleY = 0.86;
    const kneeY = 0.71 + params.kneeBend * 0.042;
    const hipY = 0.55 + params.kneeBend * 0.048 + params.hipHinge * 0.025;
    const shoulderY = hipY - torsoLen * Math.cos(params.hipHinge * 0.8);

    pts[0] = { x: 0.5, y: shoulderY - 0.075, z: -0.02, visibility: 0.99 };
    pts[12] = { x: 0.415, y: shoulderY, z: 0, visibility: 0.99 }; // Right shoulder
    pts[11] = { x: 0.585, y: shoulderY, z: 0, visibility: 0.99 }; // Left shoulder
    pts[24] = { x: 0.44, y: hipY, z: 0, visibility: 0.99 };
    pts[23] = { x: 0.56, y: hipY, z: 0, visibility: 0.99 };
    pts[26] = { x: 0.43 - params.kneeBend * 0.16, y: kneeY, z: -params.kneeBend * 0.22, visibility: 0.99 };
    pts[25] = { x: 0.57 + params.kneeBend * 0.16, y: kneeY, z: -params.kneeBend * 0.22, visibility: 0.99 };
    pts[28] = { x: 0.425, y: ankleY, z: 0, visibility: 0.99 };
    pts[27] = { x: 0.575, y: ankleY, z: 0, visibility: 0.99 };
    pts[30] = { x: 0.425, y: ankleY + 0.015, z: 0.02, visibility: 0.99 };
    pts[29] = { x: 0.575, y: ankleY + 0.015, z: 0.02, visibility: 0.99 };
    pts[32] = { x: 0.415, y: ankleY + 0.02, z: -0.03, visibility: 0.99 };
    pts[31] = { x: 0.585, y: ankleY + 0.02, z: -0.03, visibility: 0.99 };

    const kettlebells: Array<{ x: number; y: number }> = [];

    const solveWorkingArm = (side: 'RIGHT' | 'LEFT', t: ArmTarget) => {
      const sgn = side === 'RIGHT' ? -1 : 1;
      const sh = side === 'RIGHT' ? pts[12] : pts[11];

      const wristY = shoulderY - t.heightNorm * torsoLen;
      // Blend X from swing centerline (0.035) -> rack chest (0.045) -> overhead shoulder stack (0.085)
      const stackBlend = Math.max(0, Math.min(1, (t.heightNorm + 0.3) / 1.1));
      const baseRelX = 0.035 + 0.05 * stackBlend;
      const rackRelX = 0.048 + t.elbowFlare * 0.045;
      const relX = baseRelX * (1 - t.rackBlend) + rackRelX * t.rackBlend;
      const wristX = 0.5 + sgn * relX;

      // Rack tucked elbow vs Free swing/overhead elbow
      const rackElbowX = (side === 'RIGHT' ? 0.43 : 0.57) + sgn * t.elbowFlare * 0.125;
      const rackElbowY = shoulderY + (0.62 - t.elbowFlare * 0.34) * torsoLen;

      const swingElbowX = (sh.x + wristX) / 2 + sgn * (t.overheadBend * 0.095 + t.elbowFlare * 0.11);
      const swingElbowY = (sh.y + wristY) / 2 + t.overheadBend * 0.065;

      const elbowX = swingElbowX * (1 - t.rackBlend) + rackElbowX * t.rackBlend;
      const elbowY = swingElbowY * (1 - t.rackBlend) + rackElbowY * t.rackBlend;

      if (side === 'RIGHT') {
        pts[14] = { x: elbowX, y: elbowY, z: -0.02, visibility: 0.99 };
        pts[16] = { x: wristX, y: wristY, z: -0.03, visibility: 0.99 };
      } else {
        pts[13] = { x: elbowX, y: elbowY, z: -0.02, visibility: 0.99 };
        pts[15] = { x: wristX, y: wristY, z: -0.03, visibility: 0.99 };
      }

      kettlebells.push({
        x: wristX + sgn * (t.heightNorm > 0.25 ? 0.02 : 0.012),
        y: wristY + 0.036,
      });
    };

    const solveFreeArm = (side: 'RIGHT' | 'LEFT', touchBlend: number) => {
      const b = Math.max(0, Math.min(1, touchBlend));
      if (side === 'LEFT') {
        const clearEl = { x: 0.655, y: shoulderY + 0.085 };
        const touchEl = { x: 0.61, y: (shoulderY + hipY) / 2 + 0.02 };
        const clearWr = { x: 0.715, y: hipY + 0.01 };
        const touchWr = { x: 0.568, y: (hipY + kneeY) / 2 - 0.02 };
        pts[13] = { x: clearEl.x + (touchEl.x - clearEl.x) * b, y: clearEl.y + (touchEl.y - clearEl.y) * b, z: 0, visibility: 0.99 };
        pts[15] = { x: clearWr.x + (touchWr.x - clearWr.x) * b, y: clearWr.y + (touchWr.y - clearWr.y) * b, z: -0.02 * b, visibility: 0.99 };
      } else {
        const clearEl = { x: 0.345, y: shoulderY + 0.085 };
        const touchEl = { x: 0.39, y: (shoulderY + hipY) / 2 + 0.02 };
        const clearWr = { x: 0.285, y: hipY + 0.01 };
        const touchWr = { x: 0.432, y: (hipY + kneeY) / 2 - 0.02 };
        pts[14] = { x: clearEl.x + (touchEl.x - clearEl.x) * b, y: clearEl.y + (touchEl.y - clearEl.y) * b, z: 0, visibility: 0.99 };
        pts[16] = { x: clearWr.x + (touchWr.x - clearWr.x) * b, y: clearWr.y + (touchWr.y - clearWr.y) * b, z: -0.02 * b, visibility: 0.99 };
      }
    };

    if (this.bellMode === 'DOUBLE') {
      solveWorkingArm('RIGHT', params.rightArm);
      solveWorkingArm('LEFT', params.leftArm);
    } else if (this.singleHand === 'RIGHT') {
      solveWorkingArm('RIGHT', params.rightArm);
      solveFreeArm('LEFT', params.freeHandTouchBlend);
    } else {
      solveWorkingArm('LEFT', params.leftArm);
      solveFreeArm('RIGHT', params.freeHandTouchBlend);
    }

    return { landmarks: pts, kettlebells };
  }
}
