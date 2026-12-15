# Phase 5-A 기준 재현성

## 기준과 실행 환경

| 항목 | 관측값 |
| --- | --- |
| 원격 기준 | `git ls-remote origin refs/heads/main`과 `git fetch origin main`으로 확인한 `9ff87e406da68b29ff10551c2c769a0afaf12011`. 기준 트리에 루트 `AGENTS.md`가 있으며 하위 `AGENTS.md`는 없다. |
| 브랜치 | 기존 `work` 체크아웃은 깨끗했고 `c7467c6`에서 한 커밋 앞선 원격 기준으로 `research/phase-5a-architecture-audit`를 만들었다. 브랜치 생성 직후 작업 트리는 깨끗했다. |
| 호스트 | Codex Cloud, Debian GNU/Linux 13.7 (trixie), Linux 6.18.64 x86-64, 논리 CPU 3개, Intel Xeon Platinum 8573C. |
| 실행기 | Node.js `v24.22.3`, npm `11.19.1`, V8 `13.6.233.17-node.63`. Linux x64의 Node CLI로 측정했다. |
| 설치본 | `@mediapipe/tasks-vision 1.2.3`, `react 19.3.1`, `react-dom 19.3.1`, `lucide-react 1.86.0`, `vite 8.4.1`, `@vitejs/plugin-react 6.3.0`, `typescript 7.0.2`, `oxlint 1.96.0`, `@types/node 26.6.11`, `@types/react 19.3.3`, `@types/react-dom 19.3.0`. `npm ls --depth=0` 확인값. |
| 잠금 파일 | `package-lock.json` SHA-256 `e60174bda4db3ed8c6c30cbf8150f245e40b0f30ca2f11d6f873fc98e15aa93a`. |

## 모델·실행 자산

두 `.task` 파일을 `unzip -l`로 열어 각각 `pose_detector.tflite` 및 `pose_landmarks_detector.tflite`를 확인했다. `float16/1`은 준비 스크립트에 명시된 배포 경로다. 빌드 시 기존 모델 파일을 사용했으므로 원격 배포본과 바이트를 대조하지 않았다. 4개의 Wasm/JS 파일 SHA-256은 기준 저장소, 설치 패키지, 실행 사본에서 서로 같았다. [scripts/setupAssets.mjs:9–36](../../scripts/setupAssets.mjs#L9-L36) · [73–84](../../scripts/setupAssets.mjs#L73-L84)

| 추적 파일 | 바이트 | SHA-256 |
| --- | ---: | --- |
| `public/models/pose_landmarker_full.task` | 9,398,198 | `5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1` |
| `public/models/pose_landmarker_lite.task` | 5,777,746 | `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a` |
| `public/wasm/vision_wasm_internal.js` | 336,624 | `2aa5fd3fdd3d8208cd7587df0bb19fb6925c4ea16a76dd025aedc1f64d6a6309` |
| `public/wasm/vision_wasm_internal.wasm` | 14,665,716 | `225bc06c0f51a9cf31fea0e9e0b0243e9e01fb5ef332cc1a7fa6656dbdfdaabf` |
| `public/wasm/vision_wasm_module_internal.js` | 336,662 | `d29996249490361715c769c6a49b43ad47e6ac9a28a8e8bce8d02b238e897851` |
| `public/wasm/vision_wasm_module_internal.wasm` | 14,665,738 | `a269e84b12aefc93c9d6a4d62b01f41e5434a9fa941533bb8e75b1e3d1669e46` |

## 실행 명령과 결과

기준 커밋을 임시 디렉터리로 풀고 기존 `node_modules`를 복사해 실행했다. 두 번째 기준 빌드에서는 임시 사본의 TypeScript 빌드 정보만 제거하고 추적 JSON의 기준 내용을 임시 사본에 복원한 뒤 빌드했다. 같은 의존성 설치본이 있는 저장소에서 다음 순서로 재현할 수 있다. 새 설치 환경에서는 임시 디렉터리에서 잠금 파일로 의존성을 준비한다. [package.json:6–12](../../package.json#L6-L12) · [tsconfig.app.json:2–9](../../tsconfig.app.json#L2-L9) · [tsconfig.node.json:2–7](../../tsconfig.node.json#L2-L7) · [scripts/runFieldBenchmark.ts:551–566](../../scripts/runFieldBenchmark.ts#L551-L566)

```bash
audit_dir=$(mktemp -d /tmp/girevoy-phase5a.XXXXXX)
base_sha=9ff87e406da68b29ff10551c2c769a0afaf12011
git archive "$base_sha" | tar -x -C "$audit_dir"
cp -a node_modules "$audit_dir/"
cd "$audit_dir"
if [ -d node_modules/.tmp ]; then
  find node_modules/.tmp -maxdepth 1 -name '*.tsbuildinfo' -delete
fi
npm run lint
npm run build
npm run benchmark
npm run benchmark
```

| 검사 | 종료 코드 | 실제 결과 |
| --- | ---: | --- |
| `npm run lint` | 0 | Oxlint 완료, 진단 출력 없음. 린터는 설정상 Wasm과 dist를 제외한다. [.oxlintrc.json:1–8](../../.oxlintrc.json#L1-L8) |
| `npm run build` | 0 | 자산 준비, TypeScript 빌드, Vite 빌드 완료. 2,214개 모듈 변환, 초기 Vite 출력 479 ms, 기준 JSON 복원 및 TS 캐시 제거 후 440 ms. 두 기준 빌드의 JS/CSS 번들 파일명이 일치했다. |
| `npm run benchmark` 1차 | 0 | UTC `2026-12-15T18:22:33.742Z`. 권장 합성 2,100/2,100, 총횟수 오차 0%. 경계 2조건 각각 0/300, 오차 100%. 9개 클래스 × 40회, Macro F1 1.000. 필터+엔진 p50/p99 0.0057/0.0356 ms, 추정 콜 지연 p95 57.3 ms. |
| `npm run benchmark` 2차 | 0 | UTC `2026-12-15T18:24:44.158Z`. 횟수·반칙 JSON 전체가 추적본과 일치했다. 필터+엔진 p50/p99 0.0055/0.0477 ms, 추정 콜 지연 p95 57.5 ms. 두 실행 모두 엔진 프레임 3,720개를 계측했다. |

| 계수 조건 | 변형 | AI/목표 합계 |
| --- | --- | ---: |
| 표준 정면 | 60 Hz, yaw/pitch 0°, σ 0.002 | 300/300 |
| 사선 | 60 Hz, yaw +15°, σ 0.0025 | 300/300 |
| 짧은 팔 | 60 Hz, 0.88배, yaw +10°, σ 0.002 | 300/300 |
| 긴 팔 | 60 Hz, 1.12배, yaw −10°, σ 0.002 | 300/300 |
| 30 Hz 잡음 | yaw +10°, σ 0.0055 | 300/300 |
| 로우앵글 보정 | 30 Hz, pitch +22°, yaw +10°, σ 0.003, 저장된 보정각 저크/LC/스내치 162°/163°/151° | 300/300 |
| 팔꿈치 굽힘 보정 | 60 Hz, yaw +10°, σ 0.002, 저장된 보정각 153°/155°/139° | 300/300 |
| 팔꿈치 굽힘 무보정 | 위 합성 변형에 보정 없음, 권장 합계 제외 | 0/300 |
| 가림 모사 | 30 Hz, pitch +18°, σ 0.016, 지정 관절별 14% 스파이크, 권장 합계 제외 | 0/300 |

각 조건에서 세 종목에 100회씩 의도된 반복을 주었다. 권장 조건의 종목별 노카운트는 모두 0, 경계 조건은 두 환경의 각 종목에서 100이었다. 반칙 9개 클래스는 각각 TP 20, FP 0, FN 0이었다. 지연은 합성 엔진 시간과 코드 상수 기반 p95다. 난수 시드는 환경 `20261206 + envIdx*97`, 반칙 `99112233`, 보정 `4242`다. 동일 환경 시드는 세 종목이 순차적으로 소비한다. [scripts/runFieldBenchmark.ts:167–257](../../scripts/runFieldBenchmark.ts#L167-L257) · [260–339](../../scripts/runFieldBenchmark.ts#L260-L339) · [363–489](../../scripts/runFieldBenchmark.ts#L363-L489) · [492–547](../../scripts/runFieldBenchmark.ts#L492-L547)

| JSON | SHA-256 |
| --- | --- |
| 추적본 `src/data/fieldBenchmarkResults.json` | `1196e8f3d573f07fd7e97ac11cbf66a7a9108d0fe5117ee8019674e356edd152` |
| 임시 재실행 1차 | `7084bc9f6d1bf77a12368a6424fe130c2565d252ea910d6155450226b5e7d295` |
| 임시 재실행 2차 | `50404b536a07210a1b079e9565efc51c89d6f838866bb36dd63709b19acf0526` |

추적본의 Node·브라우저·기기 메타데이터는 JSON에 없다. 기준 저장소의 JSON Git blob은 `357f319284012974ffaac0cbce14ef7ae16482b4`이며 감사 이후 SHA-256과 Git diff를 확인했다. 시각과 지연 값은 재실행마다 달라졌고 추적본의 카운팅·반칙 수치는 재현됐다. [src/data/fieldBenchmarkResults.json:1–9](../../src/data/fieldBenchmarkResults.json#L1-L9) · [417–425](../../src/data/fieldBenchmarkResults.json#L417-L425) · [scripts/runFieldBenchmark.ts:551–566](../../scripts/runFieldBenchmark.ts#L551-L566)

### Task 005 기준 집계 확인

기준 벤치마크 JSON을 읽어 계수 절대 오차 합계와 반칙 표본 수를 다시 계산했다. 9개 환경은 각각 합성 목표 300회를 동일하게 가중한다. 경계 2개 환경의 절대 오차가 각각 300회이므로 전체 환경의 총횟수 오차율은 `600/2,700 × 100 = 22.22%`다. 추적 JSON의 권장 조건 집계는 기존 7개 환경 기준이다. [src/data/fieldBenchmarkResults.json:4–9](../../src/data/fieldBenchmarkResults.json#L4-L9) · [242–314](../../src/data/fieldBenchmarkResults.json#L242-L314) · [scripts/runFieldBenchmark.ts:297–339](../../scripts/runFieldBenchmark.ts#L297-L339)

| 계수 집계 | 인정/목표 | 종목·환경별 절대 오차 합계 | 오차율 |
| --- | ---: | ---: | ---: |
| 권장 7개 환경 | 2,100/2,100 | 0 | 0.00% |
| 동일 가중치의 전체 9개 환경 | 2,100/2,700 | 600 | 22.22% |

반칙 평가는 9개 클래스별 반칙 양성 20개와 정상 음성 20개를 사용해 양성 180개, 정상 음성 180개, 총 360개다. 실제 선수 영상 정확도, High 문제의 실제 발생률, 실제 end-to-end 음성 지연은 미측정이다. [scripts/runFieldBenchmark.ts:387–398](../../scripts/runFieldBenchmark.ts#L387-L398) · [434–440](../../scripts/runFieldBenchmark.ts#L434-L440) · [462–488](../../scripts/runFieldBenchmark.ts#L462-L488)

## 추가 실행으로 확인한 경계 사례

### Task 004 임시 실행 기록

임시 스크립트를 `node --experimental-strip-types`로 실행해 공개 엔진 API 또는 스칼라 필터 API에 입력했다. 고정 자세 입력은 실제 영상이 아닌 합성 회귀 입력이다. 기본 설정은 IUKL, strict, 600 s, 24 kg, 보정 없음, 1회 전환 허용, 음성 끔이며 달라진 설정은 아래에 적었다. 테스트용 ts는 저장소에 추가하지 않았다. [src/engine/kettlebellRefereeEngine.ts:125–143](../../src/engine/kettlebellRefereeEngine.ts#L125-L143) · [253–266](../../src/engine/kettlebellRefereeEngine.ts#L253-L266)

| 입력 절차 | 관측 결과 |
| --- | --- |
| `SNATCH/SINGLE` 시뮬레이터를 `step(1/60,true)`로 125회 진행하고 마지막 좌표를 새 엔진에 60회 입력. 시각 `1000+i×1000/60` ms, 세트 경과 `i/60` s. | 상단 정지 자세만으로 14번째 호출에 VALID 1회, 고정 누적 233.34 ms, 작업 팔꿈치 177.88°. |
| 위 좌표의 모든 `visibility`를 0으로 변경. | 역시 14번째 호출에 VALID 1회. |
| 위 상단 좌표를 시각 1,000 ms와 경과 0 s로 반복. | 27번째 호출에 VALID 1회, 고정 누적 224.67 ms. |
| 위 상단 좌표의 오른쪽 팔꿈치 14번을 오른쪽 어깨 12번과 같은 점으로 설정. | 작업 팔꿈치 180°, 14번째 호출에 VALID 1회. |
| `ScalarOneEuroFilter(1.45,0.055)`에 `(0.4,1.0)`, `(NaN,1.02)`, `(0.4,1.04)` 순으로 넣고 reset 후 `(0.4,1.06)` 입력. | 출력 0.4 → NaN → NaN → reset 후 0.4. |
| 기본 JERK/DOUBLE 시뮬레이터의 `step(1/60,false)` 랙, 이어 `step(1/60,true)` 111회째 상단을 취함. 두 정지 좌표를 새 `LONG_CYCLE/DOUBLE` 엔진에 각각 70프레임 연속 공급. | 백스윙과 클린 입력 없이 VALID 1회. |
| `LONG_CYCLE/DOUBLE` 시뮬레이터에 `SKIPPED_RACK_DESCENT`를 큐에 넣고 WKSF strict에 60 Hz로 259프레임 공급. | 최신순 `WARNING/SKIPPED_RACK_DESCENT`, `VALID`. 인정 1, 노카운트 0. |
| `SNATCH/SINGLE`에 `SHOULDER_TOUCH`를 넣고 WKSF와 IUKL strict 엔진에 동일 프레임을 60 Hz로 보냄. WKSF `STOP`과 IUKL `SWITCH` 확인 후 각 엔진에 위 오른손 상단 좌표를 시각 `4000+i×1000/60` ms로 90회 공급. | WKSF strict STOP 이후 추가 인정 0회. IUKL 강제 SWITCH 이후 오른손으로 1회를 인정. |

### Task 005 특성화 테스트 보존 및 재실행

Task 004의 원본 임시 스크립트 `audit-probes.mts`를 복구해 Node.js `v24.22.3`에서 먼저 재실행했다. 원본의 SHA-256은 `25f728af1483d7fe81ce65d9d94335a1236b4f767a9a1a0c31935b64f15e5dec`다. 원본의 입력 생성, 프레임 수, 시간축, 엔진 설정과 WKSF strict STOP 대조군을 옮겼다. Node 내장 테스트로 사례를 독립 실행하고 각 관찰값을 출력한다. 검증 대상 커밋은 `9ff87e406da68b29ff10551c2c769a0afaf12011`이다. [보존한 스크립트](../../validation/characterization/phase5a-baseline.ts)

저장소 루트에서 실행했다.

```bash
node --experimental-strip-types --test validation/characterization/phase5a-baseline.ts
```

종료 코드 0, 8건 일치, 실패·건너뜀 0건을 확인했다. 단언의 성공은 해당 기준 구현의 관찰값이 재현됐음을 뜻한다. 향후 개선 모델은 결함을 해결한 경우 이 관찰과 다른 결과를 낼 수 있으므로 독립적인 적합성 기준으로 평가한다.

Task 005의 `npm run lint`, 특성화 스크립트의 독립 TypeScript 검사, 임시 사본의 `npm run build`도 각각 종료 코드 0이었다. 벤치마크 수치 확인은 위 추적 JSON을 다시 집계했다. 기준 커밋 대비 모든 추적 파일의 Git diff는 비어 있었고 벤치마크 JSON의 SHA-256은 위 값과 일치했다. [특성화 스크립트](../../validation/characterization/phase5a-baseline.ts)

| ID | 재실행 입력과 관찰값 | 결함 근거와 향후 검증 방향 |
| --- | --- | --- |
| TIME-001 | 스내치 시뮬레이터 125번째 상단 좌표를 시각 1,000 ms, 경과 0 s로 60번 반복했다. 27번째 호출에 고정 누적 224.67 ms와 VALID 1회를 확인했다. | 원본에서 시간이 흐르지 않아도 정지 시간이 쌓였다. 개선 모델은 고정 시각·같은 프레임 재전달로 정지 시간이 증가하지 않는지, 정상 PTS 진행에서는 인정되는지 함께 검사한다. |
| FSM-001 · 스내치 | 같은 상단 좌표만 일반 60 Hz 간격으로 공급했다. 14번째 호출에 고정 누적 233.34 ms와 VALID 1회를 확인했다. | 상단 자세만 있는 잘린 입력에서 새 시도를 인정했다. 개선 모델은 정지로 시작하는 클립과 전체 정상 스내치의 결과를 대조한다. |
| FSM-001 · 롱사이클 | 저크 시뮬레이터의 랙과 111번째 상단을 롱사이클 엔진에 각각 70프레임 제공했다. VALID 1회를 확인했다. | 백스윙과 클린 없이 순환을 인정했다. 개선 모델은 정상 순환과 필수 선행 구간이 누락된 클립의 판정을 비교한다. |
| FSM-002 | `SHOULDER_TOUCH` 이후 같은 오른손 상단 90프레임을 공급했다. IUKL의 강제 `SWITCH` 이후 오른손 VALID가 1회 추가됐고, WKSF strict `STOP` 대조군의 추가 인정은 0회였다. | 강제 전환을 구령했지만 기존 손의 반복을 접수했다. 개선 모델은 전환 요청 후 같은 손을 쓰는 입력과 실제 인계 뒤 새 손 입력을 각각 평가한다. |
| CV-001 | 동일 상단 좌표의 모든 `visibility`를 0으로 설정했다. 14번째 호출에 VALID 1회를 확인했다. | 필수 관절의 관측 품질을 반영하지 않고 확정 판정을 내렸다. 개선 모델은 가림·낮은 관측 품질을 보류하는지, 정상 관절이 복구된 뒤 평가를 재개하는지 검사한다. |
| MATH-002 | 오른쪽 팔꿈치 좌표를 오른쪽 어깨로 대체했다. 퇴화 벡터가 180°로 계산되었고 14번째 호출에 VALID 1회를 확인했다. | 측정할 수 없는 각이 완전 신전으로 분류됐다. 개선 모델은 퇴화 입력의 유효성 표시와 실제 유한 신전의 판정을 대조한다. |
| FILTER-001 | 동일 필터에 정상값, `NaN`, 정상값을 넣고 reset 후 정상값을 넣었다. `0.4 → NaN → NaN → 0.4`를 확인했다. | 유효하지 않은 입력 하나가 이후 유효한 표본을 오염시켰다. 개선 모델은 비유한 입력의 거부와 정상 표본 복귀 정책을 검사한다. |
| RULE-002 | WKSF strict 롱사이클에 `SKIPPED_RACK_DESCENT` 259프레임을 제공했다. 기존 인정 1회 유지, 노카운트 0회, 경고 1건을 확인했다. | 랙 생략을 노카운트로 설명하는 UI와 출력이 불일치했다. Phase 5-B에서 해당 조항을 확인한 뒤 점수 확정 시점·이벤트·UI 문구가 같은 정책을 따르는지 검사한다. |

## 미검증 범위

- 실제 선수 영상과 독립 심판 라벨이 제공되지 않았다. 따라서 실제 영상 감도·특이도, 촬영 각도/가림 실패율, 포즈 추정 오차, 실제 음성·end-to-end 지연은 미측정이다.
- MediaPipe의 브라우저 GPU/CPU·FULL/LITE 구동, 카메라 권한 전환, 프레임 누락·배속·pause/seek, 시간 만료 경계, 실제 네트워크·SW 오프라인 동작은 코드 검토 범위다. 프로젝트의 세 검사는 브라우저·실기기 테스트를 포함하지 않는다. [package.json:6–12](../../package.json#L6-L12)
- Docker/Nginx, Vercel, Netlify와 네이티브 래핑은 설정 검토 범위다. 이번 빌드는 Linux Node/Vite 환경에서 수행했다. [Dockerfile:1–14](../../Dockerfile#L1-L14) · [vercel.json:1–29](../../vercel.json#L1-L29) · [netlify.toml:1–24](../../netlify.toml#L1-L24) · [capacitor.config.ts:1–21](../../capacitor.config.ts#L1-L21)
- One Euro Filter 저자 저장소의 구현을 확인했다. 논문 PDF와 MediaPipe 가이드 사이트는 시도한 경로에서 403으로 열리지 않았으며 MediaPipe의 설치된 선언과 공개 소스 결과 타입을 대조했다. IUKL/WKSF 원문 적합성은 Phase 5-B 대상이다. [아키텍처 감사](architecture-audit.md)
