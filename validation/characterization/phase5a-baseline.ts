import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KettlebellRefereeEngine } from '../../src/engine/kettlebellRefereeEngine.ts';
import { ScalarOneEuroFilter } from '../../src/engine/oneEuroFilter.ts';
import { SyntheticKettlebellSimulator } from '../../src/engine/syntheticSimulator.ts';
import type { Discipline, FederationMode, PosePoint, SetConfiguration } from '../../src/types/referee.ts';

// Phase 5-A 기준 커밋 9ff87e406da68b29ff10551c2c769a0afaf12011의 관찰값을 보존한다.
// 단언은 알려진 결함의 재현 여부를 나타낸다. 개선 모델의 적합성 기준은 별도로 정의한다.
// node --experimental-strip-types --test validation/characterization/phase5a-baseline.ts

const frameIntervalSec = 1 / 60;
const frameIntervalMs = frameIntervalSec * 1000;

function makeConfig(discipline: Discipline, federation: FederationMode = 'IUKL'): SetConfiguration {
  return {
    discipline,
    federation,
    bellMode: discipline === 'SNATCH' ? 'SINGLE' : 'DOUBLE',
    trainingMode: 'STRICT_COMPETITION',
    durationSec: 600,
    kettlebellKg: 24,
    allowUnlimitedHandSwitch: false,
    calibratedRightElbowDeg: null,
    calibratedLeftElbowDeg: null,
    voiceEnabled: false,
  };
}

function snatchOverheadPose(): PosePoint[] {
  const simulator = new SyntheticKettlebellSimulator();
  simulator.configure('SNATCH', 'SINGLE');
  let landmarks = simulator.step(frameIntervalSec, true).landmarks;
  for (let frame = 1; frame < 125; frame++) {
    landmarks = simulator.step(frameIntervalSec, true).landmarks;
  }
  assert.ok(landmarks[16].y < landmarks[12].y, '오른쪽 손목이 오른쪽 어깨보다 높아야 한다');
  return landmarks;
}

function observeStaticOverhead(landmarks: PosePoint[], intervalSec = frameIntervalSec) {
  const engine = new KettlebellRefereeEngine(makeConfig('SNATCH'));
  const validFrames: number[] = [];
  let fixationMs = 0;

  for (let frame = 0; frame < 60; frame++) {
    const elapsedSec = frame * intervalSec;
    const timestampMs = 1000 + frame * (intervalSec * 1000);
    const event = engine.processFrame(landmarks, timestampMs, elapsedSec, true);
    if (event?.outcome === 'VALID') {
      validFrames.push(frame + 1);
      fixationMs = engine.getSnapshot().telemetry.fixationHeldMs;
    }
  }

  const { validReps, telemetry } = engine.getSnapshot();
  return {
    validFrames,
    fixationMs: Number(fixationMs.toFixed(2)),
    validReps,
    elbowDeg: Number(telemetry.workingElbowDeg.toFixed(2)),
  };
}

test('TIME-001 동일 타임스탬프 입력을 고정 시간으로 적산한다', (context) => {
  const actual = observeStaticOverhead(snatchOverheadPose(), 0);
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, { validFrames: [27], fixationMs: 224.67, validReps: 1, elbowDeg: 177.88 });
});

test('FSM-001 스내치 상단 자세를 선행 동작 없이 인정한다', (context) => {
  const actual = observeStaticOverhead(snatchOverheadPose());
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, { validFrames: [14], fixationMs: 233.34, validReps: 1, elbowDeg: 177.88 });
});

test('FSM-001 롱사이클의 랙과 상단 자세를 백스윙과 클린 없이 인정한다', (context) => {
  const simulator = new SyntheticKettlebellSimulator();
  simulator.configure('JERK', 'DOUBLE');
  const rack = simulator.step(frameIntervalSec, false).landmarks;
  let overhead = simulator.step(frameIntervalSec, true).landmarks;
  for (let frame = 1; frame < 111; frame++) {
    overhead = simulator.step(frameIntervalSec, true).landmarks;
  }

  const engine = new KettlebellRefereeEngine(makeConfig('LONG_CYCLE'));
  for (let frame = 0; frame < 140; frame++) {
    const landmarks = frame < 70 ? rack : overhead;
    engine.processFrame(landmarks, 1000 + frame * frameIntervalMs, frame * frameIntervalSec, true);
  }

  const { validReps, events } = engine.getSnapshot();
  const outcomes = events.map((event) => event.outcome);
  context.diagnostic(JSON.stringify({ validReps, outcomes }));
  assert.equal(validReps, 1);
  assert.deepEqual(outcomes, ['VALID']);
});

test('FSM-002 IUKL 강제 전환 뒤 기존 손을 인정한다', (context) => {
  const simulator = new SyntheticKettlebellSimulator();
  simulator.configure('SNATCH', 'SINGLE');
  simulator.enqueueScenario('SHOULDER_TOUCH');
  const iukl = new KettlebellRefereeEngine(makeConfig('SNATCH'));
  // 원본과 같은 지점까지 프레임을 제공하는 WKSF strict STOP 대조군.
  const wksf = new KettlebellRefereeEngine(makeConfig('SNATCH', 'WKSF'));
  for (let frame = 0; frame < 120; frame++) {
    const { landmarks } = simulator.step(frameIntervalSec, true);
    const timestampMs = 1000 + frame * frameIntervalMs;
    const elapsedSec = frame * frameIntervalSec;
    wksf.processFrame(landmarks, timestampMs, elapsedSec, true);
    iukl.processFrame(landmarks, timestampMs, elapsedSec, true);
    if (wksf.getSnapshot().redCardStopped) break;
  }
  const iuklSwitch = iukl.getSnapshot();
  const wksfStop = wksf.getSnapshot();
  assert.equal(iuklSwitch.latestEvent?.outcome, 'SWITCH');
  assert.equal(iuklSwitch.latestEvent.foulType, 'SHOULDER_CONTACT');
  assert.equal(iuklSwitch.latestEvent.hand, 'RIGHT');
  assert.equal(wksfStop.latestEvent?.outcome, 'STOP');
  assert.equal(wksfStop.latestEvent.foulType, 'SHOULDER_CONTACT');

  const overhead = snatchOverheadPose();
  for (let frame = 0; frame < 90; frame++) {
    const timestampMs = 4000 + frame * frameIntervalMs;
    const elapsedSec = 3 + frame * frameIntervalSec;
    wksf.processFrame(overhead, timestampMs, elapsedSec, true);
    iukl.processFrame(overhead, timestampMs, elapsedSec, true);
  }
  const iuklAfter = iukl.getSnapshot();
  const actual = {
    iuklAddedRightReps: iuklAfter.rightHandReps - iuklSwitch.rightHandReps,
    iuklLatestOutcome: iuklAfter.latestEvent?.outcome,
    iuklLatestHand: iuklAfter.latestEvent?.hand,
    wksfAddedReps: wksf.getSnapshot().validReps - wksfStop.validReps,
  };
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, {
    iuklAddedRightReps: 1, iuklLatestOutcome: 'VALID', iuklLatestHand: 'RIGHT', wksfAddedReps: 0,
  });
});

test('CV-001 모든 관절의 visibility가 0이어도 인정한다', (context) => {
  const hidden = snatchOverheadPose().map((point) => ({ ...point, visibility: 0 }));
  const actual = observeStaticOverhead(hidden);
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, { validFrames: [14], fixationMs: 233.34, validReps: 1, elbowDeg: 177.88 });
});

test('MATH-002 퇴화한 팔꿈치 벡터를 180도로 취급하여 인정한다', (context) => {
  const degenerate = snatchOverheadPose();
  degenerate[14] = { ...degenerate[12] };
  const actual = observeStaticOverhead(degenerate);
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, { validFrames: [14], fixationMs: 233.34, validReps: 1, elbowDeg: 180 });
});

test('FILTER-001 NaN이 다음 유한 표본에 전파되고 reset 후 회복한다', (context) => {
  const filter = new ScalarOneEuroFilter(1.45, 0.055);
  const first = filter.filter(0.4, 1);
  const invalid = filter.filter(NaN, 1.02);
  const next = filter.filter(0.4, 1.04);
  filter.reset();
  const afterReset = filter.filter(0.4, 1.06);
  const actual = [first, invalid, next, afterReset];
  context.diagnostic(actual.map(String).join(' → '));
  assert.deepEqual(actual, [0.4, NaN, NaN, 0.4]);
});

test('RULE-002 WKSF 롱사이클 랙 생략에 경고를 기록하고 인정 횟수를 유지한다', (context) => {
  const simulator = new SyntheticKettlebellSimulator();
  simulator.configure('LONG_CYCLE', 'DOUBLE');
  simulator.enqueueScenario('SKIPPED_RACK_DESCENT');
  const engine = new KettlebellRefereeEngine(makeConfig('LONG_CYCLE', 'WKSF'));
  for (let frame = 0; frame < 259; frame++) {
    const { landmarks } = simulator.step(frameIntervalSec, true);
    engine.processFrame(landmarks, 1000 + frame * frameIntervalMs, frame * frameIntervalSec, true);
  }

  const { validReps, noCountReps, yellowCards, events } = engine.getSnapshot();
  const protocol = events.map(({ outcome, foulType, repCountAfter }) => ({ outcome, foulType, repCountAfter }));
  const actual = { validReps, noCountReps, yellowCards, protocol };
  context.diagnostic(JSON.stringify(actual));
  assert.deepEqual(actual, {
    validReps: 1,
    noCountReps: 0,
    yellowCards: 1,
    protocol: [
      { outcome: 'WARNING', foulType: 'SKIPPED_RACK_DESCENT', repCountAfter: 1 },
      { outcome: 'VALID', foulType: undefined, repCountAfter: 1 },
    ],
  });
});
