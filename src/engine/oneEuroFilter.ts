import type { PosePoint } from '../types/referee.ts';

class LowPassFilter {
  private y: number | null = null;
  private s: number | null = null;

  filter(value: number, alpha: number): number {
    if (this.y === null || this.s === null) {
      this.s = value;
      this.y = value;
      return value;
    }
    this.s = alpha * value + (1 - alpha) * this.s;
    this.y = value;
    return this.s;
  }

  hasLastRawValue(): boolean {
    return this.y !== null;
  }

  lastRawValue(): number {
    return this.y ?? 0;
  }

  reset(): void {
    this.y = null;
    this.s = null;
  }
}

export class ScalarOneEuroFilter {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private readonly xFilter = new LowPassFilter();
  private readonly dxFilter = new LowPassFilter();
  private lastTimeSec: number | null = null;

  constructor(minCutoff = 1.35, beta = 0.045, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / Math.max(dt, 1e-4));
  }

  filter(value: number, timestampSec: number): number {
    if (this.lastTimeSec === null) {
      this.lastTimeSec = timestampSec;
      return this.xFilter.filter(value, 1.0);
    }
    const dt = Math.max(timestampSec - this.lastTimeSec, 1 / 120);
    this.lastTimeSec = timestampSec;

    const dValue = this.xFilter.hasLastRawValue()
      ? (value - this.xFilter.lastRawValue()) / dt
      : 0;
    const edValue = this.dxFilter.filter(dValue, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.xFilter.filter(value, this.alpha(cutoff, dt));
  }

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTimeSec = null;
  }
}

/**
 * Velocity-adaptive 1€ Filter bank for 33 MediaPipe Pose landmarks.
 * Suppresses jitter during overhead fixation (low speed) while preserving
 * fast swing/pull trajectories with sub-frame latency.
 */
export class PoseOneEuroFilterBank {
  private filters: Array<{
    x: ScalarOneEuroFilter;
    y: ScalarOneEuroFilter;
    z: ScalarOneEuroFilter;
  }> = [];

  constructor(numLandmarks = 33, minCutoff = 1.4, beta = 0.05) {
    for (let i = 0; i < numLandmarks; i++) {
      this.filters.push({
        x: new ScalarOneEuroFilter(minCutoff, beta),
        y: new ScalarOneEuroFilter(minCutoff, beta),
        z: new ScalarOneEuroFilter(minCutoff, beta),
      });
    }
  }

  filterLandmarks(landmarks: PosePoint[], timestampMs: number): PosePoint[] {
    const tSec = timestampMs / 1000;
    return landmarks.map((pt, idx) => {
      const bank = this.filters[idx];
      if (!bank) return pt;
      return {
        x: bank.x.filter(pt.x, tSec),
        y: bank.y.filter(pt.y, tSec),
        z: bank.z.filter(pt.z, tSec),
        visibility: pt.visibility ?? 1,
      };
    });
  }

  reset(): void {
    for (const f of this.filters) {
      f.x.reset();
      f.y.reset();
      f.z.reset();
    }
  }
}
