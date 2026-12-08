import type { Discipline, FederationMode, RuleProfile } from '../types/referee.ts';

export const RULE_PROFILES: Record<FederationMode, RuleProfile> = {
  IUKL: {
    id: 'IUKL',
    name: 'IUKL 공식 규정 (기본 표준)',
    badgeText: 'DEFAULT · IUKL',
    minFixationMs: 220,
    minRackFixationMs: 140,
    minElbowLockoutDeg: 166,
    minKneeLockoutDeg: 165,
    maxTorsoLeanDeg: 13,
    maxFixationWristSpeed: 0.48,
    maxFreeHandFixationSpeed: 0.72,
    warningLimitForStop: 5,
    snatchFirstHandShoulderAction: 'SWITCH_COMMAND',
    doubleSwingPolicy: 'WARN_THEN_STOP',
    allowPlatformGrazeDuringSwing: false,
  },
  WKSF: {
    id: 'WKSF',
    name: 'WKSF 공식 규정',
    badgeText: 'WKSF 2023–2027',
    minFixationMs: 220,
    minRackFixationMs: 140,
    minElbowLockoutDeg: 166,
    minKneeLockoutDeg: 165,
    maxTorsoLeanDeg: 13,
    maxFixationWristSpeed: 0.48,
    maxFreeHandFixationSpeed: 0.72,
    warningLimitForStop: 5,
    snatchFirstHandShoulderAction: 'STOP_SET',
    doubleSwingPolicy: 'ALLOW_AFTER_SWITCH_ONLY',
    allowPlatformGrazeDuringSwing: true,
  },
};

export function getDisciplineRuleSummary(
  federation: FederationMode,
  discipline: Discipline
): Array<{ label: string; value: string }> {
  if (discipline === 'JERK') {
    if (federation === 'IUKL') {
      return [
        { label: 'Rack 시작 정지 (§6.8)', value: '가슴 거치·팔 밀착·무릎 신전 필수' },
        { label: '노카운트 사유 (§6.11)', value: '프레스 아웃 · 첫 딥 팔 분리 · 정지 누락' },
        { label: '하강 어깨 머무름 (§6.12)', value: '옐로카드 경고 부여' },
        { label: '강제 종료 Stop! (§6.10)', value: '어깨 관절 거치 휴식 · 벨트선 아래 추락' },
      ];
    }
    return [
      { label: 'Rack 기술 정지 (§11.9)', value: '누락 시 즉시 "Do Not Count"' },
      { label: '양손 대칭성 (§11.11)', value: '좌우 교대·비동시 거상 시 노카운트' },
      { label: '강제 종료 Stop! (§11.10)', value: '어깨 관절 거치 · 벨트선 아래 추락' },
      { label: '플랫폼 규정 (§11.7)', value: '플랫폼 이탈 또는 바닥 접촉 시 Stop!' },
    ];
  }

  if (discipline === 'LONG_CYCLE') {
    if (federation === 'IUKL') {
      return [
        { label: '전체 순환 (§6.13–14)', value: 'Clean → Rack 정지 → Jerk → Rack 경유 → Swing' },
        { label: '더블 스윙 (§6.15)', value: '1회 경고(옐로카드) · 재발/3회 시 Stop!' },
        { label: '다리 지지 휴식 (§6.16)', value: '하강 중 허벅지에 얹으면 즉시 "Stop!"' },
        { label: '바닥 접촉 (§6.13)', value: '케틀벨 바닥 접촉 즉시 "Stop!"' },
      ];
    }
    return [
      { label: '클린 & 저크 (§11.12)', value: '무릎 뒤 백스윙 1회 → Rack 정지 → Jerk 고정' },
      { label: '추가 스윙 (§11.12)', value: '원암 손 전환 시 외 추가 스윙 즉시 "Stop!"' },
      { label: 'Rack 생략 하강', value: '상단에서 Rack 정지 없이 스윙 직행 시 노카운트' },
      { label: '바닥·다리 접촉', value: '바닥 접촉 또는 허벅지 지지 시 즉시 "Stop!"' },
    ];
  }

  // SNATCH
  if (federation === 'IUKL') {
    return [
      { label: '첫 손 어깨 거치 (§6.19)', value: '"Switch!" 구령 후 손 전환 진행' },
      { label: '둘째 손 어깨 거치 (§6.20)', value: '즉시 "Stop!" (레드카드)' },
      { label: '더블 스윙 (§6.22)', value: '1회 경고(옐로카드) · 재발/3회 시 Stop!' },
      { label: '바닥 접촉 (§6.20)', value: '접촉 즉시 "Stop!" (세트 종료)' },
    ];
  }
  return [
    { label: '어깨 거치 (§11.15)', value: '첫 손이어도 즉시 "Stop!" (세트 종료)' },
    { label: '추가 스윙 (§11.15)', value: '손 바꿈 직후 1회만 허용 · 그 외 즉시 Stop!' },
    { label: '자유 손 접촉 (§11.16)', value: '신체·케틀벨 접촉 시 "Do Not Count"' },
    { label: '바닥 스침 (§11.15)', value: '스윙 중 스침 허용 · 내려놓으면 Stop!' },
  ];
}
