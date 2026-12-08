import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PosePoint } from '../types/referee';

export type ModelPrecision = 'FULL' | 'LITE';

class PoseVisionService {
  private landmarker: PoseLandmarker | null = null;
  private activePrecision: ModelPrecision | null = null;
  private activeDelegate: 'GPU' | 'CPU' = 'GPU';
  private loadingPromise: Promise<void> | null = null;
  private lastVideoTimestampMs = -1;

  async initialize(precision: ModelPrecision = 'FULL'): Promise<{ delegate: 'GPU' | 'CPU' }> {
    if (this.landmarker && this.activePrecision === precision) {
      return { delegate: this.activeDelegate };
    }
    if (this.loadingPromise) {
      await this.loadingPromise;
      return { delegate: this.activeDelegate };
    }

    this.loadingPromise = (async () => {
      if (this.landmarker) {
        this.landmarker.close();
        this.landmarker = null;
      }

      const { FilesetResolver, PoseLandmarker: LandmarkerClass } = await import(
        '@mediapipe/tasks-vision'
      );
      const vision = await FilesetResolver.forVisionTasks('/wasm');
      const modelPath =
        precision === 'FULL'
          ? '/models/pose_landmarker_full.task'
          : '/models/pose_landmarker_lite.task';

      try {
        this.landmarker = await LandmarkerClass.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
        this.activeDelegate = 'GPU';
      } catch {
        // Fallback to WASM CPU delegate if WebGL/WebGPU is unavailable
        this.landmarker = await LandmarkerClass.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        this.activeDelegate = 'CPU';
      }

      this.activePrecision = precision;
      this.lastVideoTimestampMs = -1;
    })();

    try {
      await this.loadingPromise;
      return { delegate: this.activeDelegate };
    } finally {
      this.loadingPromise = null;
    }
  }

  detectVideoFrame(video: HTMLVideoElement, nowMs: number): PosePoint[] | null {
    if (!this.landmarker || video.readyState < 2) return null;
    const safeTimestamp = Math.max(nowMs, this.lastVideoTimestampMs + 1);
    this.lastVideoTimestampMs = safeTimestamp;

    const result = this.landmarker.detectForVideo(video, safeTimestamp);
    if (!result.landmarks || result.landmarks.length === 0) return null;

    const raw = result.landmarks[0];
    return raw.map((lm) => ({
      x: lm.x,
      y: lm.y,
      z: lm.z,
      visibility: lm.visibility ?? 1,
    }));
  }
}

export const poseVisionService = new PoseVisionService();
