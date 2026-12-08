import { useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Camera,
  Smartphone,
  Sliders,
} from 'lucide-react';
import benchmarkData from '../data/fieldBenchmarkResults.json';

interface FieldReadinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  calibratedRightDeg: number | null;
  calibratedLeftDeg: number | null;
  currentLiveElbowDeg: number;
  onCalibrateNow: () => void;
  onResetCalibration: () => void;
}

export function FieldReadinessModal({
  isOpen,
  onClose,
  calibratedRightDeg,
  calibratedLeftDeg,
  currentLiveElbowDeg,
  onCalibrateNow,
  onResetCalibration,
}: FieldReadinessModalProps) {
  const [tab, setTab] = useState<'CHECKLIST' | 'BENCHMARK' | 'DEPLOY'>('CHECKLIST');
  const [checks, setChecks] = useState<Record<string, boolean>>({
    angle: true,
    attire: true,
    framing: true,
    lighting: true,
  });

  if (!isOpen) return null;

  const toggleCheck = (key: string) => {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const checkedCount = Object.values(checks).filter(Boolean).length;
  const activeCal = calibratedRightDeg ?? calibratedLeftDeg;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-readiness-title"
    >
      <div className="report-dialog" style={{ maxWidth: '760px' }}>
        <div className="panel-header">
          <div>
            <h2 id="field-readiness-title" className="panel-title" style={{ fontSize: '1.12rem' }}>
              <ShieldCheck size={19} color="var(--signal-valid)" />
              실전 필드 환경 점검 &amp; 투명 성능 평가 공시 (Phase 4 · v1.0)
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              단일 카메라 한계 보완 체크리스트 및 2,460+ 트라이얼 실측 오차율 무보정 공개
            </p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
            닫기
          </button>
        </div>

        <div className="segmented-group" style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
          <button
            className={`segmented-btn ${tab === 'CHECKLIST' ? 'active' : ''}`}
            onClick={() => setTab('CHECKLIST')}
          >
            1. 촬영 환경 체크리스트 ({checkedCount}/4)
          </button>
          <button
            className={`segmented-btn ${tab === 'BENCHMARK' ? 'active' : ''}`}
            onClick={() => setTab('BENCHMARK')}
          >
            2. 투명 성능 평가 보고서 (&lt;1% KPI)
          </button>
          <button
            className={`segmented-btn ${tab === 'DEPLOY' ? 'active' : ''}`}
            onClick={() => setTab('DEPLOY')}
          >
            3. 정식 웹 · 스토어 배포 사양
          </button>
        </div>

        {tab === 'CHECKLIST' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-2)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>
                <Camera size={14} style={{ display: 'inline', marginRight: '5px', verticalAlign: '-2px' }} />
                실전 촬영 프리플라이트 가이드:
              </strong>{' '}
              단일 스마트폰/웹캠 환경에서 상용 목표(<strong>오차율 &lt; 1.00%</strong>)를 안정적으로 달성하려면 아래 4가지 촬영 수칙과 필요 시 사전 팔꿈치 보정을 확인하세요.
            </div>

            {[
              {
                key: 'angle',
                title: '카메라 사선 배치 (정면 대비 좌·우 10° ~ 15° 권장)',
                desc: '저크·롱사이클 Rack 자세에서 케틀벨과 전완이 가슴·어깨 랜드마크를 가리는 자기 가림(Self-Occlusion)을 방지합니다.',
              },
              {
                key: 'attire',
                title: '팔꿈치 및 무릎 관절이 드러나는 복장 착용 (IUKL/WKSF 공식 복장 기준)',
                desc: '헐렁한 긴소매·긴바지는 단일 카메라 랜드마크 추정에 심한 각도 오차 스파이크를 유발하여 노카운트 오판 원인이 됩니다.',
              },
              {
                key: 'framing',
                title: '발목(플랫폼 바닥면)부터 오버헤드 케틀벨 끝까지 전신 프레임 확보',
                desc: '발목 기준선으로 플랫폼 바닥 접촉(Stop)을 판별하고, 상단 손목 정지 속도로 220ms 픽세이션을 계측합니다.',
              },
              {
                key: 'lighting',
                title: '정면 역광(창문·강한 직사광) 회피 및 30fps 이상 확보',
                desc: '일반 실내조명 수준의 떨림은 내장 1€ Filter가 억제하지만, 강한 역광 실루엣 상태에서는 관절 신뢰도가 급락합니다.',
              },
            ].map((item) => (
              <label
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  padding: '0.7rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-2)',
                  border: checks[item.key]
                    ? '1px solid hsla(154, 68%, 50%, 0.45)'
                    : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={checks[item.key]}
                  onChange={() => toggleCheck(item.key)}
                  style={{ marginTop: '3px', accentColor: 'var(--signal-valid)' }}
                />
                <div style={{ fontSize: '0.8rem' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '2px', fontSize: '0.75rem' }}>
                    {item.desc}
                  </div>
                </div>
              </label>
            ))}

            <div
              className="tabular"
              style={{
                padding: '0.8rem 0.95rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-2)',
                border: '1px solid var(--border-strong)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.65rem',
              }}
            >
              <div style={{ fontSize: '0.8rem' }}>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sliders size={14} color="var(--signal-switch)" />
                  바닥 로우앵글 거치 / 해부학적 팔꿈치 미신전 사전 보정
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.74rem', marginTop: '2px' }}>
                  현재 적용 기준:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {activeCal !== null
                      ? `개인 보정 ${activeCal}° (허용 임계 ≥${Math.max(145, activeCal - 6)}°)`
                      : '국제 공인 표준 ≥165° (무보정)'}
                  </strong>{' '}
                  · 현재 실시간 계측 팔꿈치: <strong>{Math.round(currentLiveElbowDeg)}°</strong>
                </div>
              </div>
              <div className="btn-group">
                <button className="btn-secondary" onClick={onCalibrateNow}>
                  현재 각도({Math.round(currentLiveElbowDeg)}°)로 보정 등록
                </button>
                {activeCal !== null && (
                  <button className="btn-secondary" onClick={onResetCalibration}>
                    공인 165° 복원
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'BENCHMARK' && (
          <div className="tabular" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div className="report-summary-row">
              <div className="summary-stat">
                <span className="summary-stat-label">권장·보정 환경 카운팅 오차율</span>
                <span className="summary-stat-val" style={{ color: 'var(--signal-valid)' }}>
                  {benchmarkData.counting.overallInSpecErrorPct.toFixed(2)}%
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  {benchmarkData.counting.overallInSpecTotalReps -
                    benchmarkData.counting.overallInSpecErrorReps}
                  /{benchmarkData.counting.overallInSpecTotalReps}회 일치 (목표 &lt;1.00%)
                </span>
              </div>
              <div className="summary-stat">
                <span className="summary-stat-label">9종 파울·종료 분류 Macro F1</span>
                <span className="summary-stat-val" style={{ color: 'var(--signal-valid)' }}>
                  {benchmarkData.fouls.macroF1.toFixed(2)}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  {benchmarkData.fouls.totalFoulTrials}회 노이즈 트라이얼 (목표 ≥0.90)
                </span>
              </div>
              <div className="summary-stat">
                <span className="summary-stat-label">픽세이션→음성 콜 지연 (p95)</span>
                <span className="summary-stat-val" style={{ color: 'var(--signal-switch)' }}>
                  {benchmarkData.latency.estimatedEndToEndCallLatencyP95Ms}ms
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  FSM {benchmarkData.latency.fsmFilterP50Ms}ms/frame (목표 ≤300ms)
                </span>
              </div>
            </div>

            <div
              style={{
                maxHeight: '250px',
                overflowY: 'auto',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                <thead>
                  <tr
                    style={{
                      background: 'var(--bg-surface-3)',
                      textAlign: 'left',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th style={{ padding: '0.5rem 0.65rem' }}>테스트 환경 (각 종목 100회 × 3 = 300회)</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Jerk</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>LC</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Snatch</th>
                    <th style={{ padding: '0.5rem 0.65rem', textAlign: 'right' }}>실측 오차율</th>
                  </tr>
                </thead>
                <tbody>
                  {benchmarkData.counting.environments.map((env) => (
                    <tr
                      key={env.id}
                      style={{
                        borderTop: '1px solid var(--border-subtle)',
                        background: env.isOutOfSpecWarningCase
                          ? 'hsla(40, 65%, 15%, 0.35)'
                          : 'transparent',
                      }}
                    >
                      <td style={{ padding: '0.48rem 0.65rem' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{env.nameKo}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                          {env.conditionSummary}
                        </div>
                      </td>
                      <td style={{ padding: '0.48rem 0.4rem', fontFamily: 'var(--font-mono)' }}>
                        {env.perDiscipline.JERK.aiCount}/100
                      </td>
                      <td style={{ padding: '0.48rem 0.4rem', fontFamily: 'var(--font-mono)' }}>
                        {env.perDiscipline.LONG_CYCLE.aiCount}/100
                      </td>
                      <td style={{ padding: '0.48rem 0.4rem', fontFamily: 'var(--font-mono)' }}>
                        {env.perDiscipline.SNATCH.aiCount}/100
                      </td>
                      <td
                        style={{
                          padding: '0.48rem 0.65rem',
                          textAlign: 'right',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: env.meetsUnderOnePercentKpi
                            ? 'var(--signal-valid)'
                            : 'var(--signal-warning)',
                        }}
                      >
                        {env.meetsUnderOnePercentKpi ? (
                          <span>
                            <CheckCircle2
                              size={12}
                              style={{ display: 'inline', marginRight: '3px', verticalAlign: '-2px' }}
                            />
                            {env.aggregateErrorPct.toFixed(2)}%
                          </span>
                        ) : (
                          <span>
                            <AlertTriangle
                              size={12}
                              style={{ display: 'inline', marginRight: '3px', verticalAlign: '-2px' }}
                            />
                            {env.aggregateErrorPct.toFixed(2)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: 'hsla(42, 75%, 16%, 0.4)',
                border: '1px solid hsla(44, 90%, 50%, 0.35)',
                fontSize: '0.74rem',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--signal-warning)' }}>투명한 한계 공시 원칙 준수:</strong>{' '}
              해부학적 팔꿈치 미신전(~157°) 선수가 사전 보정을 생략하거나, 헐렁한 긴소매·심한 역광으로 관절 스파이크(σ=0.016, 14% 이탈)가 발생하는 권장 외 단일 카메라 조건에서는 실제 노카운트 오차율이 100%까지 치솟음을 숨김없이 공개합니다. 반드시 <strong>10°~15° 사선 거치·관절 노출 복장·팔꿈치 보정</strong>을 적용해 주세요.
            </div>
          </div>
        )}

        {tab === 'DEPLOY' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.8rem' }}>
            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface-2)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
                <Smartphone size={14} style={{ display: 'inline', marginRight: '5px', verticalAlign: '-2px' }} />
                100% 온디바이스 프라이버시 &amp; 오프라인 PWA 아키텍처 (v1.0.0)
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>
                MediaPipe 3D Pose Wasm/WebGPU 모델 및 심판 엔진이 기기 브라우저 내부에서만 실행되어 <strong>서버 GPU 비용 0원, 외부 카메라 영상 전송 0 Byte</strong>를 보장합니다. 최초 1회 접속 후 체육관 지하 등 오프라인(비행기 모드)에서도 동작합니다.
              </div>
            </div>

            <div className="telemetry-grid">
              <div className="metric-tile">
                <div className="metric-head">
                  <span>정식 웹 클라우드 배포</span>
                  <span style={{ color: 'var(--signal-valid)' }}>READY</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  <code>vercel.json</code> · <code>netlify.toml</code> · <code>Dockerfile</code> (Nginx 8080, Wasm MIME &amp; 1년 Immutable 캐시 헤더 탑재)
                </div>
              </div>
              <div className="metric-tile">
                <div className="metric-head">
                  <span>iOS / Android 스토어 확장</span>
                  <span style={{ color: 'var(--signal-switch)' }}>READY</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  <code>capacitor.config.ts</code> (<code>ai.girevoyjudge.app</code>) 구성 완료 — PWA 검증 후 즉시 네이티브 스토어 패키징 가능
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
