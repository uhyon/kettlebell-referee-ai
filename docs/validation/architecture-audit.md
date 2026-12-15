# Phase 5-A 아키텍처 및 코드베이스 감사

기준은 원격 `main`의 `9ff87e406da68b29ff10551c2c769a0afaf12011`이다. 판정 구현과 수학적 가정은 기준 소스에서 확인했다. 실행 근거는 [기준 재현성](baseline-reproducibility.md), 문제별 재현·검증 방법은 [문제 등록부](issue-register.md)에 기록했다. 공식 규정 대조는 Phase 5-B 범위다.

Task 005에서 재실행한 특성화 테스트는 7개 문제 ID의 합성 입력 8개로 당시 관찰값을 확인했다. 나머지 소스 근거는 해당 분기나 데이터 흐름의 존재를 설명한다. 문제 등록부에 실행 재현, 구조적 관측 한계, 평가 방법의 한계, 미검증 규정의 사례와 근거를 기록했다. High 문제의 실제 선수 영상 발생률은 미측정이다. [특성화 테스트](../../validation/characterization/phase5a-baseline.ts) · [근거 구분](issue-register.md#task-005-근거-구분)

## 1. 아키텍처와 데이터 계약

```mermaid
flowchart LR
    CAM["카메라 스트림"] --> VID["HTMLVideoElement"]
    FILE["로컬 영상 파일"] --> VID
    VID --> MP["MediaPipe Pose Landmarker · VIDEO"]
    MP --> RAW["정규화 PosePoint 배열"]
    SIM["합성 시뮬레이터"] --> RAW
    APP["App · rAF, 세트 시간, 설정"] --> MP
    APP --> FSM
    RAW --> FILTER["좌표별 One Euro Filter"]
    FILTER --> KIN["운동학적 특징 추출"]
    KIN --> FSM["종목별 FSM과 공통 반칙 검사"]
    RULE["IUKL / WKSF 프로필"] --> FSM
    FSM --> EVT["판정 이벤트 · 반복 지표 · 스냅숏"]
    FILTER --> RING["좌표 리플레이 버퍼"]
    RING --> EVT
    RAW --> DRAW["Canvas 골격 오버레이"]
    EVT --> DRAW
    EVT --> UI["HUD · 세트 리포트 · 골격 리플레이"]
    EVT --> AUDIO["신호음 · 음성 구령"]
    EVT --> STORE["세트 요약 · localStorage · CSV"]
```

| 모듈 | 입력 → 출력, 소유 상태 및 의존성 |
| --- | --- |
| React 진입 | `createRoot`와 `StrictMode`로 App을 마운트한다. 프로덕션에서는 페이지 로드 후 SW를 등록하고 오류를 무시한다. [src/main.tsx:1–16](../../src/main.tsx#L1-L16) |
| App | 설정, 입력, `READY/COUNTDOWN/RUNNING/FINISHED`, 화면용 스냅숏을 React 상태에 보관한다. 엔진·시뮬레이터·미디어·콜백용 세트 상태는 ref로 연결한다. 카메라는 영상만 요청하고 파일은 객체 URL로 연다. 이벤트를 음성·배너·종료에 라우팅하고, 약 66 ms마다 HUD 상태를 갱신한다. [src/App.tsx:101–185](../../src/App.tsx#L101-L185) · [285–333](../../src/App.tsx#L285-L333) · [417–507](../../src/App.tsx#L417-L507) · [615–621](../../src/App.tsx#L615-L621) |
| Pose 서비스 | 싱글턴이 모델·delegate·로딩 Promise·직전 추론 시각을 소유한다. `HTMLVideoElement`와 ms를 받아 첫 사람의 `PosePoint[]` 또는 `null`을 동기 반환한다. [src/engine/poseVisionService.ts:6–96](../../src/engine/poseVisionService.ts#L6-L96) |
| 합성 입력 | 종목·벨 개수·현재 손·시나리오 큐·사이클 시계를 갖는다. `step(dtSec, running, countdown)`에서 33점과 렌더링용 벨 위치를 생성한다. App의 합성 경로와 CLI 벤치마크가 이를 사용한다. [src/engine/syntheticSimulator.ts:20–119](../../src/engine/syntheticSimulator.ts#L20-L119) · [121–195](../../src/engine/syntheticSimulator.ts#L121-L195) · [663–765](../../src/engine/syntheticSimulator.ts#L663-L765) · [scripts/runFieldBenchmark.ts:274–295](../../scripts/runFieldBenchmark.ts#L274-L295) |
| 필터 및 특징 | 랜드마크마다 x/y/z 필터가 직전 원시값·평활값·시각을 관리한다. 엔진이 직접 위치·각도·속도·대리 접촉량을 계산하며 별도 특징 추출 API는 없다. [src/engine/oneEuroFilter.ts:3–117](../../src/engine/oneEuroFilter.ts#L3-L117) · [src/engine/kettlebellRefereeEngine.ts:253–432](../../src/engine/kettlebellRefereeEngine.ts#L253-L432) |
| 엔진·규정 | `processFrame(points, timestampMs, elapsedSetSec, isRunningSet, simKettlebells?)`는 가변 상태를 갱신하고 대표 이벤트 하나 또는 `null`을 반환한다. `getSnapshot`에 카운터·텔레메트리·반복 지표와 최신순 전체 이벤트가 담긴다. 프로필은 일부 기준과 정책을 제공하고 엔진은 자체 규정 분기를 포함한다. [src/engine/kettlebellRefereeEngine.ts:43–104](../../src/engine/kettlebellRefereeEngine.ts#L43-L104) · [205–225](../../src/engine/kettlebellRefereeEngine.ts#L205-L225) · [470–556](../../src/engine/kettlebellRefereeEngine.ts#L470-L556) · [1390–1425](../../src/engine/kettlebellRefereeEngine.ts#L1390-L1425) · [src/engine/ruleProfiles.ts:3–35](../../src/engine/ruleProfiles.ts#L3-L35) |
| 타입 | `SetConfiguration`은 종목·연맹·모드·시간·질량·전환·보정·음성을 담는다. `JudgeProtocolEvent`에 세트 경과 s와 코드상 조항은 있지만 원본 프레임 식별자·PTS·설정 버전은 없다. 리플레이는 상대 ms와 필터된 좌표, 반복 지표는 인정 시점의 각도와 누적 ms를 저장한다. [src/types/referee.ts:47–135](../../src/types/referee.ts#L47-L135) · [142–174](../../src/types/referee.ts#L142-L174) |
| 골격·오디오 | 라이브 Canvas는 원시 좌표와 엔진 텔레메트리를 함께 그리고 카메라 모드만 표시를 미러링한다. 오디오는 Web Audio와 브라우저 Speech Synthesis를 사용하며 우선 구령 때 기존 발화를 취소한다. [src/App.tsx:463–487](../../src/App.tsx#L463-L487) · [src/engine/skeletonRenderer.ts:30–84](../../src/engine/skeletonRenderer.ts#L30-L84) · [src/engine/audioAnnouncer.ts:1–38](../../src/engine/audioAnnouncer.ts#L1-L38) · [89–107](../../src/engine/audioAnnouncer.ts#L89-L107) |
| 리플레이·보고서 | 엔진은 65 ms 이상 간격으로 최대 52개 필터 좌표를 모으고 비인정 이벤트에 첨부한다. 뷰어는 프레임 인덱스로 골격을 그린다. 보고서는 앞·뒤 절반의 인정 반복 지표, 최대 10개 분 버킷, 수동 총계 비교, 바이애슬론 및 CSV를 제공한다. 각도와 고정시간 변화는 인정 반복의 요약이며 생리적 피로의 직접 측정이 아니다. [src/engine/kettlebellRefereeEngine.ts:434–452](../../src/engine/kettlebellRefereeEngine.ts#L434-L452) · [1399–1423](../../src/engine/kettlebellRefereeEngine.ts#L1399-L1423) · [src/components/FoulReplayViewer.tsx:12–67](../../src/components/FoulReplayViewer.tsx#L12-L67) · [src/components/PostSetReportModal.tsx:52–103](../../src/components/PostSetReportModal.tsx#L52-L103) |
| 저장·필드 점검 | 최근 50개 세트 요약을 같은 출처의 `localStorage`에 저장한다. CSV는 요약 내보내기다. 필드 점검 모달은 촬영 체크리스트와 보정 버튼, 빌드에 포함된 정적 벤치마크 JSON을 표시한다. [src/App.tsx:238–264](../../src/App.tsx#L238-L264) · [src/engine/workoutHistoryStore.ts:3–76](../../src/engine/workoutHistoryStore.ts#L3-L76) · [src/components/FieldReadinessModal.tsx:11–47](../../src/components/FieldReadinessModal.tsx#L11-L47) · [182–237](../../src/components/FieldReadinessModal.tsx#L182-L237) |

**빌드와 운영.** Node 자산 준비, `tsc -b`, Vite 정적 빌드가 연결된다. TS 빌드 대상은 `src`와 `vite.config.ts`이며 CLI 벤치마크는 Node의 타입 제거로 실행된다. Vercel과 Netlify는 `dist`를 배포하고 Wasm MIME/캐시 헤더와 SPA 경로를 지정한다. Docker는 Node 22 Alpine 빌더와 Nginx 8080 정적 서버를 정의한다. Capacitor는 `dist`의 래핑 설정만 제공한다. 해당 배포·네이티브 빌드는 이번에 실행하지 않았다. [package.json:6–28](../../package.json#L6-L28) · [tsconfig.json:1–7](../../tsconfig.json#L1-L7) · [tsconfig.app.json:1–26](../../tsconfig.app.json#L1-L26) · [tsconfig.node.json:1–23](../../tsconfig.node.json#L1-L23) · [vite.config.ts:1–12](../../vite.config.ts#L1-L12) · [vercel.json:2–28](../../vercel.json#L2-L28) · [netlify.toml:1–24](../../netlify.toml#L1-L24) · [Dockerfile:1–14](../../Dockerfile#L1-L14) · [nginx.conf:1–32](../../nginx.conf#L1-L32) · [capacitor.config.ts:1–21](../../capacitor.config.ts#L1-L21)

SW 설치 시 셸 네 경로만 캐시한다. 모델·Wasm·번들은 첫 해당 요청 후에 캐시되며 동일 URL에 캐시 우선, 그 밖의 같은 출처 GET은 네트워크 우선이다. 자산 준비는 이미 있는 파일을 보존하고 모델 다운로드 실패를 경고로 남긴다. 최초 접속 이후 오프라인 추론을 판단하려면 실제 자산 캐시 완료와 재접속을 검사해야 한다. 두 종류의 정적 호스트 설정과 Nginx는 모델 URL에 장기 immutable 캐시를 부여한다. [public/sw.js:1–59](../../public/sw.js#L1-L59) · [scripts/setupAssets.mjs:9–22](../../scripts/setupAssets.mjs#L9-L22) · [28–36](../../scripts/setupAssets.mjs#L28-L36) · [73–84](../../scripts/setupAssets.mjs#L73-L84) · [vercel.json:5–23](../../vercel.json#L5-L23) · [netlify.toml:5–19](../../netlify.toml#L5-L19) · [nginx.conf:17–27](../../nginx.conf#L17-L27)

## 2. 영상 추론과 관측 범위

- **모델.** 설치본은 `@mediapipe/tasks-vision@1.2.3`이며 버전과 파일 해시는 재현성 문서에 있다. 두 Pose Landmarker `.task` 번들은 pose detector와 landmark detector TFLite 파일을 포함한다. 준비 스크립트의 배포 URL은 각각 `float16/1`이다. FULL 파일은 9,398,198 B, LITE는 5,777,746 B이고 차이는 주로 landmarks 모델 크기다. 현재 UI는 카메라·파일 모두 FULL을 명시한다. LITE 경로는 서비스에서 지원하지만 UI 선택이나 성능에 따른 자동 전환이 없다. 속도·정확도 차이는 실측하지 않았다. [package.json:14–18](../../package.json#L14-L18) · [scripts/setupAssets.mjs:28–36](../../scripts/setupAssets.mjs#L28-L36) · [src/App.tsx:305–310](../../src/App.tsx#L305-L310) · [src/engine/poseVisionService.ts:13–48](../../src/engine/poseVisionService.ts#L13-L48)
- **delegate와 confidence.** VIDEO 모드에서 한 명을 추정한다. GPU 초기화 예외 시 같은 모델의 CPU 경로를 시도하며 detection/presence/tracking 기준을 모두 0.55에서 0.50으로 바꾼다. GPU 표시는 선택된 delegate를 뜻하며 WebGPU 실행 여부는 기기에서 별도 확인해야 한다. 프레임별 추론 예외에는 이 fallback이 적용되지 않는다. 결과에서 관절 `presence`는 보존하지 않고 visibility 누락은 1로 채운다. Canvas만 0.35 미만을 숨기고 엔진은 같은 좌표를 계속 평가한다. [src/engine/poseVisionService.ts:37–92](../../src/engine/poseVisionService.ts#L37-L92) · [src/engine/skeletonRenderer.ts:151–180](../../src/engine/skeletonRenderer.ts#L151-L180) · [src/engine/kettlebellRefereeEngine.ts:253–312](../../src/engine/kettlebellRefereeEngine.ts#L253-L312)
- **좌표계.** `result.landmarks[0]`만 사용한다. x/y는 폭/높이별 정규화 좌표로 오른쪽/아래가 양의 방향이다. z는 x와 대략 같은 크기 척도를 쓰는 상대 깊이 추정이며 작을수록 가깝다. 별도 `worldLandmarks`는 API상 미터 단위의 모델 추정이다. 그 출력도 단안 추정이므로 선수가 위치한 플랫폼의 실측 기준점이나 독립 3D 정답으로 쓸 수 없다. 기준 패키지의 `vision.d.ts:2175–2194,2465–2485,2777–2785`와 결과 타입을 확인했다. [src/engine/poseVisionService.ts:78–92](../../src/engine/poseVisionService.ts#L78-L92) · [MediaPipe 결과 타입](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/pose_landmarker/pose_landmarker_result.ts)
- **가림과 프레이밍.** 더블 랙에서 벨·몸통이 손목과 팔꿈치를 가리고, 측면에서 좌우 관절이 투영상 겹칠 수 있다. 낮은 시점·카메라 롤·크롭·짧은 노출의 부족에 따른 모션 블러는 높이·각도·손 분류에 영향을 줄 수 있다. 한 명의 결과를 계속 사용하는 동안 선수와 배경 인물의 신원 동일성을 검증하지 않는다. 영향 크기와 실패율은 실제 비교 영상이 필요하다. 표시에서 카메라를 미러링해도 엔진은 해부학적 인덱스를 그대로 사용한다. Canvas는 비디오의 실제 `object-fit: contain` 표시 영역을 좌표 변환에 전달받지 않아 레터박스에서 겹침이 어긋날 수 있다. [src/engine/poseVisionService.ts:38–91](../../src/engine/poseVisionService.ts#L38-L91) · [src/engine/kettlebellRefereeEngine.ts:268–279](../../src/engine/kettlebellRefereeEngine.ts#L268-L279) · [src/App.tsx:463–487](../../src/App.tsx#L463-L487) · [src/index.css:338–355](../../src/index.css#L338-L355) · [src/engine/skeletonRenderer.ts:68–84](../../src/engine/skeletonRenderer.ts#L68-L84)

| 관측 범위 | 코드의 판단 근거 |
| --- | --- |
| 관절 관측으로 계산 가능 | 영상에서 보이는 어깨·팔꿈치·손목·엉덩이·무릎·발목의 위치, 영상상 상대 높이·속도·각도와 정지 후보를 계산한다. 불확실한 관절과 가려진 구간에서는 이 계산도 추정에 의존한다. [src/engine/kettlebellRefereeEngine.ts:268–319](../../src/engine/kettlebellRefereeEngine.ts#L268-L319) |
| 간접 추론 | 벨을 든 손, 벨의 정지·교대 거상·접촉·지지, 프레스 아웃, 스윙 횟수, 손 전달, 랙 경유, 부정 출발은 관절 높이·속도·거리·시간의 대리 지표다. 바닥은 발목의 y, 벨 하단은 손목 y에 오프셋을 더해 비교한다. [src/engine/kettlebellRefereeEngine.ts:230–238](../../src/engine/kettlebellRefereeEngine.ts#L230-L238) · [324–359](../../src/engine/kettlebellRefereeEngine.ts#L324-L359) · [470–495](../../src/engine/kettlebellRefereeEngine.ts#L470-L495) · [596–617](../../src/engine/kettlebellRefereeEngine.ts#L596-L617) · [1019–1061](../../src/engine/kettlebellRefereeEngine.ts#L1019-L1061) · [1120–1140](../../src/engine/kettlebellRefereeEngine.ts#L1120-L1140) |
| 현재 입력에서 직접 측정할 수 없는 것 | 실제 벨의 위치·중량·개수, 접촉력·지지 여부, 플랫폼 경계 이탈은 관절 출력에 없다. 벨 좌표는 시뮬레이터가 생성한 표시/리플레이 값이다. Canvas의 `VIRTUAL PLATFORM · 1.5m × 1.5m`은 발목과 화면 폭 비율로 그린 선이다. [src/App.tsx:417–442](../../src/App.tsx#L417-L442) · [src/engine/kettlebellRefereeEngine.ts:434–492](../../src/engine/kettlebellRefereeEngine.ts#L434-L492) · [src/engine/syntheticSimulator.ts:729–732](../../src/engine/syntheticSimulator.ts#L729-L732) · [src/engine/skeletonRenderer.ts:80–97](../../src/engine/skeletonRenderer.ts#L80-L97) |

## 3. 수학적 모델

아래의 좌표는 특별히 표시한 부정 출발을 제외하면 필터 출력이다. `S,H`는 좌우 어깨·엉덩이 각각의 중점, `W`는 손목, `Δt`는 엔진의 초 단위 유효 간격이다.

| 특징 | 구현식·단위 | 타당성 및 한계 |
| --- | --- | --- |
| 관절각 | 중심 관절 B에 대해 `u=D(A−B), v=D(C−B), D=diag(1,1,0.35)`. `θ=acos(clamp((u·v)/(‖u‖‖v‖),−1,1)) × 180/π`. 양 무릎 중 최솟값, DOUBLE 작업 팔꿈치도 최솟값을 쓴다. | 내적과 clamp는 유한한 비퇴화 벡터에 대해 계산상 타당하다. `0.35`는 상대 깊이를 약하게 반영하는 휴리스틱이다. 각도는 이 비등방 좌표의 degree이며 물리적 관절각을 보장하지 않는다. 벡터 norm < `10⁻⁵`이면 180°를 반환해 신전 조건을 통과할 수 있다. [src/engine/kettlebellRefereeEngine.ts:16–30](../../src/engine/kettlebellRefereeEngine.ts#L16-L30) · [305–316](../../src/engine/kettlebellRefereeEngine.ts#L305-L316) · [363–375](../../src/engine/kettlebellRefereeEngine.ts#L363-L375) |
| 몸통 길이·기울기 | `L=max(0.11, ‖Sxy−Hxy‖₂)`, `φ=atan2(abs(Sx−Hx),max(0.01,Hy−Sy)) × 180/π`. | 동일한 좌표 척도의 균일 확대에는 바닥값이 적용되지 않는 한 비율이 유지된다. 기울기는 화면 수직 기준 2D 편향이며 측면 깊이 굴곡과 카메라 롤을 분리하지 않는다. 분모 제한은 아주 짧거나 역전된 수직 투영에서 각도를 바꾼다. [src/engine/kettlebellRefereeEngine.ts:281–319](../../src/engine/kettlebellRefereeEngine.ts#L281-L319) |
| 손목 높이·대칭 | `h=(Sy−Wy)/L`. DOUBLE은 평균 h, 두 손목의 최소·최대 및 `abs(hR−hL)`, SINGLE은 작업 손의 h와 비대칭 0을 쓴다. | 모두 무차원이고 높을수록 양수다. 양 손목의 화면 높이 차이이며 독립적인 좌우 벨 동시성·거리 측정은 아니다. 촬영각·체형·깊이·롤에 민감하다. [src/engine/kettlebellRefereeEngine.ts:305–306](../../src/engine/kettlebellRefereeEngine.ts#L305-L306) · [377–387](../../src/engine/kettlebellRefereeEngine.ts#L377-L387) |
| 손목 속도 | `v=‖Wxy(t)−Wxy(t−1)‖₂/(Δt L(t))`, `v↑=−(Wy(t)−Wy(t−1))/(Δt L(t))`. 첫 표본은 0. DOUBLE의 속력은 최대, 상향 속도는 평균. | 단위는 화면상 몸통 길이/s. 절대 손목 차분이라 몸통 이동·카메라 이동도 포함하고 깊이 방향 운동은 빠진다. 양팔의 반대 방향 움직임이 평균 수직 속도에서 상쇄될 수 있다. [src/engine/kettlebellRefereeEngine.ts:263–266](../../src/engine/kettlebellRefereeEngine.ts#L263-L266) · [292–306](../../src/engine/kettlebellRefereeEngine.ts#L292-L306) · [389–400](../../src/engine/kettlebellRefereeEngine.ts#L389-L400) |
| 점과 선분 | `t=clamp((P−A)·(B−A)/‖B−A‖²,0,1)`, `d=‖P−(A+t(B−A))‖/L`. 선분 norm² < `10⁻⁶`이면 A까지 거리. | 2D 유클리드 최근접점 계산이다. 팔꿈치–같은 쪽 어깨/엉덩이, 자유 손목–허벅지/몸통 중앙선 중 최소, 두 손목 간 거리에 사용된다. 이격량은 무차원이며 겹쳐 보이는 신체·벨의 실제 접촉을 판별하지 못한다. [src/engine/kettlebellRefereeEngine.ts:32–41](../../src/engine/kettlebellRefereeEngine.ts#L32-L41) · [318–319](../../src/engine/kettlebellRefereeEngine.ts#L318-L319) · [402–424](../../src/engine/kettlebellRefereeEngine.ts#L402-L424) |
| 고정 시간 | `Δt_ms=clamp(t_i−t_{i−1},8,100)`, 첫 16.67 ms. 상단 조건 충족 시 `F+=Δt_ms`, 상단 구간 안에서 실패 시 `F=max(0,F−0.45Δt_ms)`. 랙 조건 충족 시 `R+=Δt_ms`이며 일반 실패 구간에서는 유지된다. | 기본 상단/시작 랙은 220/140 ms이고 LC 하강 랙은 별도 70 ms다. 모두 유효 호출 간격의 누적이다. 분리된 유효 프레임이 합쳐질 수 있고 관측이 없던 간격도 일부 인정한다. 보고서의 상단 고정 지표는 인정 시점의 적산값이다. [src/engine/kettlebellRefereeEngine.ts:263–266](../../src/engine/kettlebellRefereeEngine.ts#L263-L266) · [757–812](../../src/engine/kettlebellRefereeEngine.ts#L757-L812) · [879–976](../../src/engine/kettlebellRefereeEngine.ts#L879-L976) · [1166–1247](../../src/engine/kettlebellRefereeEngine.ts#L1166-L1247) · [src/engine/ruleProfiles.ts:8–14](../../src/engine/ruleProfiles.ts#L8-L14) |
| 개인 보정 | UI에서 현재 작업 팔꿈치 각을 반올림해 저장한다. 보정값이 있으면 `max(145°,보정각−6°)`, 기본은 166°. DOUBLE에서는 현재 좌우 최솟값을 양쪽 슬롯에 기록하고 엔진은 오른쪽 보정값을 양쪽 최소각에 적용한다. | 한 프레임 입력이며 최대 신전·자세·양쪽 차이·측정 신뢰도를 추정하는 절차가 없다. 145° 하한·6° 여유는 코드 기준이다. UI의 기본 165° 문구는 실제 166°와 다르다. [src/App.tsx:597–606](../../src/App.tsx#L597-L606) · [1483–1497](../../src/App.tsx#L1483-L1497) · [src/engine/kettlebellRefereeEngine.ts:363–375](../../src/engine/kettlebellRefereeEngine.ts#L363-L375) · [426–432](../../src/engine/kettlebellRefereeEngine.ts#L426-L432) · [src/components/FieldReadinessModal.tsx:182–201](../../src/components/FieldReadinessModal.tsx#L182-L201) |
| 바닥·부정 출발 | 바닥 `B_y=0.985B_{y,prev}+0.015 max(ankle_y)`, 벨 하단 `W_y+0.19L`. 부정 출발은 원시 좌표의 `max(hR,hL)>−0.45`이며 `L`의 가로 성분은 왼쪽 어깨–엉덩이 차, 세로 성분은 양쪽 중점 차다. | 발목 기준은 프레임 수에 따라 추종하고 바닥 평면을 측정하지 않는다. 출발 조건에는 손의 이전 위치·활성 손·visibility·속도가 없다. [src/engine/kettlebellRefereeEngine.ts:230–239](../../src/engine/kettlebellRefereeEngine.ts#L230-L239) · [292–295](../../src/engine/kettlebellRefereeEngine.ts#L292-L295) · [470–496](../../src/engine/kettlebellRefereeEngine.ts#L470-L496) |

예를 들어 16:9 화면에서 픽셀 x/y 성분이 같은 45° 선은 정규화 공간에서 수직 기준 약 `atan(9/16)=29.4°`로 계산된다. 영상 내 픽셀 비율을 맞추려면 `(WΔx,HΔy)`가 필요하지만, 그 보정만으로 원근이나 깊이 차이까지 해소되지는 않는다. 더블 랙에서 서로 다른 깊이의 관절은 같은 2D 위치로 겹칠 수 있고, 촬영 거리가 바뀌면 몸통과 손목의 원근 배율이 달라질 수 있다. 현재 타입에 폭·높이·회전·투영 정보가 없고 유한성 검사도 없다. 길이 29 이상만 확인하므로 희소 배열과 비정상 좌표가 들어오면 접근 오류 또는 NaN이 발생할 수 있다. 렌더러는 길이 29 검사 후 인덱스 31/32도 읽는다. [src/types/referee.ts:47–52](../../src/types/referee.ts#L47-L52) · [src/engine/kettlebellRefereeEngine.ts:16–40](../../src/engine/kettlebellRefereeEngine.ts#L16-L40) · [253–279](../../src/engine/kettlebellRefereeEngine.ts#L253-L279) · [src/engine/skeletonRenderer.ts:3–18](../../src/engine/skeletonRenderer.ts#L3-L18) · [68–71](../../src/engine/skeletonRenderer.ts#L68-L71) · [151–161](../../src/engine/skeletonRenderer.ts#L151-L161)

## 4. One Euro Filter

- 스칼라 필터는 `α(f,Δ)=1/(1+(2πfΔ)⁻¹)`, `LP(x,s)=αx+(1−α)s`를 쓴다. 두 번째 표본부터 `Δ=max(tᵢ−tᵢ₋₁,1/120)`초, `d=(xᵢ−xᵢ₋₁)/Δ`, `d̂=LP(d,d̂prev)`를 계산한다. 미분용 cutoff는 1 Hz이고 좌표용 cutoff는 `f_min+β|d̂|` Hz다. `xᵢ₋₁`는 이전 원시 좌표이며 `α` 내부에도 `10⁻⁴ s` 하한이 있다. [src/engine/oneEuroFilter.ts:3–71](../../src/engine/oneEuroFilter.ts#L3-L71)
- 엔진은 33점 × 3축에 `f_min=1.45 Hz, β=0.055, f_d=1 Hz`를 명시한다. 클래스의 미지정 인자 기본값(스칼라 1.35/0.045, 뱅크 1.4/0.05)과 구분된다. 첫 좌표는 그대로, 첫 미분 저역통과는 두 번째 좌표의 차분을 그대로 통과시킨다. visibility는 필터링하지 않는다. 엔진 reset은 필터 전체를 초기화한다. [src/engine/kettlebellRefereeEngine.ts:43–45](../../src/engine/kettlebellRefereeEngine.ts#L43-L45) · [145–147](../../src/engine/kettlebellRefereeEngine.ts#L145-L147) · [src/engine/oneEuroFilter.ts:7–15](../../src/engine/oneEuroFilter.ts#L7-L15) · [40–71](../../src/engine/oneEuroFilter.ts#L40-L71) · [79–117](../../src/engine/oneEuroFilter.ts#L79-L117)
- 저속 cutoff에서 시정수 `τ≈110 ms`이고 60 Hz 고정 샘플에서 `α≈0.132`다. 고속 시 cutoff가 늘지만 미분 자체의 평활과 축별 적응 때문에 빠른 스내치 턴오버·저크 딥의 피크가 지연·감쇠되거나 추정 오차에 반응할 수 있다. 고정 상태에서의 잡음 감소와 시간 지연은 동시에 평가해야 한다. 주석의 `sub-frame latency`에 해당하는 실측은 없다. [src/engine/oneEuroFilter.ts:46–64](../../src/engine/oneEuroFilter.ts#L46-L64) · [74–77](../../src/engine/oneEuroFilter.ts#L74-L77) · [scripts/runFieldBenchmark.ts:507–527](../../scripts/runFieldBenchmark.ts#L507-L527)
- 같은 시각 또는 역행 시에도 1/120 s로 진행하고 직전 시각을 덮어쓴다. 포즈 누락 시 필터 호출이 없으며 다음 유효 샘플에서 전체 간격을 사용한다. 상한이 없어 긴 간격에서는 좌표가 새 표본에 거의 붙는 반면 FSM은 그 간격을 최대 100 ms만 사용한다. NaN이 내부 좌표·미분에 전파되어 이후 정상 입력으로 회복하지 않는 것을 확인했다. [src/App.tsx:424–442](../../src/App.tsx#L424-L442) · [src/engine/kettlebellRefereeEngine.ts:260–266](../../src/engine/kettlebellRefereeEngine.ts#L260-L266) · [src/engine/oneEuroFilter.ts:51–71](../../src/engine/oneEuroFilter.ts#L51-L71)
- 저자 저장소의 Python 참조 구현과 과거 C++ 구현을 확인했다. 1차 저역통과와 속도 적응 cutoff 구조는 같다. 저자 참조의 미분은 직전 **평활값**을 사용하고 처음에는 0을 필터에 넣는다. Python은 양의 시각 차가 있을 때 주파수를 갱신하고 초기/미제공 주파수를 매개변수로 받는다. 앱은 원시 차분과 간격 하한을 사용한다. 논문 PDF는 접근 경로에서 403으로 열리지 않아 본문 수식과의 동일성은 미검증이다. [저자 Python 102–137행](https://github.com/casiez/OneEuroFilter/blob/3e2b68b692be3465444057698819ac258ddcdc71/python/OneEuroFilter/OneEuroFilter.py#L102-L137) · [저자 C++ 139–162행](https://github.com/casiez/OneEuroFilter/blob/56126d84fd9107b4a8942deb5785a854730f404c/cpp/OneEuroFilter.cc#L139-L162) · [Casiez·Roussel·Vogel, CHI 2012](https://doi.org/10.1145/2207676.2208639)

## 5. 종목별 상태 기계

표와 그림에서 `h`는 작업 손목 높이(DOUBLE은 평균), `m`은 두 손목 높이 중 최솟값(SINGLE은 `h`), `u`는 상향 속도, `v`는 속력, `e`는 작업 팔꿈치 각, `k`는 양 무릎 합성 최솟값이다. 조건은 위에서 아래 순서로 평가하며, 한 프레임에서 여러 상태를 지나갈 수 있다. 일부 반칙 분기가 먼저 반환하므로 아래의 전이가 그 프레임에서 생략되기도 한다. 상태 문자열 `CLEAN_ASCENT`는 타입에 있으나 실행 코드에서 대입되지 않는다. strict STOP은 상태 이름 대신 별도 `redCardStopped` 플래그로 잠근다. [src/types/referee.ts:13–26](../../src/types/referee.ts#L13-L26) · [src/engine/kettlebellRefereeEngine.ts:324–360](../../src/engine/kettlebellRefereeEngine.ts#L324-L360) · [454–541](../../src/engine/kettlebellRefereeEngine.ts#L454-L541) · [1356–1388](../../src/engine/kettlebellRefereeEngine.ts#L1356-L1388)

### JERK

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RACK_EVAL: 안정 랙
    RACK_EVAL --> RACK_FIXATED: 랙 누적 140 ms
    RACK_EVAL --> FIRST_DIP: 무릎 굽힘
    RACK_FIXATED --> FIRST_DIP: 무릎 굽힘
    FIRST_DIP --> RACK_EVAL: 랙 회복
    RACK_FIXATED --> ASCENT_DRIVE: 중간 높이
    FIRST_DIP --> ASCENT_DRIVE: 중간 높이
    IDLE --> ASCENT_DRIVE: 중간 높이로 시작 가능
    ASCENT_DRIVE --> RACK_EVAL: 랙으로 하강 재진입
    ASCENT_DRIVE --> OVERHEAD_EVAL: 벨 최소 높이 기준
    IDLE --> OVERHEAD_EVAL: 상단으로 직접 진입 가능
    OVERHEAD_EVAL --> FIXATED: 고정 완료 후 VALID 또는 NO_COUNT
    OVERHEAD_EVAL --> DESCENT_TO_RACK: 미완료 하강 후 NO_COUNT
    FIXATED --> DESCENT_TO_RACK: 하강 임계 통과
    DESCENT_TO_RACK --> RACK_EVAL: 랙 복귀 및 반복 초기화
    OVERHEAD_EVAL --> RACK_EVAL: 랙 분기가 하강 판정보다 먼저
    FIXATED --> RACK_EVAL: 랙에 직접 도달
```

| 상태 | 진입·유지·이탈 및 이벤트 |
| --- | --- |
| IDLE | 초기화 상태. 랙·추진·상단의 조건이 충족될 때까지 유지될 수 있다. 시작 시 랙 취득을 강제하는 상태 게이트는 없으며 미확보 랙은 상승 또는 상단에서 `NO_RACK_FIXATION` 후보로 기록한다. [src/engine/kettlebellRefereeEngine.ts:145–174](../../src/engine/kettlebellRefereeEngine.ts#L145-L174) · [842–889](../../src/engine/kettlebellRefereeEngine.ts#L842-L889) |
| RACK_EVAL / RACK_FIXATED | 랙은 `−0.44≤h≤0.12, e≤112°, 팔꿈치 이격≤0.33`. `k≥163°, v≤0.62`일 때 누적하며 140 ms 미만이면 EVAL, 이상이면 FIXATED와 랙 플래그. 일반 실패에서 누적이 즉시 지워지지 않는다. 딥 또는 추진으로 진행하거나 상단 구간이 상태를 덮어쓸 수 있다. [src/engine/kettlebellRefereeEngine.ts:757–852](../../src/engine/kettlebellRefereeEngine.ts#L757-L852) · [879–886](../../src/engine/kettlebellRefereeEngine.ts#L879-L886) |
| FIRST_DIP | 랙 두 상태 또는 기존 FIRST_DIP에서 `−0.46≤h≤0.18, k<160°`. `이격>0.36, u<0.5`를 70 ms 적산하면 최초 반칙으로 표시한다. 랙 자세 재취득 시 랙 검사, 중간 높이에서 추진 또는 상단으로 진행한다. [src/engine/kettlebellRefereeEngine.ts:800–828](../../src/engine/kettlebellRefereeEngine.ts#L800-L828) · [842–886](../../src/engine/kettlebellRefereeEngine.ts#L842-L886) |
| ASCENT_DRIVE | 아직 상단을 본 적 없고 `0.18<h<0.74, u>−0.35`면 이전 상태와 관계없이 진입한다. `h>0.32`에서 랙 미확보를 선점하고, DOUBLE은 최대 높이 >0.28과 비대칭 >0.35를 75 ms 적산한다. 프레스 아웃은 `0.24<h<0.70, e<min(152°, 요구각−6°), u<0.38`를 85 ms 적산한다. `u<−0.3`인 랙 복귀는 미완료 추진 상태도 초기화한다. [src/engine/kettlebellRefereeEngine.ts:776–798](../../src/engine/kettlebellRefereeEngine.ts#L776-L798) · [842–877](../../src/engine/kettlebellRefereeEngine.ts#L842-L877) |
| OVERHEAD_EVAL / FIXATED | `m≥0.66`. 팔꿈치 기준, 무릎 ≥165°, 몸통 ≤13°, 비대칭 ≤0.22, `v≤0.48`로 정지 누적. 220 ms에 사이클당 한 번 `FIXATED`가 되며 저장된 반칙이 있으면 `NO_COUNT`, 없으면 `VALID`와 반복 지표를 낸다. 상단 검사 안에서 불충족 시 누적이 감쇠한다. [src/engine/kettlebellRefereeEngine.ts:879–952](../../src/engine/kettlebellRefereeEngine.ts#L879-L952) |
| DESCENT_TO_RACK | 상단 상태에서 `m<0.46, u<−0.45`면 진입한다. 상단에 도달했으나 미판정이면 최초 반칙 또는 `NO_FIXATION`을 기록한다. 상단·랙 누적을 지우고 랙 복귀 시 사이클 플래그·반칙 타이머를 초기화한다. 일정 프레임에서 랙 리셋이 먼저 실행돼 미판정 상단을 닫지 못할 가능성이 있다. [src/engine/kettlebellRefereeEngine.ts:776–798](../../src/engine/kettlebellRefereeEngine.ts#L776-L798) · [954–977](../../src/engine/kettlebellRefereeEngine.ts#L954-L977) |

JERK 전역 반칙은 첫 랙 이후 `m<−0.92`의 벨트 아래 하강이다. SINGLE의 첫 전환 가능 구간이나 무제한 전환은 이 검사를 면제한다. 두 저크 계열에 어깨 머무름·거치와 SINGLE 자유 손 근접 검사가 있다. [src/engine/kettlebellRefereeEngine.ts:579–594](../../src/engine/kettlebellRefereeEngine.ts#L579-L594) · [710–755](../../src/engine/kettlebellRefereeEngine.ts#L710-L755) · [830–840](../../src/engine/kettlebellRefereeEngine.ts#L830-L840)

### LONG_CYCLE

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> BACKSWING: 하단 진입
    BACKSWING --> RACK_EVAL: 안정 랙을 직접 취득
    IDLE --> RACK_EVAL: 백스윙 없이 랙 진입 가능
    RACK_EVAL --> RACK_FIXATED: 랙 누적 140 ms
    RACK_EVAL --> FIRST_DIP: 무릎 굽힘
    RACK_FIXATED --> FIRST_DIP: 무릎 굽힘
    FIRST_DIP --> RACK_EVAL: 랙 회복
    RACK_FIXATED --> ASCENT_DRIVE: 중간 높이
    FIRST_DIP --> ASCENT_DRIVE: 중간 높이
    BACKSWING --> ASCENT_DRIVE: 중간 높이
    ASCENT_DRIVE --> OVERHEAD_EVAL: 벨 최소 높이 기준
    IDLE --> OVERHEAD_EVAL: 상단으로 직접 진입 가능
    OVERHEAD_EVAL --> FIXATED: 고정 완료 후 VALID 또는 NO_COUNT
    OVERHEAD_EVAL --> DESCENT_TO_RACK: 미완료 하강 후 NO_COUNT
    FIXATED --> DESCENT_TO_RACK: 하강 임계 통과
    DESCENT_TO_RACK --> BACKSWING: 하단 통과 및 반복 초기화
    OVERHEAD_EVAL --> BACKSWING: 하단으로 직접 도달 가능
```

| 상태 | 진입·유지·이탈 및 이벤트 |
| --- | --- |
| IDLE / BACKSWING | 초기 IDLE에서 `h<−0.98`이면 BACKSWING. 최초 하단 교차에서 이전 하강 랙 확인 여부를 검사하고 스윙 횟수를 증가시킨다. `h>−0.82`에서 trough 플래그 해제. 하단 프레임마다 반복·랙·상단·반칙 타이머를 재설정한다. 추가 스윙 또는 랙 생략이 먼저 반환하면 그 프레임의 리셋이 지연된다. [src/engine/kettlebellRefereeEngine.ts:620–707](../../src/engine/kettlebellRefereeEngine.ts#L620-L707) |
| CLEAN_ASCENT | 타입에만 선언된다. 중간 높이는 `ASCENT_DRIVE` 조건으로 평가되며 랙 기하·정지가 먼저 성립하면 `RACK_EVAL/RACK_FIXATED`로 진입한다. 백스윙이나 클린이 선행되어야 한다는 전이 가드가 없다. [src/types/referee.ts:13–24](../../src/types/referee.ts#L13-L24) · [src/engine/kettlebellRefereeEngine.ts:692–707](../../src/engine/kettlebellRefereeEngine.ts#L692-L707) · [757–812](../../src/engine/kettlebellRefereeEngine.ts#L757-L812) · [842–889](../../src/engine/kettlebellRefereeEngine.ts#L842-L889) |
| RACK_EVAL / RACK_FIXATED / FIRST_DIP | JERK와 같은 시작 랙/딥 기준. 상단 이후 LC 랙에서는 다음 반복의 시작 랙 누적을 차단하며 `abs(u)≤1.9`인 랙 프레임에 하강 랙 시간을 적산한다. 랙에 진입하면 연속 스윙 수를 0으로 만든다. [src/engine/kettlebellRefereeEngine.ts:757–828](../../src/engine/kettlebellRefereeEngine.ts#L757-L828) |
| ASCENT_DRIVE / OVERHEAD_EVAL / FIXATED | JERK와 같은 추진·반칙·고정 기준. 상단 프레임마다 하강 랙 누적과 확인 플래그를 초기화한다. 인정은 상단에서 먼저 발생한다. LC에서 상단을 이미 봤다면 하단 리셋 전 새 추진을 막는다. [src/engine/kettlebellRefereeEngine.ts:842–929](../../src/engine/kettlebellRefereeEngine.ts#L842-L929) |
| DESCENT_TO_RACK | JERK와 같은 높이·속도 및 미판정 하강의 NO_COUNT 조건. 랙 체류 70 ms를 확인해야 하며 미확인 상태의 다음 trough에서 두 연맹 모두 `SKIPPED_RACK_DESCENT` 경고와 카드만 추가한다. 인정 수는 유지된다. 랙 전이보다 하단의 전역 체크가 앞서므로 큰 프레임 간격에서는 중간 상태를 건너뛸 수 있다. [src/engine/kettlebellRefereeEngine.ts:620–644](../../src/engine/kettlebellRefereeEngine.ts#L620-L644) · [768–774](../../src/engine/kettlebellRefereeEngine.ts#L768-L774) · [954–977](../../src/engine/kettlebellRefereeEngine.ts#L954-L977) |

LC 추가 검사는 첫 랙 이후 `−0.96<h<−0.62, v<0.36`가 320 ms인 허벅지 지지 대리 조건과, 랙으로 돌아오기 전 trough 교차를 세는 추가 스윙이다. 허벅지 검사 자체에는 하강 방향이나 실제 허벅지 접촉 가드가 없다. [src/engine/kettlebellRefereeEngine.ts:596–688](../../src/engine/kettlebellRefereeEngine.ts#L596-L688)

### SNATCH

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> BACKSWING: 하단 진입
    IDLE --> ASCENT_DRIVE: 중간 높이로 시작 가능
    IDLE --> OVERHEAD_EVAL: 상단으로 직접 진입 가능
    BACKSWING --> ASCENT_DRIVE: 높이와 상향 속도
    BACKSWING --> OVERHEAD_EVAL: 중간 상태 생략 가능
    ASCENT_DRIVE --> OVERHEAD_EVAL: 높이 기준
    OVERHEAD_EVAL --> FIXATED: 고정 완료 후 VALID 또는 NO_COUNT
    OVERHEAD_EVAL --> DESCENT: 미완료 하강 후 NO_COUNT
    FIXATED --> DESCENT: 하강 임계 통과
    DESCENT --> BACKSWING: 하단 재진입 및 반복 초기화
    DESCENT --> OVERHEAD_EVAL: 상단 재진입 가능
```

| 상태 | 진입·유지·이탈 및 이벤트 |
| --- | --- |
| IDLE / BACKSWING | 초기값은 IDLE. `h<−0.95`에서 BACKSWING을 대입하고 trough 최초 교차 시 스윙 수를 증가시킨다. `h>−0.80`이면 교차 플래그 해제. 반복·피크·픽세이션·프레스 아웃·자유 손 적산을 하단 프레임마다 지운다. 추가 스윙 제재가 먼저 반환할 수 있다. [src/engine/kettlebellRefereeEngine.ts:155–174](../../src/engine/kettlebellRefereeEngine.ts#L155-L174) · [1063–1118](../../src/engine/kettlebellRefereeEngine.ts#L1063-L1118) |
| ASCENT_DRIVE | IDLE/BACKSWING/ASCENT_DRIVE와 `−0.5<h<0.78, u>−0.4`. `0.14<h<0.72, e<min(152°, 요구각−6°), u<0.42`를 85 ms 적산하면 프레스 아웃 후보. 다시 하단으로 내려가면 초기화, 상단 높이에 도달하면 다음 상태. [src/engine/kettlebellRefereeEngine.ts:1063–1118](../../src/engine/kettlebellRefereeEngine.ts#L1063-L1118) · [1144–1170](../../src/engine/kettlebellRefereeEngine.ts#L1144-L1170) |
| OVERHEAD_EVAL / FIXATED | `h≥0.68`이면 이전 자세와 무관하게 상단 평가. 기본 팔꿈치/무릎/몸통 조건, 작업 손 `v≤0.48`, 자유 손 속력 ≤0.72를 사용한다. 220 ms에 반복 잠금·스윙 카운터·전환 직후 플래그를 갱신하며 `VALID` 또는 최초 반칙의 `NO_COUNT`를 낸다. [src/engine/kettlebellRefereeEngine.ts:1166–1222](../../src/engine/kettlebellRefereeEngine.ts#L1166-L1222) |
| DESCENT | 상단에서 `h<0.48, u<−0.5`면 미판정 반복에 `NO_COUNT`를 낼 수 있고 상단 누적을 지운다. trough까지 내려가지 않으면 이전 `currentRepCounted`가 유지된다. 상단 재진입 자체는 가능하지만 새 반복을 승인할 수 있는지 여부는 이 플래그에 달린다. [src/engine/kettlebellRefereeEngine.ts:1108–1118](../../src/engine/kettlebellRefereeEngine.ts#L1108-L1118) · [1166–1186](../../src/engine/kettlebellRefereeEngine.ts#L1166-L1186) · [1225–1247](../../src/engine/kettlebellRefereeEngine.ts#L1225-L1247) |

스내치 전역 반칙은 먼저 행잉 정지(`h<−0.92, v<0.42`, 1,350 ms), 어깨(`−0.32<h<0.24, e<108°, 어깨–손목/L<0.46, v<0.75`, 330 ms), trough 추가 스윙 순으로 평가한다. 이후 자유 손 검사는 `h>−0.55`에서 몸통/허벅지 이격 <0.135 또는 두 손목 이격 <0.21 및 `h>0.15`를 사용한다. 95 ms 이상이면 최초 반칙 후보이며 WKSF의 벨 대리 접촉이 `h>0.55`일 때 STOP으로 분기한다. [src/engine/kettlebellRefereeEngine.ts:1001–1142](../../src/engine/kettlebellRefereeEngine.ts#L1001-L1142)

### 손 전환, 타이머와 우선순위

- **SINGLE/DOUBLE.** SNATCH 입력은 강제 SINGLE, 나머지는 선택 가능하다. DOUBLE은 양손 고정, SINGLE은 첫 실행 프레임에서 왼손이 0.25 이상 더 높거나 `vL>1.4vR+0.3`이면 LEFT, 그 외 RIGHT다. 후속 프레임에서 비활성 손 `h>−0.25` 및 활성 손 `h<−0.42`면 한 샘플로 전환한다. 전환은 스윙·어깨 타이머를 지우지만 반복 잠금은 건드리지 않는다. 일반 전환은 `SWITCH` 이벤트를 남기지 않고 두 번째 전환부터 설정에 따라 STOP을 요청한다. IUKL 스내치 첫 어깨 거치는 전환 횟수를 1로 예약하고 `SWITCH`를 기록한다. 강제 전환 대기 중에도 이전 손 상단 인정을 막는 가드는 없다. [src/engine/kettlebellRefereeEngine.ts:125–143](../../src/engine/kettlebellRefereeEngine.ts#L125-L143) · [324–359](../../src/engine/kettlebellRefereeEngine.ts#L324-L359) · [1029–1057](../../src/engine/kettlebellRefereeEngine.ts#L1029-L1057) · [1069–1073](../../src/engine/kettlebellRefereeEngine.ts#L1069-L1073) · [1167–1218](../../src/engine/kettlebellRefereeEngine.ts#L1167-L1218)
- **반복 잠금과 회복.** `currentRepCounted`가 상단 반복 인정을 한 사이클에서 한 번으로 제한한다. JERK는 랙 복귀, LC와 SNATCH는 하단 진입에서 잠금을 지운다. 가림·누락으로 하단을 잃으면 다음 정상 반복 잠금이 유지될 수 있고, 잘못된 하단/랙 인식은 너무 일찍 잠금을 풀 수 있다. 짧은 미완료 추진은 JERK에서 조건부로 랙에 복귀하지만 FIRST_DIP·초기 프레스 정체 등 모든 취소 경로에 타이머 리셋이 있는 것은 아니다. [src/engine/kettlebellRefereeEngine.ts:692–707](../../src/engine/kettlebellRefereeEngine.ts#L692-L707) · [776–828](../../src/engine/kettlebellRefereeEngine.ts#L776-L828) · [902–919](../../src/engine/kettlebellRefereeEngine.ts#L902-L919) · [1108–1118](../../src/engine/kettlebellRefereeEngine.ts#L1108-L1118) · [1180–1198](../../src/engine/kettlebellRefereeEngine.ts#L1180-L1198)
- **반칙 충돌.** 손 전환 STOP → 바닥 → 종목별 순서다. JERK/LC 안에서는 벨트선·허벅지·LC trough·어깨 제재가 랙·딥·자유 손·추진·상단보다 앞선다. 반복 내 후보는 대체로 최초 사유만 유지되고, 경고 누적 도달 프레임에는 로그에 NO_COUNT/WARNING과 STOP이 함께 남아도 반환과 음성은 STOP 한 건이다. 스윙과 스내치 어깨의 900/1,400 ms cooldown이 다른 전역 반칙에도 재사용된다. 랙·프레스·첫 딥·비대칭의 일부 적산은 조건을 벗어나도 유지되므로 연속 위반을 보장하지 않는다. 100 ms로 계산되는 첫 복귀 프레임은 70/75/85/90/95 ms급 기준을 한 번에 넘길 수 있다. [src/engine/kettlebellRefereeEngine.ts:324–359](../../src/engine/kettlebellRefereeEngine.ts#L324-L359) · [470–541](../../src/engine/kettlebellRefereeEngine.ts#L470-L541) · [620–877](../../src/engine/kettlebellRefereeEngine.ts#L620-L877) · [1029–1142](../../src/engine/kettlebellRefereeEngine.ts#L1029-L1142) · [1285–1387](../../src/engine/kettlebellRefereeEngine.ts#L1285-L1387) · [src/App.tsx:444–459](../../src/App.tsx#L444-L459)
- **종료.** strict STOP 이후에는 좌표·일부 텔레메트리 업데이트가 이어져도 판정 호출은 막히며 Node 비교 입력에서 추가 인정 0회를 확인했다. 앱 자체의 제한시간 종료는 다른 경로다. 만료 시 저장한 뒤 현재 콜백의 `isRunning`을 재사용해 엔진을 실행할 수 있다. 연습 모드에서는 STOP 요청이 WARNING으로 바뀌고 상태가 계속 진행된다. 일부 지속 조건은 이벤트가 발생할 때 억제 시각을 새로 설정하지 않아 반복 경고가 생길 수 있다. [src/engine/kettlebellRefereeEngine.ts:253–266](../../src/engine/kettlebellRefereeEngine.ts#L253-L266) · [454–495](../../src/engine/kettlebellRefereeEngine.ts#L454-L495) · [579–594](../../src/engine/kettlebellRefereeEngine.ts#L579-L594) · [1356–1388](../../src/engine/kettlebellRefereeEngine.ts#L1356-L1388) · [src/App.tsx:372–442](../../src/App.tsx#L372-L442)

## 6. IUKL/WKSF 구현과 Phase 5-B 대조 항목

| 구분 | 공통 구현 | 연맹·모드 차이와 확인할 사항 |
| --- | --- | --- |
| 인정·노카운트 | 두 프로필 모두 상단 220 ms, 시작 랙 140 ms, 팔꿈치 166°, 무릎 165°, 몸통 13°, 손목 0.48, 자유 손 0.72, 경고 한도 5를 설정한다. 랙/딥·프레스 아웃·상단 정렬, DOUBLE 비대칭 조건은 해당 공유 엔진 경로에서 평가한다. | 코드 임계값의 선정 근거, 랙과 상단의 정지 정의·연속성, 신전 제한 선수 예외, 비대칭·첫 딥 적용 연맹 및 조항을 대조한다. 후보 검사는 양쪽에 실행되지만 첫 딥은 IUKL, 비대칭은 WKSF 고정 조항으로 기록한다. [src/engine/ruleProfiles.ts:3–35](../../src/engine/ruleProfiles.ts#L3-L35) · [src/engine/kettlebellRefereeEngine.ts:814–877](../../src/engine/kettlebellRefereeEngine.ts#L814-L877) · [1295–1323](../../src/engine/kettlebellRefereeEngine.ts#L1295-L1323) |
| JERK / LC | 벨트선 저크, LC 허벅지와 랙 생략, 두 종목의 어깨 거치, SINGLE 자유 손을 검사한다. | IUKL은 하강 어깨 머무름 200–620 ms 사이 1회 경고, 지속 거치 650 ms STOP. WKSF 거치는 360 ms STOP 경로. WKSF LC UI는 랙 생략을 NO_COUNT로 표시하지만 코드는 양쪽 모두 경고와 카드만 추가한다. 플랫폼 경계 이탈 안내도 구현과 대조가 필요하다. [src/engine/ruleProfiles.ts:42–73](../../src/engine/ruleProfiles.ts#L42-L73) · [src/engine/kettlebellRefereeEngine.ts:579–641](../../src/engine/kettlebellRefereeEngine.ts#L579-L641) · [710–755](../../src/engine/kettlebellRefereeEngine.ts#L710-L755) · [830–840](../../src/engine/kettlebellRefereeEngine.ts#L830-L840) |
| 추가 스윙 | trough 재교차 횟수와 공유 cooldown으로 판단한다. | IUKL은 첫 2회 발생 시 경고, 재발/초과 시 STOP. LC의 SINGLE 전환 직후 2회째 스윙 면제는 연맹 분기보다 먼저 적용된다. WKSF는 일반적으로 STOP, LC/SNATCH에서 구현된 손 전환 직후 예외가 있다. 허용 동작과 함께 스윙 횟수·경고 리셋·전환 구간의 정의를 확인한다. [src/engine/kettlebellRefereeEngine.ts:644–689](../../src/engine/kettlebellRefereeEngine.ts#L644-L689) · [1063–1106](../../src/engine/kettlebellRefereeEngine.ts#L1063-L1106) |
| SNATCH | 행잉·자유 손·어깨·바닥, 단일 손 전환을 해석한다. | IUKL 첫 어깨는 SWITCH, 이후 STOP. WKSF는 첫 어깨도 STOP이고 상단 자유 손–벨 대리 접촉을 별도 STOP으로 처리한다. 스내치의 바닥 스침 허용은 WKSF에서 상시 적용되며 코드가 실제 스윙 상태를 확인하지 않는다. 스침 허용 구간, 손 바꿈 전후 정지, 자유 손 접촉 위치·제재를 확인한다. [src/engine/ruleProfiles.ts:15–34](../../src/engine/ruleProfiles.ts#L15-L34) · [76–90](../../src/engine/ruleProfiles.ts#L76-L90) · [src/engine/kettlebellRefereeEngine.ts:470–492](../../src/engine/kettlebellRefereeEngine.ts#L470-L492) · [1001–1057](../../src/engine/kettlebellRefereeEngine.ts#L1001-L1057) · [1120–1142](../../src/engine/kettlebellRefereeEngine.ts#L1120-L1142) |
| 제재·운영 | NO_COUNT는 옐로카드도 증가시킨다. strict는 카드를 검사하는 분기에서 한도 이상이면 STOP 후 잠금, coaching은 STOP 사유를 WARNING으로 바꾸고 누적한도 STOP을 적용하지 않는다. | 건별 NO_COUNT와 카드 분리, 누적 강제 종료, 경고·구령 우선순위, 카운트다운/재출발, 종료·시간 구령, 1회/다회 전환 대회 종류와 바이애슬론(저크 0회 처리 포함)을 대조한다. 부정 출발 로그는 연맹을 보지만 배너는 IUKL 고정이며, 타이머 경과로 재개한다. [src/engine/kettlebellRefereeEngine.ts:241–249](../../src/engine/kettlebellRefereeEngine.ts#L241-L249) · [1285–1387](../../src/engine/kettlebellRefereeEngine.ts#L1285-L1387) · [src/App.tsx:201–235](../../src/App.tsx#L201-L235) · [375–413](../../src/App.tsx#L375-L413) · [623–628](../../src/App.tsx#L623-L628) · [1273–1294](../../src/App.tsx#L1273-L1294) |

Phase 5-B에서 발행 주체·공식 URL·문서 판본/시행일·원문 조항·경기 포맷과 위 코드 분기를 각각 연결해야 한다. 저장소의 WKSF 2023–2027 배지와 조항 문자열은 현재 코드의 라벨이다. [src/engine/ruleProfiles.ts:20–34](../../src/engine/ruleProfiles.ts#L20-L34) · [38–90](../../src/engine/ruleProfiles.ts#L38-L90)

## 7. 프레임·시간 처리

| 시간축 | 현재 처리 | 검증에 미치는 영향 |
| --- | --- | --- |
| 렌더링·추론 | `requestAnimationFrame`의 콜백 시각에 `readyState≥2`면 동기 추론한다. 서비스는 `max(nowMs,last+1)`을 MediaPipe에 주고, 엔진에는 원래 `nowMs`를 넘긴다. 합성 실시간 실행 간격은 5–80 ms로 제한한다. | 화면 갱신과 원본 프레임 제공은 별개다. 같은 디코딩 프레임·정지 화면을 반복할 수 있고, 처리·표시 주기가 영상보다 느리면 일부 프레임을 놓칠 수 있다. 60fps UI 문구는 고정 추론 속도를 의미하지 않는다. [src/App.tsx:299–306](../../src/App.tsx#L299-L306) · [362–370](../../src/App.tsx#L362-L370) · [417–442](../../src/App.tsx#L417-L442) · [491–508](../../src/App.tsx#L491-L508) · [src/engine/poseVisionService.ts:78–92](../../src/engine/poseVisionService.ts#L78-L92) |
| 원본 영상·재생 | 파일 세트 시작/초기화에서 `currentTime=0`을 대입한다. 시작 시 `play()`를 호출하고 실패를 삼킨다. 종료·수동 Stop 시 일시정지하고 파일 끝에서는 `onEnded`로 세트를 닫는다. | 증분 판정 입력에 `currentTime`, 프레임 ID, PTS, `playbackRate`, `paused`, `seeking`을 사용하지 않는다. UI에 영상 재생 배속이나 탐색 제어는 없다. 브라우저에서 일시정지하거나 재생이 지연되면 벽시계는 진행하고 마지막 프레임을 재처리할 수 있다. 배속 변경은 고정 기준의 실질적인 원본 영상 길이를 바꾸며, 탐색·파일 교체는 추적/필터 연속성을 끊는다. `initialize`의 모델 재사용 경로에는 새로운 영상의 추적 리셋이 없다. [src/App.tsx:335–359](../../src/App.tsx#L335-L359) · [510–559](../../src/App.tsx#L510-L559) · [615–621](../../src/App.tsx#L615-L621) · [778–792](../../src/App.tsx#L778-L792) · [src/engine/poseVisionService.ts:13–25](../../src/engine/poseVisionService.ts#L13-L25) · [66–83](../../src/engine/poseVisionService.ts#L66-L83) |
| 필터·FSM | 원시 호출 간격에서 필터는 8.33 ms 하한, FSM은 8–100 ms와 첫 16.67 ms를 사용한다. 포즈 `null`이면 두 모듈 모두 호출하지 않는다. | 누락 직후 필터 적응·속도·정지 적산이 서로 다른 시간량을 볼 수 있다. VFR을 원본 PTS로 적분할 수 없고, 중복 또는 역순 인자는 그대로 양의 시간 증가처럼 처리된다. [src/App.tsx:424–442](../../src/App.tsx#L424-L442) · [src/engine/oneEuroFilter.ts:51–64](../../src/engine/oneEuroFilter.ts#L51-L64) · [src/engine/kettlebellRefereeEngine.ts:253–266](../../src/engine/kettlebellRefereeEngine.ts#L253-L266) |
| 세트 시계·종료 | `(rAF now−시작 performance.now())/1000`이 경과시간이며 카운트다운은 별도 1초 `setTimeout`이다. 분별/종료 직전 구령은 좁은 시간 창을 확인한다. | 탭 비활성화·콜백 부하·영상 지연으로 구령을 건너뛸 수 있다. 시간 만료에서 저장 뒤 같은 콜백의 프레임 판정 가능성이 있어 기록과 최종 스냅숏이 달라질 수 있다. 부정 출발 자동 검사는 카메라에 국한되고 재개는 착지 관측 없이 1,400 ms 타이머로 결정된다. [src/App.tsx:201–235](../../src/App.tsx#L201-L235) · [335–415](../../src/App.tsx#L335-L415) · [428–459](../../src/App.tsx#L428-L459) |
| 증거 리플레이 | 52개 샘플에 상대 offset과 필터 좌표를 보관한다. 뷰어는 65/130 ms 고정 인터벌로 순환하고 offset은 화면 표시에 쓴다. | 가변 간격이나 긴 누락을 원본처럼 재생하지 않으며 원본 시간으로 역추적할 프레임 ID가 없다. 이벤트 ID는 `Date.now()`와 난수라 의미상 동일한 재실행도 직렬화 바이트가 달라진다. [src/engine/kettlebellRefereeEngine.ts:434–452](../../src/engine/kettlebellRefereeEngine.ts#L434-L452) · [1399–1423](../../src/engine/kettlebellRefereeEngine.ts#L1399-L1423) · [src/components/FoulReplayViewer.tsx:20–26](../../src/components/FoulReplayViewer.tsx#L20-L26) · [115–121](../../src/components/FoulReplayViewer.tsx#L115-L121) |

## 8. 기존 합성 벤치마크와 해석

시뮬레이터는 종목·시나리오별 구간 함수로 손목 높이, 랙 혼합, 팔꿈치 굽힘, 무릎·엉덩이 움직임을 지정한다. 고정 몸통 스케일의 33점 배열에 필요한 관절을 덮어쓰고 벨은 손목 오프셋으로 만든다. 벤치마크는 팔 길이를 x/y에서 0.88배 또는 1.12배로 바꾸고 상단 팔꿈치를 변형한다. 합성 공간의 중심 주위 yaw/pitch 회전과 경험적 축소 계수, 시드가 있는 Box–Muller 정규 잡음(깊이는 절반 σ), 일부 팔꿈치/무릎 x/y의 스파이크를 적용한다. 가림 조건에서도 좌표를 계속 제공하고 visibility를 유지한다. 실제 픽셀·사람 가림·인식 실패를 생성하지 않는다. [src/engine/syntheticSimulator.ts:197–367](../../src/engine/syntheticSimulator.ts#L197-L367) · [369–545](../../src/engine/syntheticSimulator.ts#L369-L545) · [547–660](../../src/engine/syntheticSimulator.ts#L547-L660) · [663–765](../../src/engine/syntheticSimulator.ts#L663-L765) · [scripts/runFieldBenchmark.ts:16–135](../../scripts/runFieldBenchmark.ts#L16-L135)

| 항목 | 실제 절차와 해석 |
| --- | --- |
| 총횟수 | 환경별 IUKL 연습 모드로 JERK/LC DOUBLE 및 SNATCH SINGLE을 각 100사이클 실행한다. 기준은 종목별 시뮬레이터 주기 3.2/4.0/3.1 s와 고정 목표 100이며 독립 심판 라벨이 없다. `errorPct=100×abs(A−100)/100`, 환경 오차는 3개 절대 오차의 합/300, 종합은 권장 7개 환경의 절대 오차 합/2,100이다. 회차별 매칭이 없어 같은 세트 내 미검출·과검출은 상쇄될 수 있다. 제외한 두 조건은 결과 JSON에 유지된다. [scripts/runFieldBenchmark.ts:138–155](../../scripts/runFieldBenchmark.ts#L138-L155) · [167–233](../../scripts/runFieldBenchmark.ts#L167-L233) · [260–348](../../scripts/runFieldBenchmark.ts#L260-L348) |
| 보정 | 두 조건에서 동일 합성 동작·투영에 대해 무잡음 60 Hz 160프레임을 엔진에 넣고 `h≥0.72`의 **마지막** 작업 팔꿈치 값을 사용한다. 초기 대체값은 165°다. 이름에 있는 3초 측정이나 최대 신전 탐색을 수행하지 않는다. UI의 현재 프레임 보정과도 절차가 다르다. [scripts/runFieldBenchmark.ts:204–215](../../scripts/runFieldBenchmark.ts#L204-L215) · [235–257](../../scripts/runFieldBenchmark.ts#L235-L257) · [274–278](../../scripts/runFieldBenchmark.ts#L274-L278) · [src/App.tsx:597–605](../../src/App.tsx#L597-L605) |
| 반칙 분류 | 9개 클래스별 양성 20회(정상 1회 워밍업 후 주입), 깨끗한 동작 음성 20회로 총 360회. 30 Hz, yaw +12°, pitch +5°, σ 0.004, 스파이크 1%의 한 조건이며 strict로 실행한다. 예측 양성은 양성 창 안의 기대 outcome과 foulType 조합이 한 건이라도 존재할 때 TP, 없으면 FN이다. 정상 음성 창은 같은 foulType이 있으면 FP이고 outcome은 검사하지 않는다. 양성 창의 다른 반칙·중복 호출, 반칙 간 혼동, 이벤트 시각 오차는 계산하지 않는다. 정지 클래스는 LC 바닥 접촉 한 케이스이고 스내치 어깨는 IUKL 첫 손 SWITCH만 검사한다. [scripts/runFieldBenchmark.ts:351–431](../../scripts/runFieldBenchmark.ts#L351-L431) · [434–489](../../scripts/runFieldBenchmark.ts#L434-L489) |
| 지표·분리 | `P=TP/(TP+FP), R=TP/(TP+FN), F1=2PR/(P+R)`이고 분모 0이면 0. 클래스별 F1을 3자리 반올림한 뒤 9개 비가중 평균을 다시 반올림한다. 분할된 실제 선수·영상·세션이 없고 두 평가 모두 같은 시뮬레이터와 고정 설정을 사용한다. 정상/반칙 케이스에 다른 규정이나 원암 저크·LC 전체를 교차 조합하지 않는다. [scripts/runFieldBenchmark.ts:260–278](../../scripts/runFieldBenchmark.ts#L260-L278) · [363–398](../../scripts/runFieldBenchmark.ts#L363-L398) · [462–489](../../scripts/runFieldBenchmark.ts#L462-L489) |
| 지연 | 합성 스내치 60 Hz에서 3,720번의 동기 `processFrame` 시간(필터·특징·판정·일부 리플레이 포함)을 측정한다. 이미 엔진이 계산한 220 ms 충족 시각과 VALID 반환 시각 차에 동일 프레임 처리시간 및 33.3+24.0 ms 가정값을 더한다. 임계값을 넘긴 프레임에서 VALID가 반환되면 시각 차는 0이다. 분위수 인덱스는 `min(N−1,floor(Nq))`이고 빈 목록도 0을 반환해 지연 기준을 통과할 수 있다. 디코딩, MediaPipe, 화면 렌더링, 실제 음성·하드웨어 출력은 측정하지 않는다. [scripts/runFieldBenchmark.ts:492–547](../../scripts/runFieldBenchmark.ts#L492-L547) |
| 생성·표시 | CLI가 실행 시각·고정 버전 문자열·집계를 JSON에 기록하며 KPI 미달을 비정상 종료로 바꾸는 분기는 없다. UI는 JSON을 정적으로 import하고 추정 지연을 표시한다. 앱의 별도 100회 실행은 변형 없는 합성 입력을 현재 엔진 설정으로 돌리고 수동란에 100을 넣는다. [scripts/runFieldBenchmark.ts:551–585](../../scripts/runFieldBenchmark.ts#L551-L585) · [src/data/fieldBenchmarkResults.json:1–9](../../src/data/fieldBenchmarkResults.json#L1-L9) · [417–425](../../src/data/fieldBenchmarkResults.json#L417-L425) · [src/components/FieldReadinessModal.tsx:11](../../src/components/FieldReadinessModal.tsx#L11) · [208–238](../../src/components/FieldReadinessModal.tsx#L208-L238) · [src/App.tsx:562–585](../../src/App.tsx#L562-L585) |

권장 7조건의 2,100/2,100은 고정 합성 궤적에 정의된 좌표 변형과 시드에서 **세트 끝 총횟수가 일치**했다는 결과다. 두 경계 조건은 각각 0/300이었다. 360회 반칙 평가의 F1 1.000은 정해진 9개 양성/정상 음성 창의 탐지 결과다. 실제 선수 영상에서는 포즈 추론 오차와 가림·영상 누락, 케틀벨 관측 공백, 연맹 판정 정의·라벨 불일치가 새로 생긴다. 총계가 같아도 프레임 또는 반복 단위 판정은 다를 수 있으므로 이 결과만으로 실제 영상 판정 정확도, 이벤트 정확도 또는 음성 지연을 추정할 수 없다. README 및 UI의 `실측`/촬영 수칙 표현은 합성 집계의 범위를 넘어선다. [README.md:21–25](../../README.md#L21-L25) · [src/components/FieldReadinessModal.tsx:59–65](../../src/components/FieldReadinessModal.tsx#L59-L65) · [106–110](../../src/components/FieldReadinessModal.tsx#L106-L110) · [327–338](../../src/components/FieldReadinessModal.tsx#L327-L338) · [기준 재현성](baseline-reproducibility.md)

반칙 평가의 기대 이벤트는 노카운트 6종(프레스 아웃, 상단 고정 미달, 시작 랙 미고정, 첫 딥 팔 분리, 비대칭, 자유 손 접촉), IUKL 스내치 더블 스윙 경고, IUKL 첫 손 어깨 거치 전환, IUKL 롱사이클 바닥 접촉 STOP이다. 예를 들어 스내치 WKSF 추가 스윙 STOP과 롱사이클 랙 생략, 손 바꿈 횟수 초과, 부정 출발은 이 집계에 포함되지 않는다. [scripts/runFieldBenchmark.ts:363–374](../../scripts/runFieldBenchmark.ts#L363-L374)

기존 JSON에서 권장 7개 환경의 합성 계수 오차율은 `0/2,100 = 0%`다. 환경마다 목표가 300회로 같으므로 9개 환경을 동일 가중치로 포함한 오차율은 `600/2,700 = 22.22%`다. 반칙 평가 360개는 양성 180개와 정상 음성 180개다. 실제 선수 영상 정확도와 실제 end-to-end 음성 지연은 미측정이다. [기준 집계 확인](baseline-reproducibility.md#task-005-기준-집계-확인)

## 9. 실제 영상 독립 검증의 요구사항

1. **원본 PTS 기반 어댑터.** 디코딩 순서와 표시 순서를 구분하고, 순서가 확정된 `sourceId/frameId/ptsUs/timeBase`, 영상 폭·높이·회전, 프레임 제공/실패 상태를 프레임 계약에 넣는다. 실시간 미리보기에는 새 영상 프레임 콜백과 `mediaTime`을, 전수 오프라인 평가에는 순서와 프레임 누락을 확인할 수 있는 디코더를 비교한다. 같은 프레임은 한 번만 처리하고 중복·역행·gap·탐색을 명시적으로 기록한다. VFR, 포즈 누락, 시작·종료 경계, 추적 워밍업/재설정 시나리오를 고정한다. [src/App.tsx:362–442](../../src/App.tsx#L362-L442) · [src/engine/poseVisionService.ts:66–91](../../src/engine/poseVisionService.ts#L66-L91)
2. **판정 입력과 증거 계약.** MediaPipe 설정·모델 해시·delegate·실행 환경과 PTS 원점·세트 시작/종료 시각을 고정한다. 동일 엔진에 `timestampMs`와 `elapsedSetSec`를 같은 원본 PTS에서 공급하고, 세트 시작·구간 종료·탐색 시 엔진·모델 추적을 초기화하거나 동일 구간을 재처리한다. 외부 래퍼에서 현재 의미를 보존하는 기준 실행을 먼저 만들고 별도 실험에서 gap 정책을 비교한다. 전달과 추론 시각은 성능 계측용으로 따로 기록한다. 출력에는 원본 프레임/시간, 조건별 특징·신뢰도, 전이 전후 상태, 모든 이벤트와 순번을 보존한다. 엔진 단독 재실행에는 저장된 좌표 입력을 쓰고 브라우저/모델 간 재실행에는 허용 오차를 명시한다. [src/engine/kettlebellRefereeEngine.ts:145–203](../../src/engine/kettlebellRefereeEngine.ts#L145-L203) · [253–266](../../src/engine/kettlebellRefereeEngine.ts#L253-L266) · [1390–1425](../../src/engine/kettlebellRefereeEngine.ts#L1390-L1425) · [src/types/referee.ts:90–135](../../src/types/referee.ts#L90-L135)
3. **실제 영상과 독립 정답.** 이용 허락을 받은 원본과 영상 해시·촬영 메타데이터를 확보하고 종목, 연맹/규정 판본과 경기 형식, 선수·세션, 좌우 손, 가림·촬영 시점으로 층화한다. 복수의 독립 심판이 시스템 출력에 접근하지 않은 상태에서 시도와 결과, PTS 구간, 제재, 손, 애매한 관측을 라벨링한다. 이견 조정 절차와 일치도를 기록한다. 일반 동작, 노카운트, 경고, 스위치, 강제 종료와 0회 세트, 불능 판정·미관측 조건을 포함한다. 접촉·이탈 같은 사건은 추가 시점 또는 수기 판정 근거를 검토한다. 개발·보정·독립 시험을 선수/세션/원본 단위로 분리하고 시험을 보기 전에 설정을 고정한다. [AGENTS.md:63–95](../../AGENTS.md#L63-L95) · [scripts/runFieldBenchmark.ts:274–305](../../scripts/runFieldBenchmark.ts#L274-L305)
4. **평가 및 공개 범위.** 반복·반칙을 종목, type/outcome과 시간 허용치로 일대일 대응시키고 중복을 FP, 미검출을 FN으로 집계한다. 절대/상대 총계 오차, TP/FP/FN, precision/recall/F1, 클래스 혼동, 커버리지·제외 건수 및 신뢰구간을 조건별로 보고한다. 정답 0회는 절대오차·FP를 보고하고 상대오차에 대한 분모 0 정책을 명시한다. 지연은 원본 이벤트/프레임, 디코딩, 추론, 필터/FSM, 구령 전달·실제 출력 경계를 따로 계측한다. 영상·좌표·라벨은 보관 기간, 접근 권한, 동의·삭제 및 내보내기 범위를 기록한다. [AGENTS.md:83–102](../../AGENTS.md#L83-L102) · [scripts/runFieldBenchmark.ts:426–489](../../scripts/runFieldBenchmark.ts#L426-L489) · [507–547](../../scripts/runFieldBenchmark.ts#L507-L547)

현 단계의 차단 요인은 원본 PTS와 프레임 식별을 보존하는 실행 경로의 부재, 허가된 선수 영상과 독립 사건 라벨의 부재, Phase 5-B 규정 판본·라벨 기준의 미확정이다. 접촉·지지·플랫폼 이탈의 검증에는 관절 좌표 이외의 증거가 필요하다. [문제 등록부](issue-register.md)

## 10. 향후 기준선 평가 전략

| 경로 | 실행 계획 | 비교·기록할 항목 |
| --- | --- | --- |
| Baseline A — 기존 제품 영상 실행 | 기준 커밋의 영상 파일 입력과 재생 제어, `requestAnimationFrame`, 기존 MediaPipe 타임스탬프, 세트 시계, 음성 출력을 그대로 사용한다. 실제 제품의 화면·판정·음성 결과를 관측한다. | 영상과 라벨의 원본 시각을 외부 계측으로 맞추고 브라우저·기기·재생 속도·추론 delegate·프레임 누락과 중복을 기록한다. 실제 음성 지연은 영상 사건과 실제 구령 출력 시작 사이에서 측정한다. [src/App.tsx:335–459](../../src/App.tsx#L335-L459) · [src/engine/poseVisionService.ts:78–92](../../src/engine/poseVisionService.ts#L78-L92) |
| Baseline B — 원본 프레임 ID·PTS 검증 러너 | 영상 ID·프레임 ID·표시 PTS를 보존하고 PTS를 기준으로 `timestampMs` 및 `elapsedSetSec`를 공급한다. 동일 영상 프레임의 재전달이나 누락을 기록하고 원본 표시 순서로 처리한다. 모델·필터·규정 프로필·판정 임계값과 엔진 내부 시간 처리 정책은 기준 커밋 그대로 사용한다. | 첫 프레임의 기본 간격, 엔진 간격 제한, 필터 시간 처리와 정지 누적은 기준 구현에 맡긴다. 프레임별 원본 PTS·좌표·엔진에 준 시각·판정 이벤트를 기록하고, 누락·같은 PTS의 별도 프레임·세트 경계 처리 방침을 명시한다. [src/engine/kettlebellRefereeEngine.ts:253–266](../../src/engine/kettlebellRefereeEngine.ts#L253-L266) · [src/engine/oneEuroFilter.ts:51–64](../../src/engine/oneEuroFilter.ts#L51-L64) |

동일 원본 영상·독립 라벨·세트 경계·보정값·연맹·모드를 사용하고, 모델 및 delegate 차이가 생기면 실행 기록에 남긴다. A와 B 사이의 전체 차이를 보고한 뒤, 동일한 프레임과 저장된 포즈 좌표를 A의 기록된 입력 시각과 B의 PTS로 각각 재생해 **입력 스케줄 영향**을 따로 측정한다. 프레임 선택과 포즈 추론 차이도 별도로 집계한다. 개선 모델은 B와 동일한 입력 계약과 설정에서 별도 결과로 보고한다. Baseline A와 B는 향후 구현 계획이며, Task 005에서 실행한 것은 합성 좌표 특성화 테스트다. [검증 스크립트](../../validation/characterization/phase5a-baseline.ts)

실행별로 기준선 이름, 커밋·모델 해시, 영상·라벨 식별자, 입력 시각 정책, 환경 및 결과 파일을 같은 실행 명세에 기록한다. 결과는 A·B·개선 모델별로 독립 보관하고 비교 표에서 같은 원본 영상과 라벨 판본을 연결한다.
