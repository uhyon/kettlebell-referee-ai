import { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Award, Download, Trash2, Play } from 'lucide-react';
import { clearWorkoutHistory, exportHistoryToCsv } from '../engine/workoutHistoryStore';
import type {
  BiathlonRecord,
  Discipline,
  FederationMode,
  JudgeProtocolEvent,
  RefereeSnapshot,
  WorkoutHistoryEntry,
} from '../types/referee';

interface PostSetReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: RefereeSnapshot;
  elapsedSec: number;
  federation: FederationMode;
  kettlebellKg: number;
  biathlon: BiathlonRecord;
  history: WorkoutHistoryEntry[];
  onClearHistory: () => void;
  onOpenReplay: (ev: JudgeProtocolEvent) => void;
  manualDefaultCount?: string;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const DISC_KO: Record<Discipline, string> = {
  JERK: '저크 (Jerk)',
  LONG_CYCLE: '롱사이클 (Long Cycle)',
  SNATCH: '스내치 (Snatch)',
};

export function PostSetReportModal({
  isOpen,
  onClose,
  snapshot,
  elapsedSec,
  federation,
  kettlebellKg,
  biathlon,
  history,
  onClearHistory,
  onOpenReplay,
  manualDefaultCount = '',
}: PostSetReportModalProps) {
  const [tab, setTab] = useState<'CURRENT' | 'HISTORY'>('CURRENT');
  const [manualCountInput, setManualCountInput] = useState<string>(manualDefaultCount);

  if (!isOpen) return null;

  const effectiveInput = manualCountInput !== '' ? manualCountInput : manualDefaultCount;
  const avgRpm = elapsedSec >= 5 ? (snapshot.validReps / (elapsedSec / 60)).toFixed(1) : '0.0';
  const manualCount = effectiveInput.trim() === '' ? null : Number(effectiveInput);
  const hasValidManual = manualCount !== null && !Number.isNaN(manualCount) && manualCount > 0;
  const errorPct = hasValidManual
    ? (Math.abs(snapshot.validReps - manualCount) / manualCount) * 100
    : null;
  const meetsStrictKpi = errorPct !== null && errorPct < 1.0;

  // Phase 3 Fatigue Analysis (First Half vs Second Half Lockout & Fixation Hold)
  const samples = snapshot.repMetrics;
  const half = Math.floor(samples.length / 2);
  const firstHalf = samples.slice(0, Math.max(1, half));
  const secondHalf = samples.slice(Math.max(1, half));
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const firstElbow = avg(firstHalf.map((s) => s.elbowDeg));
  const secondElbow = avg(secondHalf.map((s) => s.elbowDeg));
  const firstFix = avg(firstHalf.map((s) => s.fixationMs));
  const secondFix = avg(secondHalf.map((s) => s.fixationMs));

  const hasBiathlon = biathlon.jerkReps !== null || biathlon.snatchReps !== null;
  const biathlonVoid = biathlon.jerkReps === 0;
  const biathlonPoints = biathlonVoid
    ? 0
    : (biathlon.jerkReps ?? 0) * 1.0 + (biathlon.snatchReps ?? 0) * 0.5;

  const totalMinutes = Math.max(1, Math.ceil(Math.max(elapsedSec, 1) / 60));
  const minuteBuckets = Array.from({ length: Math.min(10, totalMinutes) }, (_, idx) => {
    const count = snapshot.events.filter(
      (e) => e.outcome === 'VALID' && Math.floor(e.elapsedSec / 60) === idx
    ).length;
    return { minute: idx + 1, count };
  });
  const maxBucket = Math.max(1, ...minuteBuckets.map((b) => b.count));

  const foulBookmarks = snapshot.events.filter((e) => e.outcome !== 'VALID' && e.replayClip);

  const handleDownloadCsv = () => {
    const csv = exportHistoryToCsv(history);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `girevoy_judge_history_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="report-dialog">
        <div className="panel-header">
          <div>
            <h2 id="report-modal-title" className="panel-title" style={{ fontSize: '1.15rem' }}>
              <Award size={19} color="var(--signal-valid)" />
              사후 분석 리포트 &amp; 누적 훈련 기록소 (Phase 3 PWA)
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {DISC_KO[snapshot.discipline]} · {federation} 공인 ({kettlebellKg}kg) · 수행 시간{' '}
              {formatSec(elapsedSec)}
            </p>
          </div>
          <button id="btn-close-report" className="icon-btn" onClick={onClose}>
            <X size={16} />
            닫기
          </button>
        </div>

        {/* Sub-Tabs: Current Set vs Workout History */}
        <div className="segmented-group" style={{ alignSelf: 'flex-start' }}>
          <button
            className={`segmented-btn ${tab === 'CURRENT' ? 'active' : ''}`}
            onClick={() => setTab('CURRENT')}
          >
            이번 세트 분석 · 파울 북마크 ({foulBookmarks.length})
          </button>
          <button
            className={`segmented-btn ${tab === 'HISTORY' ? 'active' : ''}`}
            onClick={() => setTab('HISTORY')}
          >
            누적 훈련 히스토리 ({history.length}건)
          </button>
        </div>

        {tab === 'CURRENT' ? (
          <>
            <div className="report-summary-row tabular">
              <div className="summary-stat">
                <span className="summary-stat-label">최종 인정 횟수 (Valid)</span>
                <span className="summary-stat-value" style={{ color: 'var(--signal-valid)' }}>
                  {snapshot.validReps}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  {snapshot.bellMode === 'DOUBLE'
                    ? '양손 2 KB'
                    : `R ${snapshot.rightHandReps} · L ${snapshot.leftHandReps}`}
                </span>
              </div>

              <div className="summary-stat">
                <span className="summary-stat-label">노카운트 (No-Count)</span>
                <span className="summary-stat-value" style={{ color: 'var(--signal-warning)' }}>
                  {snapshot.noCountReps}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  기술 결함 불인정
                </span>
              </div>

              <div className="summary-stat">
                <span className="summary-stat-label">누적 경고 (Yellow)</span>
                <span className="summary-stat-value" style={{ color: 'var(--signal-warning)' }}>
                  {snapshot.yellowCards}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  {snapshot.redCardStopped ? '레드카드 종료됨' : '레드카드 없음'}
                </span>
              </div>

              <div className="summary-stat">
                <span className="summary-stat-label">평균 페이스 (RPM)</span>
                <span className="summary-stat-value">{avgRpm}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  분당 유효 반복
                </span>
              </div>
            </div>

            {hasBiathlon && (
              <div className="fixation-meter tabular">
                <div className="fixation-row">
                  <strong>클래식 바이애슬론 합산 점수 (Jerk × 1.0 + Snatch × 0.5)</strong>
                  <span className="phase-pill" style={{ color: 'var(--signal-valid)' }}>
                    총 {biathlonPoints.toFixed(1)} 점
                  </span>
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  저크: {biathlon.jerkReps !== null ? `${biathlon.jerkReps}회` : '미등록'} · 스내치:{' '}
                  {biathlon.snatchReps !== null ? `${biathlon.snatchReps}회` : '미등록'}
                  {biathlonVoid && ' (※ 저크 0회 시 바이애슬론 총점 무효)'}
                </p>
              </div>
            )}

            {/* Fatigue Degradation Analysis */}
            {samples.length >= 2 && (
              <div className="fixation-meter tabular">
                <div className="fixation-row">
                  <strong>피로도 따른 동작 품질 변화 (전반부 vs 후반부)</strong>
                  <span className="panel-badge">총 {samples.length}회 표본</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span>
                    평균 팔꿈치 락아웃: 전반 <strong>{firstElbow.toFixed(1)}°</strong> → 후반{' '}
                    <strong>{secondElbow.toFixed(1)}°</strong>
                  </span>
                  <span>
                    픽세이션 도달 정지: 전반 <strong>{Math.round(firstFix)}ms</strong> → 후반{' '}
                    <strong>{Math.round(secondFix)}ms</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Minute-by-minute RPM Chart */}
            <div className="fixation-meter">
              <div className="fixation-row">
                <span style={{ fontWeight: 600 }}>분당 유효 카운트 추이 (RPM Distribution)</span>
                <span className="panel-badge tabular">1분 단위</span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${minuteBuckets.length}, minmax(0, 1fr))`,
                  gap: '0.5rem',
                  alignItems: 'end',
                  height: '76px',
                  paddingTop: '0.4rem',
                }}
              >
                {minuteBuckets.map((b) => (
                  <div
                    key={b.minute}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '3px',
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <span className="tabular" style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}>
                      {b.count}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '32px',
                        height: `${Math.max(6, (b.count / maxBucket) * 44)}px`,
                        background: 'var(--signal-valid)',
                        borderRadius: '4px 4px 2px 2px',
                        opacity: b.count > 0 ? 0.9 : 0.2,
                      }}
                    />
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{b.minute}m</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bookmarked Foul Replay Clips */}
            <div>
              <div className="field-label" style={{ marginBottom: '0.4rem' }}>
                오류 동작 자동 북마크 클립 ({foulBookmarks.length}건 — 클릭 시 0.5x 슬로우 복기)
              </div>
              <div className="protocol-list" style={{ maxHeight: '150px' }}>
                {foulBookmarks.length === 0 ? (
                  <div className="protocol-empty">발생한 노카운트·경고·강제종료 북마크가 없습니다.</div>
                ) : (
                  foulBookmarks.map((ev) => (
                    <div key={ev.id} className="protocol-item tabular">
                      <span className={`protocol-tag ${ev.outcome}`}>{ev.outcome}</span>
                      <div className="protocol-desc">
                        <span className="protocol-main">{ev.titleKo}</span>
                        <span className="protocol-sub">
                          {ev.ruleClause} · {formatSec(ev.elapsedSec)}
                        </span>
                      </div>
                      <button
                        className="icon-btn"
                        onClick={() => {
                          onClose();
                          onOpenReplay(ev);
                        }}
                      >
                        <Play size={13} />
                        리플레이
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* < 1% KPI Audit */}
            <div className="kpi-transparency-note">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.5rem',
                }}
              >
                <strong style={{ color: 'var(--text-primary)', fontSize: '0.84rem' }}>
                  상용 KPI 검증기 — 수작업 심판 계수 대비 오차율 (목표: &lt; 1.00%)
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <label htmlFor="input-manual-judge-count" style={{ fontSize: '0.76rem' }}>
                    실제 수작업 계수:
                  </label>
                  <input
                    id="input-manual-judge-count"
                    type="number"
                    min={1}
                    placeholder="예: 100"
                    value={effectiveInput}
                    onChange={(e) => setManualCountInput(e.target.value)}
                    style={{
                      width: '84px',
                      padding: '0.28rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-surface-1)',
                      border: '1px solid var(--border-strong)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.8rem',
                    }}
                  />
                </div>
              </div>

              {errorPct !== null ? (
                <div
                  className="tabular"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.68rem',
                    borderRadius: '6px',
                    background: meetsStrictKpi ? 'var(--signal-valid-soft)' : 'var(--signal-stop-soft)',
                    color: meetsStrictKpi ? 'var(--signal-valid)' : 'var(--signal-stop)',
                    fontWeight: 600,
                  }}
                >
                  {meetsStrictKpi ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  <span>
                    AI 계수 {snapshot.validReps}회 vs 수작업 {manualCount}회 → 오차율{' '}
                    <strong>{errorPct.toFixed(2)}%</strong> (
                    {meetsStrictKpi
                      ? '상용 목표 < 1% 충족 PASS'
                      : '목표 < 1% 미달 FAIL — 투명 공개 원칙에 따라 미달 표기'}
                    )
                  </span>
                </div>
              ) : (
                <p>
                  기획서 8.1절 원칙에 따라 실제 수작업 계수값을 입력하면 AI 판정 오차율을 무보정 산출합니다.
                </p>
              )}
            </div>
          </>
        ) : (
          /* Workout History Tab */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                브라우저 로컬 저장소에 자동 보존된 최근 세트 기록입니다.
              </span>
              <div className="btn-group">
                {history.length > 0 && (
                  <>
                    <button className="icon-btn" onClick={handleDownloadCsv}>
                      <Download size={14} />
                      CSV 내보내기
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => {
                        clearWorkoutHistory();
                        onClearHistory();
                      }}
                    >
                      <Trash2 size={14} />
                      전체 삭제
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="protocol-list" style={{ maxHeight: '320px' }}>
              {history.length === 0 ? (
                <div className="protocol-empty">아직 저장된 세트 완료 기록이 없습니다.</div>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="protocol-item tabular">
                    <span className={`protocol-tag ${item.redCardStopped ? 'STOP' : 'VALID'}`}>
                      {item.discipline}
                    </span>
                    <div className="protocol-desc">
                      <span className="protocol-main">
                        인정 {item.validReps}회 · 노카운트 {item.noCountReps} · 경고 {item.yellowCards}{' '}
                        ({item.avgRpm.toFixed(1)} RPM)
                      </span>
                      <span className="protocol-sub">
                        {item.federation} · {item.kettlebellKg}kg ({item.bellMode === 'DOUBLE' ? '2KB' : '1KB'}) · 평균 팔꿈치{' '}
                        {item.avgElbowDeg.toFixed(1)}° · {item.dateIso.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                    <span className="protocol-time">{formatSec(item.elapsedSec)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
