import type { Discipline, FrameTelemetry, PosePoint } from '../types/referee.ts';

const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [23, 25],
  [25, 27],
  [27, 31],
  [24, 26],
  [26, 28],
  [28, 32],
];

function getKettlebellColor(kg: number): string {
  if (kg <= 8) return '#e85d99';
  if (kg <= 12) return '#3385ff';
  if (kg <= 16) return '#fab005';
  if (kg <= 20) return '#845ef7';
  if (kg <= 24) return '#23bc7d';
  if (kg <= 28) return '#f76707';
  return '#eb3b4a';
}

export function renderRefereeStage(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  landmarks: PosePoint[] | null;
  telemetry: FrameTelemetry;
  discipline: Discipline;
  mirrored: boolean;
  isSimulator: boolean;
  kettlebells?: Array<{ x: number; y: number }>;
  kettlebellKg: number;
  redCardStopped: boolean;
}): void {
  const {
    ctx,
    width,
    height,
    landmarks,
    telemetry,
    discipline,
    mirrored,
    isSimulator,
    kettlebells,
    kettlebellKg,
    redCardStopped,
  } = params;

  ctx.clearRect(0, 0, width, height);

  if (isSimulator) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0c1014');
    grad.addColorStop(0.78, '#10161c');
    grad.addColorStop(1, '#161e26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (!landmarks || landmarks.length < 29) return;

  const mapX = (x: number) => (mirrored ? (1 - x) * width : x * width);
  const mapY = (y: number) => y * height;

  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lHip = landmarks[23];
  const rHip = landmarks[24];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];

  const floorY = Math.max(lAnkle.y, rAnkle.y) * height + 10;
  const shoulderY = ((lShoulder.y + rShoulder.y) / 2) * height;
  const hipY = ((lHip.y + rHip.y) / 2) * height;
  const torsoPx = Math.max(40, Math.abs(hipY - shoulderY));
  const lockoutGuideY = shoulderY - torsoPx * 0.7;

  ctx.save();
  // 1. Virtual Platform Line
  ctx.strokeStyle = redCardStopped ? 'rgba(235, 59, 74, 0.65)' : 'rgba(210, 222, 232, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.18, floorY);
  ctx.lineTo(width * 0.82, floorY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(210, 222, 232, 0.45)';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('VIRTUAL PLATFORM · 1.5m × 1.5m', width * 0.18 + 4, floorY + 15);

  // 2. Overhead Fixation Zone Line
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle =
    telemetry.phase === 'FIXATED'
      ? 'rgba(35, 188, 125, 0.58)'
      : 'rgba(180, 200, 215, 0.18)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(width * 0.22, lockoutGuideY);
  ctx.lineTo(width * 0.78, lockoutGuideY);
  ctx.stroke();
  ctx.fillStyle =
    telemetry.phase === 'FIXATED'
      ? 'rgba(35, 188, 125, 0.85)'
      : 'rgba(180, 200, 215, 0.4)';
  ctx.fillText('OVERHEAD FIXATION ZONE', width * 0.22 + 4, lockoutGuideY - 6);

  // 3. Belt Cut-off Line in JERK (dropping below triggers STOP!)
  if (discipline === 'JERK') {
    const beltLineY = shoulderY + torsoPx * 0.92;
    ctx.strokeStyle = 'rgba(250, 176, 5, 0.24)';
    ctx.beginPath();
    ctx.moveTo(width * 0.28, beltLineY);
    ctx.lineTo(width * 0.72, beltLineY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 176, 5, 0.52)';
    ctx.fillText('JERK BELT LIMIT', width * 0.28 + 4, beltLineY - 5);
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 4. Skeleton Bones
  const workingIndices =
    telemetry.activeHand === 'BOTH'
      ? new Set([11, 12, 13, 14, 15, 16])
      : telemetry.activeHand === 'RIGHT'
        ? new Set([12, 14, 16])
        : new Set([11, 13, 15]);

  const primaryColor = redCardStopped
    ? '#eb3b4a'
    : telemetry.phase === 'FIXATED'
      ? '#23bc7d'
      : telemetry.phase === 'RACK_FIXATED'
        ? '#38d9a9'
        : telemetry.phase === 'OVERHEAD_EVAL'
          ? '#fab005'
          : '#dce4ec';

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [i, j] of POSE_CONNECTIONS) {
    const a = landmarks[i];
    const b = landmarks[j];
    if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) continue;
    const isWork = workingIndices.has(i) && workingIndices.has(j);
    ctx.strokeStyle = isWork ? primaryColor : 'rgba(215, 225, 235, 0.5)';
    ctx.lineWidth = isWork ? 4.5 : 2.8;
    ctx.beginPath();
    ctx.moveTo(mapX(a.x), mapY(a.y));
    ctx.lineTo(mapX(b.x), mapY(b.y));
    ctx.stroke();
  }

  const nose = landmarks[0];
  if (isSimulator && nose) {
    ctx.beginPath();
    ctx.arc(mapX(nose.x), mapY(nose.y), torsoPx * 0.16, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220, 228, 236, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  for (const idx of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const pt = landmarks[idx];
    if ((pt.visibility ?? 1) < 0.35) continue;
    const isWork = workingIndices.has(idx);
    ctx.beginPath();
    ctx.arc(mapX(pt.x), mapY(pt.y), isWork ? 5.2 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle = isWork ? primaryColor : '#e9eef2';
    ctx.fill();
  }

  // 5. Render Single or Double Competition Kettlebells
  if (isSimulator && kettlebells && kettlebells.length > 0) {
    const radius = Math.max(12, torsoPx * 0.132);
    for (const kb of kettlebells) {
      const kbX = mapX(kb.x);
      const kbY = mapY(kb.y);

      ctx.strokeStyle = '#cfd8e0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(kbX, kbY - radius * 0.72, radius * 0.5, Math.PI, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(kbX, kbY, radius, 0, Math.PI * 2);
      ctx.fillStyle = getKettlebellColor(kettlebellKg);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0b0e11';
      ctx.stroke();

      ctx.fillStyle = '#0b0e11';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${kettlebellKg}`, kbX, kbY + 3.5);
      ctx.textAlign = 'start';
    }
  }
}
