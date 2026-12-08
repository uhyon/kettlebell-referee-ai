import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { renderRefereeStage } from '../engine/skeletonRenderer';
import type { JudgeProtocolEvent } from '../types/referee';

interface FoulReplayViewerProps {
  event: JudgeProtocolEvent | null;
  kettlebellKg: number;
  onClose: () => void;
}

export function FoulReplayViewer({ event, kettlebellKg, onClose }: FoulReplayViewerProps) {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1>(0.5);
  const [frameIdx, setFrameIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const clip = useMemo(() => event?.replayClip ?? [], [event]);

  useEffect(() => {
    if (!event || clip.length === 0 || !playing) return;
    const intervalMs = speed === 0.5 ? 130 : 65;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % clip.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [event, clip.length, playing, speed]);

  useEffect(() => {
    if (!event || clip.length === 0) return;
    const frame = clip[Math.min(frameIdx, clip.length - 1)];
    const canvas = canvasRef.current;
    if (!canvas || !frame) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderRefereeStage({
      ctx,
      width: canvas.width,
      height: canvas.height,
      landmarks: frame.landmarks,
      telemetry: {
        phase: frame.phase,
        activeHand: frame.activeHand,
        handSwitchesUsed: 0,
        workingElbowDeg: frame.elbowDeg,
        secondaryElbowDeg: frame.elbowDeg,
        supportKneeDeg: frame.kneeDeg,
        torsoLeanDeg: 0,
        wristHeightNorm: 0,
        wristAsymmetryNorm: 0,
        wristSpeedNorm: 0,
        elbowToTorsoNorm: 0.15,
        freeHandDistNorm: 0.4,
        rackFixationProgress: 1,
        fixationProgress: frame.phase === 'FIXATED' ? 1 : 0.4,
        fixationHeldMs: 0,
        consecutiveSwings: 0,
      },
      discipline: event.discipline,
      mirrored: false,
      isSimulator: true,
      kettlebells: frame.kettlebells,
      kettlebellKg,
      redCardStopped: event.outcome === 'STOP',
    });
  }, [event, clip, frameIdx, kettlebellKg]);

  if (!event || clip.length === 0) return null;
  const currentFrame = clip[Math.min(frameIdx, clip.length - 1)];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="파울 구간 슬로우 리플레이">
      <div className="report-dialog" style={{ maxWidth: '580px' }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">오류 동작 북마크 리플레이 ({speed}x 재생)</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {event.titleKo} · {event.ruleClause}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={15} />
            닫기
          </button>
        </div>

        <div
          style={{
            position: 'relative',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid var(--border-strong)',
            aspectRatio: '16 / 10',
            background: '#0c1014',
          }}
        >
          <canvas ref={canvasRef} width={560} height={350} style={{ width: '100%', height: '100%' }} />
          {currentFrame && (
            <div
              className="tabular"
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                right: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: '8px',
                background: 'rgba(12, 16, 20, 0.84)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
              }}
            >
              <span>상태: {currentFrame.phase}</span>
              <span>
                팔꿈치 {Math.round(currentFrame.elbowDeg)}° · 무릎 {Math.round(currentFrame.kneeDeg)}°
              </span>
              <span>+{(currentFrame.offsetMs / 1000).toFixed(2)}s</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? '일시정지' : '재생'}
          </button>

          <button
            className={`icon-btn ${speed === 0.5 ? 'active' : ''}`}
            onClick={() => setSpeed(0.5)}
          >
            0.5x 슬로우
          </button>
          <button
            className={`icon-btn ${speed === 1 ? 'active' : ''}`}
            onClick={() => setSpeed(1)}
          >
            1.0x 정배속
          </button>

          <input
            type="range"
            min={0}
            max={Math.max(0, clip.length - 1)}
            value={frameIdx}
            onChange={(e) => {
              setPlaying(false);
              setFrameIdx(Number(e.target.value));
            }}
            style={{ flex: 1, minWidth: '140px' }}
          />
        </div>
      </div>
    </div>
  );
}
