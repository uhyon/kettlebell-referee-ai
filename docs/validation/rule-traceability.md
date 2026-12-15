# Phase 5-B IUKL/WKSF 규정 추적성 대조

기준 커밋은 `main`의 `f7dbef61e26fd6fa32343317c68c2bac258d4bbc`이며 확인일은 2026-12-16이다. 범위는 [아키텍처 감사 6절](architecture-audit.md#6-iuklwksf-구현과-phase-5-b-대조-항목)의 대조 항목과 [문제 등록부](issue-register.md)의 RULE-001~004다. 이 문서는 코드를 바꾸지 않는다. 수정이 필요한 점은 각 표의 비고, [9절](#9-rule-001004-결론), [10절](#10-사용자-결정-필요)에 적었다.

이 문서의 판정은 규정 원문의 **문언**과 코드의 대응만 다룬다. 실제 심판의 운용 관행, 대회별 Competition Regulations, 공식 번역본 이외의 언어판은 확인하지 않았다. "일치"는 원문 조건과 코드 경로가 같은 방향이라는 뜻이며, 판정 정확도나 공식 적합성을 보증하지 않는다.

## 1. 원문 출처

| 항목 | IUKL | WKSF |
| --- | --- | --- |
| 발행 주체 | International Union of Kettlebell Lifting (원문 머리말) | World Kettlebell Sport Federation (WKSF, 원문 p.18 서명란) |
| 문서명 | *International Rules of Judging the Kettlebell Competitions* (p.1) | 표지: *International Rules of Referring to Competitions WKSF* (p.1). 본문 제목: *International Rules for the Procedure and the Management of Competitions* (p.2) |
| 판본 | 판본 번호 표기 없음. 시행일 2025-01-01을 판본 식별자로 사용 | "WKSF Regulation for the 2023-2027 Season" (p.18) |
| 승인일 | **원문에 없음**. 5.1은 심판위원회 승인 주체만 정하고 문서 승인일은 없다 | 2023-03-21 WKSF Executive Committee 승인, 2024-12-31 개정·승인 (p.18) |
| 시행일 | 2025-01-01 ("effective from 01.01.2025", p.1) | **원문에 없음**. 적용 기간 표기는 2023–2027 시즌뿐 |
| 원문 URL | https://mail.giri-iukl.com/assets/files/Book_International-Rules-v.2025_eng.pdf | https://wksf.site/wp-content/uploads/2025/07/WKSF-Rules-English-2023-2027-UPDATE.pdf |
| 로컬 사본 (저장소 밖, 미커밋) | `C:\Users\uhyon\dev\kettlebell-rules\IUKL-2025.pdf` | `C:\Users\uhyon\dev\kettlebell-rules\WKSF-2023-2027.pdf` |
| SHA-256 | `4a71edfb30a8a76428d2c9a8b15e3f99f4c08d9bf83174006f8d20c54e72fd12` | `af4e911daf1e438fa9a802af36d5042844aa4e7fef7aa0f506706d0a646e0d5a` |
| 분량 / 대상 장 | 21쪽 / 6장 경기 수행 규칙 6.1–6.36 (p.14–19) | 18쪽 / 11장 경기 수행 규칙 11.1–11.21 (p.13–17) |
| PDF 메타데이터 (참고) | 생성·수정 2025-03-19 (Word). 승인일로 쓰지 않는다 | 생성·수정 2025-07-11 (Word 2016). 승인일로 쓰지 않는다 |

- 텍스트는 `pdftotext` 4.06(xpdf)의 `-layout` 모드로 추출했다. 모든 쪽에 텍스트 레이어가 있었다. 두 문서 모두 인쇄된 쪽 번호와 PDF 쪽 번호가 같다.
- 로컬 사본이 확인일 현재 URL의 파일과 같은지는 다시 내려받아 비교하지 않았다. 재현할 때는 위 해시로 사본을 식별한다.
- IUKL 원문에는 **6.8이 두 번** 나온다(p.15). 경기 후 케틀벨을 내려놓는 의무가 6.8(a), 저크 시작 자세가 6.8(b)다.
- WKSF 영문판은 번역 품질 때문에 의미가 모호한 문장이 많다. 예를 들어 "scaffold"는 플랫폼, "rise"는 반복, "oscillation"은 스윙으로 읽었다. 모호한 문장은 추측하지 않고 [8절](#8-해석-필요-항목)에 해석 필요로 남겼다.
- WKSF 11장의 1팔 마라톤 부속 규정(p.16)에는 조항 번호가 없다. 이 문서에서는 `11.17-부속`으로 표기한다.

## 2. 판정 기준과 표기

정방향 대조와 조항 문자열 정합성에는 다음 판정을 쓴다.

| 판정 | 의미 |
| --- | --- |
| 일치 | 원문의 조건·제재와 코드 경로가 같은 방향이다. 수치 임계값은 별도 [4절](#4-수치-임계값)에서 판정한다 |
| 불일치 | 원문이 명확히 다르게 정하거나, 인용한 조항 번호가 다른 내용을 가리킨다 |
| 원문에 없음 | 해당 연맹 원문에서 근거 조항을 찾지 못했다. 코드의 조건·수치·제재는 구현 정책 또는 휴리스틱이다 |
| 해석 필요 | 원문이 모호하거나 조항끼리 충돌해 판정이 해석에 따라 갈린다. [8절](#8-해석-필요-항목)에 해석별 차이를 적었다 |
| 확인 불가 | 원문 추출 상태 등으로 내용을 확정하지 못했다 |

역방향 대조에는 다음 분류를 쓴다: **구현됨**(조항의 판정 관련 요소마다 코드 경로가 있음; 정확성은 별개), **일부 구현**, **미구현**, **관절 좌표로 관측 불가**, **판정과 무관**.

코드 위치 약칭: **엔진** = [src/engine/kettlebellRefereeEngine.ts](../../src/engine/kettlebellRefereeEngine.ts), **프로필** = [src/engine/ruleProfiles.ts](../../src/engine/ruleProfiles.ts), **App** = [src/App.tsx](../../src/App.tsx). 줄 번호는 기준 커밋 기준이다. 종목 약칭: 2-KB 저크는 `JERK/DOUBLE`, 원암 저크는 `JERK/SINGLE`, LC는 롱사이클이다.

## 3. 정방향 대조표

아키텍처 감사 6절의 다섯 구분을 따른다. 각 행의 비고에 영향받는 문제 ID를 적었다.

### 3.1 인정·노카운트

| ID | 연맹·종목 | 원문 조항 (쪽) | 원문 요지 | 코드 위치·동작 | 판정 | 비고·문제 ID |
| --- | --- | --- | --- | --- | --- | --- |
| F-01 | IUKL 전 종목 | 6.9 (p.15), 6.19 (p.17), 6.26 (p.18) | 상단 고정 시 팔·몸통·다리가 펴지고 정지해야 하며 선수는 심판을 향한다. 스내치는 몸통 굽힘·비틂 불가 | [엔진:894–947](../../src/engine/kettlebellRefereeEngine.ts#L894-L947), [1172–1218](../../src/engine/kettlebellRefereeEngine.ts#L1172-L1218): 팔꿈치·무릎·몸통 각도, 손목 속도, 220 ms 누적 후 VALID | 일치 | 수치는 원문에 없음(4절). "심판을 향함"은 검사하지 않는다. RULE-001 |
| F-02 | WKSF 전 종목 | 11.5 (p.13), 11.9 (p.14), 11.14 (p.15) | 모든 신체 부위가 정지하면 계수. 고정은 뚜렷하게 보이는 정지. 저크는 다리와 케틀벨이 몸 평면과 평행한 한 선 위 | 같은 경로. 정지는 작업 손목 속도로만, 스내치는 자유 손 속도를 추가로 본다 | 일치 | "모든 신체 부위 정지"는 손목 속도로 대리한다. 다리–케틀벨 정렬은 미검사. RULE-001 |
| F-03 | 양 연맹 JERK/LC | IUKL 6.8(b)·6.11 (p.15), 6.16 (p.16), 6.28 (p.18), 6.34 (p.19). WKSF 11.9·11.11 (p.14) | 시작 자세(가슴 거치, 팔 밀착, 다리 신전)와 랙 정지가 없으면 노카운트 | [엔진:757–812](../../src/engine/kettlebellRefereeEngine.ts#L757-L812), [851–854](../../src/engine/kettlebellRefereeEngine.ts#L851-L854): 랙 구역에서 140 ms 누적이 없으면 `NO_RACK_FIXATION` | 일치 | 140 ms는 원문에 없음 |
| F-04 | 양 연맹 전 종목 | IUKL 6.11, 6.16, 6.23, 6.28, 6.34. WKSF 11.11, 11.16 | 동작 중 멈춤 후 밀어올림(push press)이나 프레스는 노카운트. WKSF 저크는 "멈춤이 있는 동작"도 별도 사유 | [엔진:864–876](../../src/engine/kettlebellRefereeEngine.ts#L864-L876), [1144–1164](../../src/engine/kettlebellRefereeEngine.ts#L1144-L1164): 굽은 팔꿈치로 85 ms 정체하면 `PRESS_OUT` | 일치 | 85 ms·각도 컷오프는 휴리스틱 |
| F-05a | IUKL JERK/LC | 6.11 (p.15), 6.16 (p.16), 6.28 (p.18), 6.34 (p.19) | 첫 딥에서 팔이 몸에서 떨어지면 노카운트 | [엔진:814–828](../../src/engine/kettlebellRefereeEngine.ts#L814-L828): 무릎 < 160°, 이격 > 0.36이 70 ms 지속되면 `FIRST_DIP_ARM_SEP` | 일치 | 수치는 휴리스틱. RULE-004 |
| F-05b | WKSF JERK/LC | 11.9–11.12 (p.14) | 첫 딥 팔 분리 조항이 없다 | 같은 검사가 WKSF에서도 실행되고 이벤트에는 `IUKL §6.11`이 기록된다 ([엔진:1312–1315](../../src/engine/kettlebellRefereeEngine.ts#L1312-L1315)) | 원문에 없음 | 다른 연맹 조항의 교차 적용. RULE-004 |
| F-06a | WKSF JERK/LC DOUBLE | 11.11 (p.14), LC는 11.12로 저크 규정 준용 | 케틀벨을 번갈아 들거나 동시에 "hold down"하지 않으면 노카운트 | [엔진:856–862](../../src/engine/kettlebellRefereeEngine.ts#L856-L862): 상승 중 손목 높이 차 > 0.35가 75 ms 지속되면 `ASYMMETRIC_LIFT` | 일치 | 상승 비대칭만 본다. "hold down"의 뜻은 해석 필요(I-12). RULE-004 |
| F-06b | IUKL JERK/LC DOUBLE | 6.9–6.18 | 교대·비동시 거상 노카운트 조항이 없다. 기타 위반은 6.12/6.17에 따라 경고 | 같은 검사가 IUKL에서도 노카운트를 내고 `WKSF §11.11`을 기록한다 | 원문에 없음 | IUKL에 적용하려면 노카운트가 아니라 "기타 위반 경고"로 볼 여지가 있다(D-09). RULE-004 |
| F-07a | WKSF 전 종목 | 11.8 (p.13); 11.9·11.12·11.14의 "poor joint mobility" 문장 | 선천적으로 팔꿈치가 다 펴지지 않는 선수는 시작 전에 심판과 jury에 알린다. 그 경우 고정이 뚜렷해야 한다 | [엔진:426–432](../../src/engine/kettlebellRefereeEngine.ts#L426-L432): 개인 보정값이 있으면 `max(145, 보정값 − 6)`°를 기준으로 쓴다 | 일치 | 개념은 대응한다. 사전 신고 기록은 없고 145°·−6°는 휴리스틱. RULE-001 |
| F-07b | IUKL 전 종목 | 6.9, 6.19, 6.26 | 팔꿈치 신전 제한 예외 조항이 없다 | 같은 보정이 IUKL에서도 기준을 낮춘다 | 원문에 없음 | strict IUKL에서 보정을 허용할지 결정 필요(D-12) |
| F-08 | IUKL 스내치·JERK/SINGLE | 6.19 (p.17), 6.26 (p.18) | 고정 순간 자유 손도 정지 | 스내치만 자유 손 속도 ≤ 0.72를 검사한다 ([엔진:1176–1178](../../src/engine/kettlebellRefereeEngine.ts#L1176-L1178)). 원암 저크·LC는 검사하지 않는다 | 불일치 | 원암 저크 고정 판정에 자유 손 조건이 빠졌다. RULE-001 |

### 3.2 JERK / LONG_CYCLE

| ID | 연맹·종목 | 원문 조항 (쪽) | 원문 요지 | 코드 위치·동작 | 판정 | 비고·문제 ID |
| --- | --- | --- | --- | --- | --- | --- |
| F-10 | IUKL JERK/LC | 6.10 (p.15), 6.15 (p.16), 6.27 (p.18), 6.33 (p.19) | 케틀벨을 어깨(어깨 관절)에 올려 두면 STOP | [엔진:710–755](../../src/engine/kettlebellRefereeEngine.ts#L710-L755): 어깨 관절 거치 대리 지표가 650 ms 누적되면 STOP | 일치 | 시간 기준으로 6.12 경고와 나누는 방식은 해석 필요(I-03) |
| F-11 | IUKL JERK/LC | 6.12 (p.16), 6.17 (p.16), 6.29 (p.18), 6.35 (p.19) | 상단에서 랙으로 내리는 중 어깨에 걸쳐 멈추면 경고(옐로카드) | [엔진:720–739](../../src/engine/kettlebellRefereeEngine.ts#L720-L739): `DESCENT_TO_RACK` 단계에서 200–620 ms면 주기당 1회 경고 | 일치 | 200/620 ms는 휴리스틱. 경고가 해당 반복을 무효로 하는지는 I-01. RULE-001 |
| F-12 | WKSF JERK/LC | 11.10 (p.14), 11.13 (p.14) | 어깨 관절에 기대 쉬면 STOP. 저크는 운동 시작 시 처음 가슴에 올린 직후는 예외 | [엔진:741–752](../../src/engine/kettlebellRefereeEngine.ts#L741-L752): 360 ms면 STOP. 명시적인 시작 예외 분기는 없다 | 해석 필요 | 첫 랙 구역 진입 전에는 검사가 꺼져 있어 예외가 우연히 일부 적용된다. 예외 범위는 I-10. RULE-001 |
| F-13a | IUKL JERK | 6.10 (p.15), 6.27 (p.18) | 가슴에서 hanging 자세로 내리거나 플랫폼에 내리면 STOP | [엔진:579–594](../../src/engine/kettlebellRefereeEngine.ts#L579-L594): 최저 손목 높이 < −0.92 몸통이면 `BELOW_BELT_DROP` STOP. 원암이고 손 전환이 남아 있으면 면제 | 해석 필요 | IUKL은 "벨트선"이 아니라 "hanging 자세"로 쓴다(I-04). 원암 면제는 I-14 |
| F-13b | WKSF JERK | 11.10 (p.14) | 케틀벨이 벨트 높이 아래로 떨어지면 STOP | 같은 경로 | 일치 | −0.92는 벨트 높이의 대리 휴리스틱. 원암 면제는 I-14 |
| F-14 | 양 연맹 JERK/LC | IUKL 6.10, 6.15, 6.27, 6.33. WKSF 11.10, 11.13 | 케틀벨을 플랫폼에 내리거나 기대면 STOP | [엔진:470–497](../../src/engine/kettlebellRefereeEngine.ts#L470-L497): 손목+0.19 몸통이 발목 기준선에 90 ms 닿으면 STOP | 일치 | 케틀벨이 아닌 손목 위치로 추정하는 대리 지표 |
| F-15 | 양 연맹 전 종목 | IUKL 6.7 (p.15). WKSF 11.7 (p.13), 11.10, 11.13, 11.15 | 선수가 플랫폼을 벗어나면 STOP. WKSF는 신체 일부가 플랫폼에 닿아도 STOP | 코드 경로 없음. 프로필 WKSF 저크 요약은 "플랫폼 이탈 또는 바닥 접촉 시 Stop!"이라고 안내한다 ([프로필:55](../../src/engine/ruleProfiles.ts#L55)) | 불일치 | UI 안내와 구현이 다르다. 발목 좌표로 일부 관측 가능. RULE-001 |
| F-16a | IUKL LC | 6.15 (p.16), 6.33 (p.19) | 가슴에서 스윙으로 내리는 중 손이나 케틀벨을 다리에 기대 지지하면 STOP | [엔진:596–618](../../src/engine/kettlebellRefereeEngine.ts#L596-L618): 허벅지 높이 구간 저속 320 ms면 `THIGH_REST_SUPPORT` STOP | 일치 | 대리 지표. 조항 번호는 오기(5절 E-10) |
| F-16b | WKSF LC | 11.12–11.13 (p.14) | 다리 지지 조항은 없다. 가장 가까운 것은 다리 사이에 "dangling"한 채 쉬면 STOP | 같은 경로가 `WKSF §11.12`로 STOP | 원문에 없음 | 휴식 금지(11.13) 해석으로 포섭할지 결정 필요 |
| F-17 | WKSF LC | 11.13 (p.14) | 케틀벨을 다리 사이에 늘어뜨린 채 쉬면 STOP | LC에는 행잉 휴식 검사가 없다(스내치만 있음) | 불일치 | 미구현. RULE-001 |
| F-18 | 양 연맹 LC | IUKL 6.14 (p.16), 6.32 (p.19). WKSF 11.12 (p.14) | 매 반복 후 내려서 다리 사이(IUKL은 옆도 허용)로 스윙한 뒤 클린한다. WKSF는 무릎 뒤 dead point까지 | [엔진:620–708](../../src/engine/kettlebellRefereeEngine.ts#L620-L708): 스윙 최저점을 지나야 다음 반복 판정이 열린다 | 일치 | 스윙 없이 다시 저크하면 이벤트 없이 계수만 안 된다. 원문도 제재를 따로 정하지 않는다 |
| F-19a | IUKL LC | 6.14–6.17 (p.16) | 하강 중 랙 경유를 명시적으로 요구하거나 제재하는 조항은 없다. 6.15·6.17 문장은 "상단→랙→스윙" 경로를 전제한다 | [엔진:626–642](../../src/engine/kettlebellRefereeEngine.ts#L626-L642): 랙 경유 생략이면 WARNING, 이미 인정한 점수 유지 | 해석 필요 | I-08. RULE-002 |
| F-19b | WKSF LC | 11.13 (p.14) | 하강 또는 상승 중 케틀벨이 어깨에 닿지 않으면 STOP으로 읽힌다 | 같은 경로가 WARNING. UI 요약은 노카운트로 안내 ([프로필:71](../../src/engine/ruleProfiles.ts#L71)) | 해석 필요 | 문언대로면 STOP이므로 코드와 UI 둘 다 다르다(I-09). RULE-002 |
| F-20a | IUKL JERK/LC SINGLE | 6.25 (p.18), 6.31 (p.19) | 시작 자세에서 자유 손은 지지 없이 둔다. 노카운트 목록(6.28·6.34)에는 자유 손 접촉이 없다 | [엔진:830–840](../../src/engine/kettlebellRefereeEngine.ts#L830-L840): 자유 손이 몸에 근접하면 `FREE_HAND_CONTACT` 노카운트 | 해석 필요 | I-13 |
| F-20b | WKSF JERK/LC SINGLE | 11.9–11.13. 11.17-부속(p.16)은 마라톤 저크에서 자유 팔 접촉을 노카운트로 정한다 | 클래식(10분) 원암 저크·LC의 자유 손 규정은 없다 | 같은 경로 | 원문에 없음 | 마라톤 부속 규정을 클래식에 준용할지 결정 필요(I-13) |

### 3.3 추가 스윙·손 전환

| ID | 연맹·종목 | 원문 조항 (쪽) | 원문 요지 | 코드 위치·동작 | 판정 | 비고·문제 ID |
| --- | --- | --- | --- | --- | --- | --- |
| F-21 | IUKL LC | 6.18 (p.16), 6.36 (p.19). 일반 원칙 6.6 (p.15) | 클린 전에 연속 두 번 스윙하면 해당 반복은 노카운트이고 레드카드와 "Stop" | [엔진:647–689](../../src/engine/kettlebellRefereeEngine.ts#L647-L689): 첫 발생은 WARNING, 재발이나 3회 이상이면 STOP | 불일치 | 문언은 첫 발생부터 레드카드다. "warn"이라는 단어 때문에 해석 여지가 있다(I-05). RULE-001 |
| F-22 | WKSF LC | 11.12–11.13 (p.14) | dead point로의 스윙과 랙 복귀는 반복당 1회. 1회를 넘으면 STOP | [엔진:655–664](../../src/engine/kettlebellRefereeEngine.ts#L655-L664): STOP. 단 원암이면 손 전환 직후 2번째 스윙을 면제 | 일치 | 면제의 근거는 클래식 규정에 없다(I-14). RULE-001 |
| F-23 | IUKL LC SINGLE | 6.31–6.36 (p.19) | 원암 LC 절에는 손 전환 조항이 없다(6.30은 원암 저크 절) | 손 전환 직후 스윙 면제가 연맹 분기보다 먼저 적용된다 ([엔진:650–655](../../src/engine/kettlebellRefereeEngine.ts#L650-L655)) | 원문에 없음 | I-14. RULE-001 |
| F-24 | IUKL 스내치 | 6.21, 6.24 (p.17) | 같은 손으로 두 번 스윙하면 경고, 반복하거나 연속 2회를 넘으면 STOP. 첫 손의 추가 스윙은 6.21에 따라 "Switch!" | [엔진:1082–1104](../../src/engine/kettlebellRefereeEngine.ts#L1082-L1104): 손과 무관하게 세트당 첫 연속 2회는 경고, 이후는 STOP | 해석 필요 | 첫 손에 6.21(Switch)과 6.24(경고) 중 무엇을 적용할지(I-06). RULE-001 |
| F-25 | WKSF 스내치 | 11.15 (p.15) | 두 고정 사이 스윙이 1회를 넘으면 STOP. 단 손 바꾸기 **전**의 이중 스윙·행잉은 "CHANGE HAND" 명령, 불응하면 STOP | [엔진:1071–1081](../../src/engine/kettlebellRefereeEngine.ts#L1071-L1081): 손 전환 직후 2번째 스윙만 면제하고 나머지는 즉시 STOP | 해석 필요 | 이어 읽으면 첫 손의 이중 스윙에도 STOP을 내는 것이 다르다. 다만 원문은 마침표로 문장이 끊겨 있다(I-16). 손 전환 직후 면제는 어느 읽기로도 원문에 없다. RULE-001·RULE-004 |
| F-26 | WKSF 스내치 | 11.14 (p.15) | 시작 단계 스윙 금지. "START" 후 스윙 1회면 CHANGE HAND, 그대로 계속하면 STOP | 코드 경로 없음 | 불일치 | 미구현. RULE-001 |
| F-27 | 양 연맹 SINGLE | IUKL 6.20 (p.17), 6.30 (p.18). WKSF 11.14 (p.15) | 손 바꿈은 1회. 초과 시 제재는 두 원문 모두 명시하지 않는다 | [엔진:336–358](../../src/engine/kettlebellRefereeEngine.ts#L336-L358): 2회째 전환이면 `MULTIPLE_HAND_SWITCH` STOP | 원문에 없음 | 1회 제한은 일치하고 STOP 제재는 구현 정책이다. 원암 LC의 1회 제한은 IUKL 원문에 없다 |
| F-28 | 양 연맹 | IUKL 1.3 (p.3). WKSF 1.2 (p.3), 11.17 (p.15), 2.2 (p.6) | IUKL은 12분 다회 전환을 스내치에만 둔다. WKSF는 마라톤(30·60분 이상)에서 다회 전환을 허용하고, 12분 원암 스내치(OAS 12')도 있다 | [App:1279–1292](../../src/App.tsx#L1279-L1292): 12분·30분 다회 전환 옵션을 모든 종목에 제공 | 해석 필요 | I-15. RULE-001 |

### 3.4 SNATCH

| ID | 연맹·종목 | 원문 조항 (쪽) | 원문 요지 | 코드 위치·동작 | 판정 | 비고·문제 ID |
| --- | --- | --- | --- | --- | --- | --- |
| F-30 | IUKL 스내치 | 6.21 (p.17) | 첫 손으로 어깨에 내리거나 올려 두면 "Switch!" 후 둘째 손으로 계속 | [엔진:1033–1046](../../src/engine/kettlebellRefereeEngine.ts#L1033-L1046): 330 ms 거치 시 SWITCH | 일치 | 조항 번호는 오기(E-27) |
| F-31 | IUKL 스내치 | 6.22 (p.17) | 둘째 손으로 어깨(팔)에 올려 두면 STOP | [엔진:1048–1057](../../src/engine/kettlebellRefereeEngine.ts#L1048-L1057): STOP | 일치 | 조항 번호는 오기(E-28) |
| F-32 | WKSF 스내치 | 11.15 (p.15) | 케틀벨이 어깨에 기대면 STOP(손 구분 없음) | 같은 경로가 첫 손에서도 STOP | 일치 | — |
| F-33a | IUKL 스내치 | 6.22 (p.17) | 케틀벨을 플랫폼에 "put"하면 STOP. 스윙 중 스침에 관한 문장은 없다 | [엔진:479–493](../../src/engine/kettlebellRefereeEngine.ts#L479-L493): 스침 허용 없이 90 ms 접촉이면 STOP | 해석 필요 | I-07. RULE-004 |
| F-33b | WKSF 스내치 | 11.15 (p.15) | 플랫폼에 기대면 STOP. 스윙 중 닿는 것은 실수가 아니다 | 스내치는 항상 스침을 허용하고, 260 ms 이상 저속 접촉이면 STOP. 스윙 상태는 확인하지 않는다 | 해석 필요 | "스윙 중"의 범위와 판별 방식(I-07). RULE-004 |
| F-34a | IUKL 스내치 | 6.19–6.24 (p.17) | 하단 행잉 휴식 조항이 없다 | [엔진:1001–1017](../../src/engine/kettlebellRefereeEngine.ts#L1001-L1017): 1,350 ms 행잉이면 `DANGLING_REST` STOP | 원문에 없음 | 6.24의 "기타 위반 → 경고"로 볼 여지가 있다. RULE-001 |
| F-34b | WKSF 스내치 | 11.15 (p.15) | 다리 사이에 늘어뜨려 쉬면 STOP. 단 손 바꾸기 전이면 CHANGE HAND | 같은 경로가 손 구분 없이 STOP | 해석 필요 | 이어 읽으면 첫 손에서 CHANGE HAND가 빠졌다(I-16). RULE-001 |
| F-35a | IUKL 스내치 | 6.23 (p.17) | 자유 손이 몸, 플랫폼, 케틀벨, 작업 손, 다리, 몸통에 닿으면 노카운트 | [엔진:1120–1142](../../src/engine/kettlebellRefereeEngine.ts#L1120-L1142): 자유 손이 몸통·다리 선분이나 작업 손목에 근접하면 노카운트 | 일치 | 플랫폼 접촉은 보지 않는다. 대리 지표 |
| F-35b | WKSF 스내치 | 11.15, 11.16 (p.15) | 상단 고정 시 자유 손이 케틀벨을 만지면 STOP. 그 밖의 자유 손 접촉은 노카운트(손 바꾸는 순간 제외) | 높이 > 0.55에서 케틀벨 근접이면 STOP, 그 외 노카운트. 손 전환 예외는 없다 | 일치 | 손 전환 순간 예외가 없다. 프로필 요약은 STOP을 안내하지 않는다(P-21). RULE-004 |

### 3.5 제재·운영

| ID | 연맹·종목 | 원문 조항 (쪽) | 원문 요지 | 코드 위치·동작 | 판정 | 비고·문제 ID |
| --- | --- | --- | --- | --- | --- | --- |
| F-40 | IUKL | 5.14 (p.12), 6.5–6.6 (p.15) | 노카운트도 옐로카드로 표시한다. 그 밖의 실수는 옐로카드 경고. 계속 위반하거나 경고가 많으면 STOP과 레드카드. 6.5: 경고를 주는 경우 해당 반복은 계수하지 않는다 | [엔진:1285–1336](../../src/engine/kettlebellRefereeEngine.ts#L1285-L1336): NO_COUNT와 WARNING 모두 `yellowCards` 증가. WARNING은 계수에 영향이 없다 | 해석 필요 | 6.5의 "경고 시 노카운트"를 어디까지 적용할지(I-01). RULE-001·RULE-002 |
| F-41 | IUKL | 5.14 (p.12), 6.10·6.15·6.22·6.27·6.33 | "기술적 준비 부족(경고 다수)"이면 STOP. 횟수는 정하지 않는다 | [엔진:1338–1354](../../src/engine/kettlebellRefereeEngine.ts#L1338-L1354): strict에서 옐로카드 5장이면 STOP | 해석 필요 | 5는 원문에 없음. 노카운트 포함 여부는 I-02. RULE-001 |
| F-42 | WKSF | 9.17 (p.12), 11.6 (p.13) | 플랫폼 심판의 명령은 계수, "DO NOT COUNT", "STOP"(스내치는 "CHANGE HAND")뿐이다. 경고·옐로카드·누적 종료 개념이 없다 | 같은 카드 체계와 5장 누적 STOP, `SKIPPED_RACK_DESCENT` 등 WARNING 이벤트를 WKSF에도 적용 | 원문에 없음 | RULE-001·RULE-002 |
| F-43 | 양 연맹 | — | 연습 모드에 관한 조항은 없다 | [엔진:1364–1375](../../src/engine/kettlebellRefereeEngine.ts#L1364-L1375): coaching은 STOP을 WARNING으로 바꾼다 | 원문에 없음 | 앱 정책. 경기 판정과 구분해 표시해야 한다 |
| F-44a | IUKL | 6.3 (p.14) | "Start!" 전에 케틀벨을 들면 "Stop, 내려놓고 운동을 시작하라"고 명령. 다른 제재나 카운트다운 재시작은 적혀 있지 않다 | [엔진:230–251](../../src/engine/kettlebellRefereeEngine.ts#L230-L251), [App:201–238](../../src/App.tsx#L201-L238), [427–432](../../src/App.tsx#L427-L432): 카메라 입력만 한 프레임 손 높이로 검출. FALSE_START 기록, 제재 없음, 1,400 ms 후 5초 카운트다운 재시작 | 해석 필요 | 무제재는 일치. 카운트다운 재시작은 원문에 없다. 파일 영상은 검사하지 않는다. RULE-003 |
| F-44b | WKSF | 11.1 (p.13) | IUKL 6.3과 같은 취지. 명령 주체는 main judge | 같은 경로. 이벤트 조항은 `WKSF §11.5`, 배너는 `IUKL §6.3` 고정 | 불일치 | 근거 조항은 11.1이다(E-03, A-01). RULE-003 |
| F-45 | 양 연맹 | IUKL 6.1 (p.14). WKSF 11.1 (p.13) | 5-4-3-2-1 카운트다운 후 "Start" | [App:334–358](../../src/App.tsx#L334-L358) | 일치 | — |
| F-46 | 양 연맹 | IUKL 6.4 (p.14–15). WKSF 11.3–11.4 (p.13) | 제한 시간 10분. 종료 시 "Stop", 이후 반복은 계수하지 않는다 | 기본 600 s, 종료 시 "Stop! Time is up"과 판정 중지 ([App:404–414](../../src/App.tsx#L404-L414)) | 일치 | — |
| F-47a | IUKL | 6.4 (p.14) | 1분마다 시간 안내. 9분 이후 50·30·10·5초와 이후 매초 | [App:375–403](../../src/App.tsx#L375-L403): 매분 안내, 남은 50·30·10·5·4·3·2·1초 | 일치 | "50 seconds"를 남은 시간으로 읽었다(I-11) |
| F-47b | WKSF | 11.3 (p.13) | 매분 안내. 9분 이후 "30 seconds, 50 seconds", 마지막 5초는 매초 | 같은 경로(IUKL 순서) | 해석 필요 | 순서상 경과 시간(9:30, 9:50)일 수 있다(I-11). RULE-001 |
| F-48a | WKSF | 1.6 (p.3–4) | 바이애슬론 = 저크 1점 + 스내치 0.5점. 저크나 스내치가 0이면 최종 점수 불인정. 저크 0이면 스내치 출전 불가 | [App:625–628](../../src/App.tsx#L625-L628): 저크 0이면 0점. 스내치 0이어도 저크 점수를 합산 | 불일치 | 스내치 0 처리 누락. RULE-001 |
| F-48b | IUKL | 1.3, 1.5 (p.3) | 클래식 바이애슬론은 종목 목록에만 있다. 0.5 환산은 all-around(1.5)에만 명시 | 같은 공식을 IUKL에도 적용 | 원문에 없음 | IUKL 바이애슬론 공식의 근거 문서(대회 요강 등)가 필요하다 |
| F-49 | 양 연맹 | IUKL 6.4 (p.14), 1.3. WKSF 1.2 (p.3) | IUKL은 10분(스내치 12분 다회 전환 포함). WKSF는 3·5·10·12·30·60분·3시간 | [App:1279–1292](../../src/App.tsx#L1279-L1292): 10분, 5분, 1분(테스트), 12분 다회, 30분 다회 | 해석 필요 | 5분·30분은 IUKL 원문에 없다. 1분은 테스트로 표시되어 있다. I-15 |
| F-50 | 양 연맹 | IUKL 1.3 (p.3), 4.2 (p.9). WKSF 1.4 (p.3), 7.3 (p.9) | IUKL 8–40 kg, WKSF 8–48 kg. WKSF 색: 8 Blue, 12 Brown, 16 Yellow, 20 Violet, 24 Green, 28 Orange, 32 Red | [App:1299–1316](../../src/App.tsx#L1299-L1316): 8–32 kg, 8 Pink, 12 Blue | 불일치 | WKSF 기준 8·12 kg 색 표기가 다르다. IUKL 색표는 추출 레이아웃이 깨져 대응을 확정하지 못했다(G-11). 판정에는 영향 없음 |

## 4. 수치 임계값

두 원문에는 관절 각도, 정지 시간(ms), 정규화 높이·속도에 관한 수치가 **전혀 없다**. 원문은 "straightened", "motionless", "visible stop", "numerous warnings" 같은 정성 표현만 쓴다. 따라서 아래의 코드 수치는 모두 **원문에 없음 → 구현 휴리스틱**이며, 근거 자료와 검증 데이터 범위를 별도로 기록해야 한다(AGENTS.md 4절).

| ID | 값 | 위치 | 의미·단위 | 원문 대응 표현 | 판정 |
| --- | --- | --- | --- | --- | --- |
| T-01 | 220 ms | [프로필:8](../../src/engine/ruleProfiles.ts#L8), [24](../../src/engine/ruleProfiles.ts#L24) | 상단 고정 누적 시간 | IUKL 6.9 "motionless", WKSF 11.9 "visible stop" | 원문에 없음 → 휴리스틱 |
| T-02 | 140 ms | 프로필:9, 25 | 시작 랙 정지 누적 시간 | IUKL 6.11 "fixation in the starting position", WKSF 11.11 "technical stop in the rack" | 원문에 없음 → 휴리스틱 |
| T-03 | 166° | 프로필:10, 26 | 무보정 팔꿈치 신전 기준 | "straightened" | 원문에 없음 → 휴리스틱. UI는 같은 기준을 **165°**로 안내한다(G-06~G-08) |
| T-04 | 165° (랙은 163°) | 프로필:11, 27; [엔진:802](../../src/engine/kettlebellRefereeEngine.ts#L802) | 무릎 신전 기준 | "legs straightened" | 원문에 없음 → 휴리스틱 |
| T-05 | 13° | 프로필:12, 28 | 최대 몸통 기울기 | IUKL 6.19 몸통 굽힘·비틂 금지 | 원문에 없음 → 휴리스틱 |
| T-06 | 0.48 몸통/s | 프로필:13, 29 | 고정 중 최대 손목 속도 | "motionless" | 원문에 없음 → 휴리스틱 |
| T-07 | 0.72 몸통/s | 프로필:14, 30 | 고정 중 자유 손 최대 속도 | IUKL 6.19 "free hand ... motionless" | 원문에 없음 → 휴리스틱 |
| T-08 | 5장 | 프로필:15, 31 | strict 경고 누적 종료 한도 | IUKL "numerous/multiple warnings"; WKSF 해당 개념 없음 | 원문에 없음 → 휴리스틱 |
| T-09 | 0.35 | [엔진:19](../../src/engine/kettlebellRefereeEngine.ts#L19), 22 | 각도 계산의 z 가중 | — | 원문에 없음 → 휴리스틱 |
| T-10 | `max(145°, 보정 − 6°)` | [엔진:430–432](../../src/engine/kettlebellRefereeEngine.ts#L430-L432) | 개인 보정 시 팔꿈치 기준 | WKSF 11.8 사전 신고(수치 없음) | 원문에 없음 → 휴리스틱 |
| T-11 | −0.45 몸통, 1프레임 | [엔진:238](../../src/engine/kettlebellRefereeEngine.ts#L238) | 부정 출발 손 높이 기준 | IUKL 6.3·WKSF 11.1 "lifts kettlebell from the platform" | 원문에 없음 → 휴리스틱 |
| T-12 | 1,400 ms | [App:228–233](../../src/App.tsx#L228-L233) | 부정 출발 후 카운트다운 재개 지연 | 원문은 재개 절차를 정하지 않는다 | 원문에 없음 → 휴리스틱 |
| T-13 | +0.19 몸통, 90 ms, 260 ms·속도 < 0.7 | [엔진:476–482](../../src/engine/kettlebellRefereeEngine.ts#L476-L482) | 케틀벨 바닥 접촉 추정, 즉시/휴식 STOP | "put/rest on the platform" | 원문에 없음 → 휴리스틱 |
| T-14 | −0.92 몸통 | [엔진:580](../../src/engine/kettlebellRefereeEngine.ts#L580) | 벨트선 아래 하강 | WKSF "below the level of the belt", IUKL "hanging position" | 원문에 없음 → 휴리스틱 |
| T-15 | −0.96~−0.62, 속도 < 0.36, 320 ms | [엔진:597–605](../../src/engine/kettlebellRefereeEngine.ts#L597-L605) | 허벅지 지지 | IUKL 6.15 "on the legs for support" | 원문에 없음 → 휴리스틱 |
| T-16 | LC −0.98/−0.82, 스내치 −0.95/−0.80 | [엔진:622](../../src/engine/kettlebellRefereeEngine.ts#L622), [705](../../src/engine/kettlebellRefereeEngine.ts#L705), [1064](../../src/engine/kettlebellRefereeEngine.ts#L1064), [1116](../../src/engine/kettlebellRefereeEngine.ts#L1116) | 스윙 최저점 진입/해제 | WKSF "dead point behind the knees" | 원문에 없음 → 휴리스틱 |
| T-17 | IUKL 200–620 ms 경고, 650 ms STOP; WKSF 360 ms STOP | [엔진:724–741](../../src/engine/kettlebellRefereeEngine.ts#L724-L741) | 어깨 머무름·거치 | IUKL "pause/lingers", "placing on the shoulders"; WKSF "resting on the shoulder joints" | 원문에 없음 → 휴리스틱 |
| T-18 | 70 ms | [엔진:771](../../src/engine/kettlebellRefereeEngine.ts#L771) | LC 하강 중 랙 경유 인정 | 원문에 없음(I-08, I-09) | 원문에 없음 → 휴리스틱 |
| T-19 | 무릎 < 160°, 이격 > 0.36, 70 ms | [엔진:815–826](../../src/engine/kettlebellRefereeEngine.ts#L815-L826) | 첫 딥 팔 분리 | IUKL "arms separate from the body" | 원문에 없음 → 휴리스틱 |
| T-20 | 0.135 몸통, 95 ms | [엔진:832–834](../../src/engine/kettlebellRefereeEngine.ts#L832-L834), [1122–1126](../../src/engine/kettlebellRefereeEngine.ts#L1122-L1126) | 자유 손 접촉 근접 | "touches" | 원문에 없음 → 휴리스틱 |
| T-21 | 0.35·75 ms; 상단 ≤ 0.22 | [엔진:857–860](../../src/engine/kettlebellRefereeEngine.ts#L857-L860), [898](../../src/engine/kettlebellRefereeEngine.ts#L898) | 양손 비대칭 | WKSF "alternate", "simultaneously" | 원문에 없음 → 휴리스틱 |
| T-22 | `min(152°, 기준 − 6°)`, 85 ms | [엔진:865–874](../../src/engine/kettlebellRefereeEngine.ts#L865-L874) | 프레스 아웃 | "pause ... press" | 원문에 없음 → 휴리스틱 |
| T-23 | 1,350 ms | [엔진:1004](../../src/engine/kettlebellRefereeEngine.ts#L1004) | 스내치 행잉 휴식 | WKSF "dangling ... to rest"; IUKL 조항 없음 | 원문에 없음 → 휴리스틱 |
| T-24 | 330 ms, 쿨다운 1,400 ms | [엔진:1029–1031](../../src/engine/kettlebellRefereeEngine.ts#L1029-L1031) | 스내치 어깨 거치 | "placed/leans on a shoulder" | 원문에 없음 → 휴리스틱 |
| T-25 | 0.21 몸통, 높이 > 0.55 | [엔진:1123–1127](../../src/engine/kettlebellRefereeEngine.ts#L1123-L1127) | WKSF 상단 자유 손–케틀벨 접촉 STOP | WKSF "in the upper position" | 원문에 없음 → 휴리스틱 |
| T-26 | 900 ms | [엔진:649](../../src/engine/kettlebellRefereeEngine.ts#L649), [1070](../../src/engine/kettlebellRefereeEngine.ts#L1070) | 스윙 반칙 쿨다운 | — | 원문에 없음 → 휴리스틱 |

원문에 수치가 있는 항목은 다음과 같다.

| ID | 코드 값 | 위치 | 원문 수치 (조항·쪽) | 판정 |
| --- | --- | --- | --- | --- |
| T-30 | 5초 카운트다운 | [App:334–358](../../src/App.tsx#L334-L358) | 5-4-3-2-1 (IUKL 6.1 p.14, WKSF 11.1 p.13) | 일치 |
| T-31 | 기본 600 s | [App:60](../../src/App.tsx#L60) | 10분 (IUKL 6.4, WKSF 11.3) | 일치 |
| T-32 | 남은 50·30·10·5–1초 | [App:394](../../src/App.tsx#L394) | IUKL 6.4: 50·30·10·5초와 매초. WKSF 11.3: 30·50초와 마지막 5초 | IUKL 일치, WKSF 해석 필요(I-11) |
| T-33 | 저크 ×1.0, 스내치 ×0.5 | [App:625–628](../../src/App.tsx#L625-L628) | WKSF 1.6 1점/0.5점. IUKL은 all-around(1.5)에만 1/2 환산 | WKSF 계수 일치(0점 처리 불일치, F-48a). IUKL 원문에 없음 |
| T-34 | 손 바꿈 1회 | [엔진:349](../../src/engine/kettlebellRefereeEngine.ts#L349) | IUKL 6.20·6.30, WKSF 11.14 | 일치(제재는 F-27) |
| T-35 | 300 s, 720 s, 1800 s | [App:1289–1293](../../src/App.tsx#L1289-L1293) | IUKL: 10분과 스내치 12분만. WKSF 1.2: 5·12·30분 포함 | WKSF 일치, IUKL 원문에 없음(F-49) |
| T-36 | (사용 안 함) | — | 플랫폼 크기 IUKL ≥ 1.25 × 1.25 m (4.1), WKSF 1.5 × 1.5 m (7.1) | 플랫폼 이탈 검출 미구현(F-15) |

## 5. 조항 문자열 정합성

코드와 UI에 있는 `§` 인용을 모두 원문과 대조했다. 대상은 엔진 42건, 프로필 UI 요약 22건, App 6건으로 모두 70건이다. 엔진은 호출 위치와 연맹 분기별로 한 행씩 적었고, 같은 위치의 주석과 문자열은 한 행으로 합쳤다. "올바른 조항"은 원문 내용으로 찾은 대응 조항이다. 대응 조항이 없으면 "—"로 둔다.

**요약:** 70건 중 일치 32건, 불일치 31건, 해석 필요 5건, 원문에 없음 2건이다. "일치"에도 비고에 종목 한정이나 누락 항목을 적은 경우가 있다. IUKL 인용이 어긋나는 주된 이유는 세 가지다.

1. 스내치 조항 번호가 원문보다 2씩 작다. 원문은 6.19 수행 방법, 6.20 손 바꿈 1회, 6.21 Switch, 6.22 STOP, 6.23 노카운트, 6.24 경고 순이다.
2. LC 조항 6.15(STOP)·6.16(노카운트)·6.17(경고)·6.18(추가 스윙)이 서로 엇갈려 인용된다.
3. LC와 원암 종목(6.25–6.36)에도 2-KB 저크 조항(6.9–6.12)을 그대로 쓴다.

### 5.1 엔진 (`kettlebellRefereeEngine.ts`)

| ID | 줄 | 인용 | 사용 맥락 | 원문 해당 조항의 내용 | 올바른 조항 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| E-01 | [228](../../src/engine/kettlebellRefereeEngine.ts#L228) | `IUKL §6.3` (주석) | 부정 출발 검출기 설명 | 6.3 Start 전 거상 | IUKL 6.3 | 일치 |
| E-02 | [249](../../src/engine/kettlebellRefereeEngine.ts#L249) | `IUKL §6.3` | FALSE_START, IUKL | 6.3 Start 전 거상 | IUKL 6.3 | 일치 |
| E-03 | 249 | `WKSF §11.5` | FALSE_START, WKSF | 11.5는 정확한 반복의 계수 | WKSF 11.1 | 불일치 |
| E-04 | [356](../../src/engine/kettlebellRefereeEngine.ts#L356) | `IUKL §6.18` | MULTIPLE_HAND_SWITCH STOP, SINGLE 전 종목 | 6.18은 LC 클린 전 연속 스윙 | 스내치 6.20, 원암 저크 6.30, 원암 LC — | 불일치 |
| E-05 | 356 | `WKSF §11.14` | 같은 맥락, WKSF | 11.14 스내치 손 바꿈 1회 | 스내치 11.14. 저크·LC는 — | 일치 (스내치 한정. 초과 시 STOP 제재는 원문에 없음, F-27) |
| E-06 | [491](../../src/engine/kettlebellRefereeEngine.ts#L491) | `IUKL §6.10/6.20` | PLATFORM_DROP STOP, 전 종목 | 6.10은 저크 STOP(플랫폼 포함), 6.20은 스내치 손 바꿈 1회 | 저크 6.10, LC 6.15, 스내치 6.22, 원암 6.27/6.33 | 불일치 |
| E-07 | 491 | `WKSF §11.10/11.15` | 같은 맥락, WKSF | 11.10 저크 STOP, 11.15 스내치 STOP | 저크 11.10, LC 11.13, 스내치 11.15 | 불일치 (LC 조항 누락) |
| E-08 | [579](../../src/engine/kettlebellRefereeEngine.ts#L579), [591](../../src/engine/kettlebellRefereeEngine.ts#L591) | `IUKL §6.10` | BELOW_BELT_DROP STOP, JERK | 6.10 가슴에서 hanging 자세로 하강 | 2-KB 6.10, 원암 6.27 | 일치 (원암은 6.27. 내용 해석은 I-04) |
| E-09 | 579, 591 | `WKSF §11.10` | 같은 맥락, WKSF | 11.10 벨트 아래로 떨어짐 | WKSF 11.10 | 일치 |
| E-10 | [596](../../src/engine/kettlebellRefereeEngine.ts#L596), [613](../../src/engine/kettlebellRefereeEngine.ts#L613) | `IUKL §6.16` | THIGH_REST_SUPPORT STOP, LC | 6.16은 LC 노카운트 사유 | 2-KB 6.15, 원암 6.33 | 불일치 |
| E-11 | 613 | `WKSF §11.12` | 같은 맥락, WKSF | 11.12 LC 수행 방법. 다리 지지 조항 없음 | — (가장 가까운 것은 11.13 행잉 휴식) | 원문에 없음 |
| E-12 | [637](../../src/engine/kettlebellRefereeEngine.ts#L637) | `IUKL §6.14` | SKIPPED_RACK_DESCENT WARNING, LC | 6.14 매 클린 전 스윙. 랙 경유는 명시 없음 | — (I-08) | 해석 필요 |
| E-13 | 637 | `WKSF §11.12` | 같은 맥락, WKSF | 11.12 dead point와 랙 복귀는 반복당 1회 | 11.13 마지막 항목(어깨 미접촉 STOP, I-09) | 불일치 |
| E-14 | [663](../../src/engine/kettlebellRefereeEngine.ts#L663) | `WKSF §11.12` | DOUBLE_SWING STOP, LC | 11.12 반복당 1회 스윙 | 11.12와 11.13(STOP 제재) | 일치 (11.13 병기 권장) |
| E-15 | [675](../../src/engine/kettlebellRefereeEngine.ts#L675), [685](../../src/engine/kettlebellRefereeEngine.ts#L685) | `IUKL §6.15` | DOUBLE_SWING 경고·STOP, LC | 6.15는 LC STOP 목록(어깨, 다리 지지, 낙하) | 2-KB 6.18, 원암 6.36 | 불일치 |
| E-16 | [736](../../src/engine/kettlebellRefereeEngine.ts#L736) | `IUKL §6.12` | SHOULDER_LINGER WARNING, JERK·LC | 6.12 2-KB 저크 하강 중 어깨 머무름 경고 | 2-KB 저크 6.12, LC 6.17, 원암 저크 6.29, 원암 LC 6.35 | 불일치 (2-KB 저크에서만 맞음) |
| E-17 | [750](../../src/engine/kettlebellRefereeEngine.ts#L750) | `IUKL §6.10` | SHOULDER_CONTACT STOP, JERK·LC | 6.10 2-KB 저크 어깨 거치 STOP | 2-KB 저크 6.10, LC 6.15, 원암 6.27/6.33 | 불일치 (2-KB 저크에서만 맞음) |
| E-18 | 750 | `WKSF §11.10` | 같은 맥락, WKSF | 11.10 저크 어깨 관절 휴식 STOP | 저크 11.10, LC 11.13 | 불일치 (LC 조항 누락) |
| E-19 | [814](../../src/engine/kettlebellRefereeEngine.ts#L814) | `IUKL §6.11` (주석) | 첫 딥 검사 설명 | 6.11 첫 딥 팔 분리 노카운트 | IUKL 6.11 (LC 6.16, 원암 6.28/6.34) | 일치 (주석. WKSF 적용 문제는 E-39) |
| E-20 | [856](../../src/engine/kettlebellRefereeEngine.ts#L856) | `WKSF §11.11` (주석) | 비대칭 검사 설명 | 11.11 교대·비동시 노카운트 | WKSF 11.11 | 일치 (주석. IUKL 적용 문제는 E-40) |
| E-21 | [943](../../src/engine/kettlebellRefereeEngine.ts#L943) | `IUKL §6.9` | VALID, JERK | 6.9 상단 고정 조건 | 2-KB 6.9, 원암 6.26 | 일치 (원암은 6.26) |
| E-22 | [942](../../src/engine/kettlebellRefereeEngine.ts#L942) | `IUKL §6.13` | VALID, LC | 6.13 저크 규정 준용 | IUKL 6.13 (원암 LC는 대응 조항 없음) | 일치 |
| E-23 | [946](../../src/engine/kettlebellRefereeEngine.ts#L946) | `WKSF §11.9` | VALID, JERK | 11.9 저크 고정 조건 | WKSF 11.9 | 일치 |
| E-24 | [945](../../src/engine/kettlebellRefereeEngine.ts#L945) | `WKSF §11.12` | VALID, LC | 11.12 저크 규정 준용 | WKSF 11.12 | 일치 |
| E-25 | [1012](../../src/engine/kettlebellRefereeEngine.ts#L1012) | `IUKL §6.17` | DANGLING_REST STOP, 스내치 | 6.17은 LC 하강 중 어깨 경고 | — (IUKL 스내치에 행잉 휴식 조항 없음) | 불일치 |
| E-26 | 1012 | `WKSF §11.15` | 같은 맥락, WKSF | 11.15 행잉 휴식 STOP(손 바꾸기 전에는 CHANGE HAND) | WKSF 11.15 | 일치 (제재 차이는 F-34b) |
| E-27 | [1044](../../src/engine/kettlebellRefereeEngine.ts#L1044) | `IUKL §6.19` | SWITCH, 스내치 첫 손 어깨 | 6.19 스내치 수행 방법 | IUKL 6.21 | 불일치 |
| E-28 | [1056](../../src/engine/kettlebellRefereeEngine.ts#L1056) | `IUKL §6.20` | SHOULDER_CONTACT STOP, 스내치 | 6.20 손 바꿈 1회 | IUKL 6.22 | 불일치 |
| E-29 | 1056 | `WKSF §11.15` | 같은 맥락, WKSF | 11.15 어깨 기댐 STOP | WKSF 11.15 | 일치 |
| E-30 | [1079](../../src/engine/kettlebellRefereeEngine.ts#L1079) | `WKSF §11.15` | DOUBLE_SWING STOP, 스내치 | 11.15 두 고정 사이 스윙 1회 초과 STOP | WKSF 11.15 | 일치 (제재 차이는 F-25) |
| E-31 | [1092](../../src/engine/kettlebellRefereeEngine.ts#L1092), [1102](../../src/engine/kettlebellRefereeEngine.ts#L1102) | `IUKL §6.22` | DOUBLE_SWING 경고·STOP, 스내치 | 6.22 스내치 STOP 목록 | IUKL 6.24 (첫 손은 6.21 검토) | 불일치 |
| E-32 | [1134](../../src/engine/kettlebellRefereeEngine.ts#L1134) | `WKSF §11.15` | 상단 자유 손–케틀벨 STOP | 11.15 상단에서 자유 손이 케틀벨에 닿으면 STOP | WKSF 11.15 | 일치 |
| E-33 | [1217](../../src/engine/kettlebellRefereeEngine.ts#L1217) | `IUKL §6.17` | VALID, 스내치 | 6.17은 LC 경고 | IUKL 6.19 | 불일치 |
| E-34 | 1217 | `WKSF §11.14` | VALID, 스내치 | 11.14 스내치 수행 방법 | WKSF 11.14 | 일치 |
| E-35 | [1300](../../src/engine/kettlebellRefereeEngine.ts#L1300) | `IUKL §6.21` | NO_COUNT 기본값, 스내치 | 6.21 첫 손 Switch | IUKL 6.23 | 불일치 |
| E-36 | [1301](../../src/engine/kettlebellRefereeEngine.ts#L1301) | `WKSF §11.16` | NO_COUNT 기본값, 스내치 | 11.16 스내치 노카운트 | WKSF 11.16 | 일치 |
| E-37 | [1303](../../src/engine/kettlebellRefereeEngine.ts#L1303) | `IUKL §6.11` | NO_COUNT 기본값, JERK·LC | 6.11 2-KB 저크 노카운트 | 2-KB 저크 6.11, LC 6.16, 원암 6.28/6.34 | 불일치 (2-KB 저크에서만 맞음) |
| E-38 | [1304](../../src/engine/kettlebellRefereeEngine.ts#L1304) | `WKSF §11.11` | NO_COUNT 기본값, JERK·LC | 11.11 저크 노카운트. LC는 11.12로 준용 | WKSF 11.11 | 일치 |
| E-39 | [1315](../../src/engine/kettlebellRefereeEngine.ts#L1315) | `IUKL §6.11` (연맹 무관 고정) | FIRST_DIP_ARM_SEP 노카운트 | IUKL에서는 6.11. WKSF에는 대응 조항 없음 | IUKL은 6.11/6.16/6.28/6.34. WKSF — | 불일치 (WKSF 판정에 IUKL 조항 기록. RULE-004) |
| E-40 | [1319](../../src/engine/kettlebellRefereeEngine.ts#L1319) | `WKSF §11.11` (연맹 무관 고정) | ASYMMETRIC_LIFT 노카운트 | WKSF 11.11. IUKL에는 대응 조항 없음 | WKSF 11.11. IUKL — | 불일치 (IUKL 판정에 WKSF 조항 기록. RULE-004) |
| E-41 | [1350](../../src/engine/kettlebellRefereeEngine.ts#L1350) | `IUKL §6.10/6.20` | WARNING_LIMIT_EXCEEDED STOP | 6.10 기술적 준비 부족 STOP(저크), 6.20 손 바꿈 | 저크 6.10, LC 6.15, 스내치 6.22, 원암 6.27/6.33. 5.14 병기 | 불일치 |
| E-42 | 1350 | `WKSF §11.6` | 같은 맥락, WKSF | 11.6은 "To not consider"와 "Stop" 명령. 경고 누적 개념 없음 | — | 원문에 없음 |

### 5.2 프로필 UI 요약 (`ruleProfiles.ts`)

| ID | 줄 | 인용·표시 | 원문 해당 조항의 내용 | 올바른 조항 | 판정 |
| --- | --- | --- | --- | --- | --- |
| P-01 | [45](../../src/engine/ruleProfiles.ts#L45) | IUKL 저크 "Rack 시작 정지 (§6.8)": 가슴 거치·팔 밀착·무릎 신전 | 6.8(b) 저크 시작 자세 | 6.8(b). 정지 누락 노카운트는 6.11 | 일치 (6.8 번호 중복 주의) |
| P-02 | [46](../../src/engine/ruleProfiles.ts#L46) | "노카운트 사유 (§6.11)": 프레스 아웃·첫 딥 팔 분리·정지 누락 | 6.11 세 사유 | 6.11 | 일치 |
| P-03 | [47](../../src/engine/ruleProfiles.ts#L47) | "하강 어깨 머무름 (§6.12)": 옐로카드 경고 | 6.12 첫 항목 | 6.12 | 일치 |
| P-04 | [48](../../src/engine/ruleProfiles.ts#L48) | "강제 종료 Stop! (§6.10)": 어깨 관절 거치 휴식·벨트선 아래 추락 | 6.10은 어깨 거치, hanging 자세나 플랫폼으로 하강, 기술적 준비 부족 | 6.10 | 해석 필요 ("벨트선"은 WKSF 표현. I-04) |
| P-05 | [52](../../src/engine/ruleProfiles.ts#L52) | WKSF 저크 "Rack 기술 정지 (§11.9)": 누락 시 즉시 Do Not Count | 11.9는 시작 자세. 랙 정지 누락 노카운트는 11.11 | 11.11 | 불일치 |
| P-06 | [53](../../src/engine/ruleProfiles.ts#L53) | "양손 대칭성 (§11.11)": 좌우 교대·비동시 거상 시 노카운트 | 11.11 교대, 비동시 "hold down" | 11.11 | 일치 ("hold down"은 I-12) |
| P-07 | [54](../../src/engine/ruleProfiles.ts#L54) | "강제 종료 Stop! (§11.10)": 어깨 관절 거치·벨트선 아래 추락 | 11.10 어깨(시작 예외), 플랫폼, 벨트 아래, 이탈 | 11.10 | 일치 (시작 예외와 이탈 항목 누락) |
| P-08 | [55](../../src/engine/ruleProfiles.ts#L55) | "플랫폼 규정 (§11.7)": 플랫폼 이탈 또는 바닥 접촉 시 Stop! | 11.7은 신체가 플랫폼에 닿거나 선수가 내려가면 STOP | 11.7 (케틀벨 바닥 접촉은 11.10) | 일치 (조항 내용은 맞다. 코드에 이탈 검출이 없다, F-15) |
| P-09 | [62](../../src/engine/ruleProfiles.ts#L62) | IUKL LC "전체 순환 (§6.13–14)": Clean → Rack 정지 → Jerk → Rack 경유 → Swing | 6.13 준용, 6.14 매 클린 전 스윙. 랙 경유는 명시 없음 | 6.13–6.14 | 해석 필요 (I-08) |
| P-10 | [63](../../src/engine/ruleProfiles.ts#L63) | "더블 스윙 (§6.15)": 1회 경고 · 재발/3회 시 Stop! | 6.15는 LC STOP 목록. 연속 스윙은 6.18이고 제재는 레드카드 STOP | 6.18 | 불일치 (번호와 제재 모두) |
| P-11 | [64](../../src/engine/ruleProfiles.ts#L64) | "다리 지지 휴식 (§6.16)": 허벅지 지지 즉시 Stop | 6.16은 LC 노카운트. 다리 지지 STOP은 6.15 | 6.15 | 불일치 |
| P-12 | [65](../../src/engine/ruleProfiles.ts#L65) | "바닥 접촉 (§6.13)": 즉시 Stop | 6.13은 준용 조항. 낙하 STOP은 6.15 | 6.15 | 불일치 |
| P-13 | [69](../../src/engine/ruleProfiles.ts#L69) | WKSF LC "클린 & 저크 (§11.12)": 무릎 뒤 백스윙 1회 → Rack 정지 → Jerk | 11.12 | 11.12 | 일치 |
| P-14 | [70](../../src/engine/ruleProfiles.ts#L70) | "추가 스윙 (§11.12)": 원암 손 전환 시 외 즉시 Stop | 1회 제한은 11.12, STOP은 11.13. 손 전환 예외는 클래식 규정에 없음 | 11.12–11.13 | 해석 필요 (I-14) |
| P-15 | [79](../../src/engine/ruleProfiles.ts#L79) | IUKL 스내치 "첫 손 어깨 거치 (§6.19)": Switch | 6.19 수행 방법 | 6.21 | 불일치 |
| P-16 | [80](../../src/engine/ruleProfiles.ts#L80) | "둘째 손 어깨 거치 (§6.20)": 즉시 Stop | 6.20 손 바꿈 1회 | 6.22 | 불일치 |
| P-17 | [81](../../src/engine/ruleProfiles.ts#L81) | "더블 스윙 (§6.22)": 1회 경고 · 재발/3회 시 Stop! | 6.22 STOP 목록 | 6.24 (첫 손은 6.21 검토) | 불일치 |
| P-18 | [82](../../src/engine/ruleProfiles.ts#L82) | "바닥 접촉 (§6.20)": 접촉 즉시 Stop | 6.20 손 바꿈 | 6.22 ("put on the platform") | 불일치 |
| P-19 | [86](../../src/engine/ruleProfiles.ts#L86) | WKSF 스내치 "어깨 거치 (§11.15)": 첫 손이어도 즉시 Stop | 11.15 어깨 기댐 STOP | 11.15 | 일치 |
| P-20 | [87](../../src/engine/ruleProfiles.ts#L87) | "추가 스윙 (§11.15)": 손 바꿈 직후 1회만 허용 · 그 외 즉시 Stop | 11.15는 손 바꾸기 전 이중 스윙에 CHANGE HAND를 명령한다. 손 바꿈 직후 허용은 명시 없음 | 11.14–11.15 | 불일치 |
| P-21 | [88](../../src/engine/ruleProfiles.ts#L88) | "자유 손 접촉 (§11.16)": 신체·케틀벨 접촉 시 Do Not Count | 11.16 노카운트. 단 상단에서 케틀벨 접촉은 11.15 STOP | 11.16과 11.15 | 일치 (상단 접촉 STOP 안내 누락. RULE-004) |
| P-22 | [89](../../src/engine/ruleProfiles.ts#L89) | "바닥 스침 (§11.15)": 스윙 중 스침 허용 · 내려놓으면 Stop | 11.15 | 11.15 | 일치 (코드에 스윙 상태 가드 없음, F-33b) |

`§` 없이 조항 의미를 안내하는 요약 2건도 참고로 대조했다(개수에는 넣지 않음).

| ID | 줄 | 표시 | 대조 결과 |
| --- | --- | --- | --- |
| P-S1 | [71](../../src/engine/ruleProfiles.ts#L71) | WKSF LC "Rack 생략 하강: 상단에서 Rack 정지 없이 스윙 직행 시 노카운트" | 코드는 WARNING이고, 원문 11.13 문언은 STOP으로 읽힌다. 셋이 모두 다르다(I-09, RULE-002) |
| P-S2 | [72](../../src/engine/ruleProfiles.ts#L72) | WKSF LC "바닥·다리 접촉: 바닥 접촉 또는 허벅지 지지 시 즉시 Stop" | 바닥은 11.13과 일치. 허벅지 지지는 WKSF 원문에 없음(F-16b) |

### 5.3 App (`App.tsx`)

| ID | 줄 | 인용·표시 | 맥락 | 대조 결과 | 판정 |
| --- | --- | --- | --- | --- | --- |
| A-01 | [218](../../src/App.tsx#L218) | 배너 "부정 출발 감지 (IUKL §6.3)" | 연맹과 무관하게 표시 | IUKL은 6.3, WKSF는 11.1이어야 한다. "5초 카운트다운 재시작"은 원문에 없음 | 불일치 (WKSF 선택 시. RULE-003) |
| A-02 | [375](../../src/App.tsx#L375) | 주석 "Official Competition Time Announcements (IUKL §6.4)" | 양 연맹 공통 시간 안내 | IUKL 6.4와 일치. WKSF 11.3은 순서 해석이 필요하다 | 일치 (IUKL. WKSF는 I-11) |
| A-03 | [428](../../src/App.tsx#L428) | 주석 "IUKL §6.3 False Start Detection" | 카메라 입력만 해당 | 6.3 내용과 일치. WKSF 대응 조항 11.1 누락 | 일치 |
| A-04 | [886](../../src/App.tsx#L886) | 카드 "부정 출발 감지 (IUKL §6.3) — … 5초 재카운트" | 연맹 무관 표시 | A-01과 같다 | 불일치 (WKSF 선택 시) |
| A-05 | [896](../../src/App.tsx#L896) | "Start! 구령 전 거상 시 부정 출발 재시작 (IUKL §6.3)" | 연맹 무관 표시 | 6.3은 내려놓고 "운동을 시작하라"고 명령한다. 재시작 절차는 원문에 없음 | 해석 필요 (F-44a) |
| A-06 | [1102](../../src/App.tsx#L1102) | 시뮬레이터 칩 "하강 어깨 머무름 (상단 인정 후 경고 §6.12)" | IUKL·JERK에서만 표시 ([1094](../../src/App.tsx#L1094)) | 6.12와 일치 | 일치 |

## 6. 역방향 대조

원문 조항에서 출발해 코드에 대응 경로가 있는지 분류했다. "구현됨"은 조항의 판정 요소마다 코드 경로가 있다는 뜻일 뿐, 조항 번호나 제재가 맞는지는 3·5절의 판정을 따른다. 6·11장 밖의 조항은 판정, 제재, 시간, 점수에 관한 것만 넣었다.

### 6.1 IUKL 6.1–6.36

| 조항 (쪽) | 요지 | 분류 | 코드 대응·비고 |
| --- | --- | --- | --- |
| 6.1 (p.14) | 5초 카운트다운 후 "Start!", 즉시 운동 시작 | 구현됨 | [App:334–358](../../src/App.tsx#L334-L358) |
| 6.2 (p.14) | 플랫폼에 늦으면 실격 | 판정과 무관 | 앱은 입장 절차를 다루지 않는다 |
| 6.3 (p.14) | Start 전 거상 시 내려놓고 시작하라고 명령 | 일부 구현 | 카메라 입력만 검출하고 카운트다운을 재시작한다(F-44a) |
| 6.4 (p.14–15) | 10분, 매분 안내, 9분 후 50·30·10·5초와 매초, 종료 후 계수 안 함 | 구현됨 | F-46, F-47a |
| 6.5 (p.15) | 위반 시 옐로카드 경고, 이때 반복은 계수 안 함 | 일부 구현 | 경고는 계수에 영향이 없다(I-01) |
| 6.6 (p.15) | 규정한 경우 STOP과 레드카드. 반복 위반(예: 스윙 1회 초과) 후 STOP | 일부 구현 | LC 추가 스윙은 첫 발생에 경고만 준다(F-21) |
| 6.7 (p.15) | 플랫폼을 벗어나면 STOP | 미구현 | 발목 좌표로 일부 관측 가능(F-15) |
| 6.8(a) (p.15) | 경기 후 케틀벨을 플랫폼에 내려놓을 의무 | 판정과 무관 | 세트 종료 후 절차 |
| 6.8(b) (p.15) | 저크 시작 자세: 가슴 거치, 팔 밀착, 다리 신전 | 구현됨 | 랙 구역·무릎·속도 조건(F-03) |
| 6.9 (p.15) | 상단 고정 시 팔·몸통·다리 신전과 정지, 심판을 향함 | 일부 구현 | 심판 방향은 미검사(F-01) |
| 6.10 (p.15) | STOP: 기술적 준비 부족, 어깨 거치, hanging·플랫폼 하강 | 구현됨 | 경고 누적, 어깨 거치, 벨트선, 바닥 접촉 경로 |
| 6.11 (p.15) | 노카운트: 멈춤 후 프레스, 시작·상단 고정 없음, 첫 딥 팔 분리 | 구현됨 | PRESS_OUT, NO_RACK_FIXATION, NO_FIXATION, FIRST_DIP_ARM_SEP |
| 6.12 (p.16) | 경고: 하강 중 어깨 머무름, 6.10 밖의 기타 위반 | 일부 구현 | 어깨 머무름만 있다. "기타 위반" 범주는 체계화되어 있지 않다 |
| 6.13 (p.16) | LC는 저크 규정 준용 | 구현됨 | 같은 FSM을 쓴다 |
| 6.14 (p.16) | 매 반복 후 내리고 다리 사이나 옆으로 스윙한 뒤 클린 | 구현됨 | 스윙 최저점을 지나야 다음 계수가 열린다(F-18) |
| 6.15 (p.16) | LC STOP: 준비 부족, 어깨 거치, 하강 중 다리 지지, 플랫폼 낙하 | 구현됨 | 각 경로가 있으나 조항 번호가 다르다(E-10 등) |
| 6.16 (p.16) | LC 노카운트: 6.11과 같은 세 사유 | 구현됨 | 인용은 6.11로 기록된다(E-37) |
| 6.17 (p.16) | LC 경고: 하강 중 어깨 멈춤, 6.15 밖의 기타 위반 | 일부 구현 | 6.12와 같다 |
| 6.18 (p.16) | LC 클린 전 연속 두 번 스윙: 노카운트와 레드카드 STOP | 일부 구현 | 검출은 하지만 첫 발생은 경고(F-21) |
| 6.19 (p.17) | 스내치는 한 동작. 팔·다리·몸통 신전과 정지, 자유 손 정지, 심판 방향, 몸통 굽힘·비틂 금지, 내릴 때 몸통에 닿지 않기 | 일부 구현 | "한 동작"과 하강 중 몸통 접촉, 심판 방향은 미검사 |
| 6.20 (p.17) | 손 바꿈은 1회 | 구현됨 | 2회째 STOP(제재는 원문에 없음, F-27) |
| 6.21 (p.17) | 첫 손 어깨 거치나 추가 스윙이면 "Switch!" | 일부 구현 | 어깨 거치만 Switch, 추가 스윙은 경고(I-06) |
| 6.22 (p.17) | 스내치 STOP: 준비 부족, 둘째 손 어깨 거치, 플랫폼에 놓기 | 구현됨 | 경로는 있으나 바닥 "놓기"를 접촉으로 해석한다(I-07) |
| 6.23 (p.17) | 스내치 노카운트: 프레스, 고정 없음, 자유 손 접촉 | 구현됨 | 자유 손–플랫폼 접촉은 미검사(F-35a) |
| 6.24 (p.17) | 경고: 같은 손 두 번 스윙. 반복 또는 2회 초과는 STOP. 6.22 밖의 기타 위반 | 일부 구현 | 스윙 경로는 있고 "기타 위반" 범주는 없다 |
| 6.25 (p.18) | 원암 저크 시작 자세: 한 손 가슴, 팔 밀착, 자유 손 지지 없음, 다리 신전 | 일부 구현 | 자유 손은 근접 대리 지표로만 본다(I-13) |
| 6.26 (p.18) | 원암 저크 상단 고정: 자유 손도 정지, 심판 방향 | 일부 구현 | 자유 손 정지를 검사하지 않는다(F-08) |
| 6.27 (p.18) | 원암 저크 STOP: 준비 부족, 어깨 거치, hanging·플랫폼 하강 | 구현됨 | 손 전환 면제가 있다(I-14) |
| 6.28 (p.18) | 원암 저크 노카운트: 6.11과 같은 세 사유 | 구현됨 | 인용은 6.11 |
| 6.29 (p.18) | 원암 저크 경고: 하강 중 어깨 머무름, 기타 위반 | 일부 구현 | 6.12와 같다 |
| 6.30 (p.18) | 원암 저크 손 바꿈은 1회, 방법 무관 | 일부 구현 | 손목 높이로 전환을 추정한다. 1회 제한은 있다 |
| 6.31 (p.19) | 원암 LC 시작 자세(6.25와 같음) | 일부 구현 | 6.25와 같다 |
| 6.32 (p.19) | 원암 LC: 매 반복 후 스윙하고 클린 | 구현됨 | F-18 |
| 6.33 (p.19) | 원암 LC STOP: 준비 부족, 어깨 거치, 다리 지지, 플랫폼 | 구현됨 | 인용은 6.10/6.16 등으로 기록된다 |
| 6.34 (p.19) | 원암 LC 노카운트: 6.11과 같은 세 사유 | 구현됨 | 인용은 6.11 |
| 6.35 (p.19) | 원암 LC 경고: 하강 중 어깨 머무름, 기타 위반 | 일부 구현 | 6.12와 같다 |
| 6.36 (p.19) | 원암 LC 클린 전 연속 두 번 스윙: 노카운트와 레드카드 STOP | 일부 구현 | F-21과 같고, 손 전환 직후 면제가 붙는다(F-23) |

### 6.2 IUKL의 다른 장

| 조항 (쪽) | 요지 | 분류 | 코드 대응·비고 |
| --- | --- | --- | --- |
| 1.3 (p.3) | 프로그램: 2-KB 저크·LC, 스내치(손 바꿈 1회), 스내치 12분 다회 전환, 클래식 바이애슬론, all-around, 릴레이 | 일부 구현 | all-around와 릴레이는 없다. 12분 다회 전환은 모든 종목에 열려 있다(F-28) |
| 1.5 (p.3) | all-around는 정확한 반복 수로 정하고 스내치는 양손 합의 절반 | 미구현 | — |
| 2.18 (p.8) | 들기를 돕는 장비 금지(벨트로 팔꿈치 지지 포함) | 관절 좌표로 관측 불가 | 장비 식별 불가 |
| 2.19 (p.8) | 들기 중 말하기·큰 감정 표현 금지 | 관절 좌표로 관측 불가 | 오디오 입력이 꺼져 있다 |
| 2.20 (p.8) | 케틀벨을 고의로 떨어뜨리기 금지 | 관절 좌표로 관측 불가 | 고의성은 관측할 수 없다. 낙하 자체는 F-14 |
| 2.21 (p.8) | 2.9–2.20 위반 시 경고, 경기 배제 가능 | 관절 좌표로 관측 불가 | 대상 위반 대부분이 관측 범위 밖이다 |
| 4.1 (p.9) | 플랫폼 1.25 × 1.25 m 이상 | 미구현 | 플랫폼 경계 모델이 없다(F-15) |
| 5.14 (p.12) | 플랫폼 심판: 계수, 노카운트·경고는 옐로카드, 반복 위반·경고 다수면 STOP과 레드카드 | 구현됨 | F-40, F-41 |
| 7.6 (p.20–21) | 릴레이: 카운트다운, 구간 교대 "Change/Switch!", 교대 전후 반복 불인정 | 미구현 | — |

### 6.3 WKSF 11.1–11.17

| 조항 (쪽) | 요지 | 분류 | 코드 대응·비고 |
| --- | --- | --- | --- |
| 11.1 (p.13) | 5초 카운트다운 후 "Start". Start 전 거상 시 main judge가 내려놓고 시작하라고 명령 | 일부 구현 | 카운트다운은 있다. 부정 출발 조항·배너가 IUKL로 기록된다(F-44b) |
| 11.2 (p.13) | 지각 시 출전 불가 | 판정과 무관 | — |
| 11.3 (p.13) | 10분. 매분 안내, 9분 후 30·50초, 마지막 5초 매초 | 일부 구현 | 안내 순서는 해석 필요(I-11) |
| 11.4 (p.13) | 10분 후 "Stop", 이후 반복 불인정 | 구현됨 | F-46 |
| 11.5 (p.13) | 모든 신체 부위가 정지하면 계수 선언 | 일부 구현 | 손목(스내치는 자유 손 포함) 속도로만 판단한다(F-02) |
| 11.6 (p.13) | 기술 위반 시 "To not consider", "Stop" 명령 | 구현됨 | NO_COUNT, STOP |
| 11.7 (p.13) | 신체 일부가 플랫폼에 닿거나 선수가 내려가면 STOP | 미구현 | 케틀벨 바닥 접촉만 있다(F-15) |
| 11.8 (p.13) | 팔꿈치 선천 제한은 시작 전에 신고 | 일부 구현 | 보정 기능은 있고 신고 절차·기록은 없다(F-07a) |
| 11.9 (p.14) | 저크 시작 자세와 상단 고정, 다리–케틀벨 정렬, 계수 후 하강 방법 자유, 뚜렷한 정지 | 일부 구현 | 다리–케틀벨 정렬은 미검사 |
| 11.10 (p.14) | 저크 STOP: 어깨 관절 휴식(시작 예외)·플랫폼, 벨트 아래, 플랫폼 이탈 | 일부 구현 | 이탈 미구현, 시작 예외 불명확(F-12) |
| 11.11 (p.14) | 저크 노카운트: 멈춤 있는 동작, 교대, 비동시, 랙 정지 없음, 상단 고정 없음, 프레스 | 일부 구현 | "hold down simultaneously"는 상승 비대칭만 본다(I-12) |
| 11.12 (p.14) | LC는 저크 규정 준용, 무릎 뒤 dead point, 반복당 스윙·랙 복귀 1회 | 구현됨 | F-18, F-22 |
| 11.13 (p.14) | LC STOP: 행잉 휴식, 스윙 1회 초과, 플랫폼, 어깨, 이탈, 어깨 미접촉 | 일부 구현 | 행잉 휴식·이탈 미구현. 어깨 미접촉은 WARNING(F-19b) |
| 11.14 (p.15) | 스내치: 한 동작, 정지, 다른 신체로 케틀벨 접촉 금지, 스윙 1회, 시작 스윙 시 CHANGE HAND, 손 바꿈 1회 | 일부 구현 | 시작 스윙 규칙과 "한 동작" 미구현(F-26) |
| 11.15 (p.15) | 스내치 STOP: 어깨, 플랫폼(스윙 중 스침 제외), 이탈, 행잉 휴식, 스윙 1회 초과, 상단 자유 손 접촉. 손 바꾸기 전 행잉·이중 스윙은 CHANGE HAND | 일부 구현 | 이탈 미구현, 손 바꾸기 전 CHANGE HAND 미구현(F-25, F-34b) |
| 11.16 (p.15) | 스내치 노카운트: 프레스, 고정 없음, 자유 팔·신체 접촉(손 바꾸는 순간 제외), 상승 중 손 바꿈 | 일부 구현 | 손 바꿈 예외와 상승 중 손 바꿈 검사 없음 |
| 11.17 (p.15) | 마라톤 등 다회 손 바꿈 종목은 클래식 규정과 같고 다회 전환만 허용 | 일부 구현 | 다회 전환 옵션이 있다(F-28) |

### 6.4 WKSF의 다른 조항

| 조항 (쪽) | 요지 | 분류 | 코드 대응·비고 |
| --- | --- | --- | --- |
| 11.17-부속 저크 (p.16) | 30·60분 이상: 팔 교체는 다리 사이로 반쯤 내렸다가 랙으로. 자유 팔이 랙의 케틀벨에 닿으면 노카운트 | 일부 구현 | 자유 손 근접 노카운트만 있다. 교체 방식은 미검사 |
| 11.17-부속 스내치 (p.16) | 교체 허용 방식, 상승 중 교체는 노카운트, 교체 중 어깨 접촉·자유 팔로 받치기는 STOP | 미구현 | — |
| 11.17-부속 LC (p.16) | 교체 허용 방식, 상승 중 교체는 노카운트 | 미구현 | — |
| 11.17-부속 보조 (p.16) | 10분마다 3분 보조. 보조자와 접촉하면 노카운트 | 관절 좌표로 관측 불가 | 단일 인체 추정이라 보조자를 추적하지 않는다 |
| 1.2 (p.3) | 경기 시간: 3·5·10·12·30·60분, 3시간 | 일부 구현 | 5·10·12·30분만 있다(F-49) |
| 1.6 (p.3–4) | 순위 점수, 바이애슬론 저크 1점 + 스내치 0.5점, 0점 규칙, 원암은 양손 합산 | 일부 구현 | 스내치 0점 처리 누락(F-48a) |
| 4.4 (p.7) | 수행 중 심판과 대화하면 실격 또는 STOP 가능 | 관절 좌표로 관측 불가 | — |
| 4.7 (p.7) | 들기를 돕는 보조 장치 금지 | 관절 좌표로 관측 불가 | — |
| 7.1 (p.8) | 플랫폼 1.5 × 1.5 m | 미구현 | F-15 |
| 9.17 (p.12) | 플랫폼 심판: 반복을 큰 소리로 세고 "DO NOT COUNT"를 선언하고 결과를 알림 | 구현됨 | 음성 계수와 노카운트 구령 |
| 11.21 (p.16–17) | 릴레이 진행: 카운트다운, 교대 "Change", 교대 후 이전 선수 반복 불인정 | 미구현 | — |

**분류 합계.** IUKL 6장 37행: 구현됨 17, 일부 구현 17, 미구현 1, 판정과 무관 2. WKSF 11장 17행: 구현됨 3, 일부 구현 12, 미구현 1, 판정과 무관 1. 다른 장의 20행은 각 표에 따로 분류했다.

## 7. "공인"·"공식"·"표준" 표현의 근거

요청된 6개 파일의 표현을 원문과 대조했다. 이름에 "공식"이 들어간 프로필 2건도 참고로 넣었다. 두 원문은 **각 연맹이 자체 경기에 쓰는 규정집**이다. 외부 기관의 인증이나 연맹 간 "국제 공인" 지위를 언급하지 않으며, 소프트웨어나 영상 판정 도구의 인정·인증 절차도 정하지 않는다. 따라서 이 앱이나 그 판정 기준을 "공인"이라고 부를 근거는 두 원문에 없다.

| ID | 위치 | 표현 | 원문 근거 | 판정 |
| --- | --- | --- | --- | --- |
| G-01 | [index.html:11](../../index.html#L11) | "IUKL 및 WKSF 국제 공인 규정에 기반해 … 실시간 판정" | 두 문서는 각 연맹 규정이다. "국제 공인" 지위, 앱의 규정 적합성 인증은 원문에 없다 | 원문에 없음 |
| G-02 | [index.html:13](../../index.html#L13) | `<title>` "공인 규정 케틀벨 스포츠 AI 심판" | 위와 같다. 앱이 공인받은 심판으로 읽힐 수 있다 | 원문에 없음 |
| G-03 | [public/manifest.webmanifest:4](../../public/manifest.webmanifest#L4) | "IUKL·WKSF 국제 공인 규정 기반" | 위와 같다 | 원문에 없음 |
| G-04 | [README.md:3](../../README.md#L3) | "국제 케틀벨 스포츠 공인 기술 규정 기반" | 위와 같다. 5절처럼 조항 인용 31건이 원문과 어긋나 "기반"이라는 표현도 현재로서는 검증되지 않았다 | 원문에 없음 |
| G-05 | [FieldReadinessModal.tsx:121](../../src/components/FieldReadinessModal.tsx#L121) | "팔꿈치 및 무릎 관절이 드러나는 복장 (IUKL/WKSF 공식 복장 기준)" | IUKL 2.15 (p.6): 무릎과 팔꿈치를 드러내야 한다. WKSF 5.1 (p.8): 소매가 팔꿈치를 덮으면 안 된다. 하의는 "over the knees shorts"로 모호하고, 무슬림 여성 선수는 긴 타이츠 등을 허용한다 | 해석 필요 (IUKL은 일치, WKSF 무릎 노출은 불명확하고 예외가 있다) |
| G-06 | [FieldReadinessModal.tsx:189](../../src/components/FieldReadinessModal.tsx#L189) | "국제 공인 표준 ≥165° (무보정)" | 두 원문 모두 각도 수치가 없다. 코드의 무보정 기준은 166°다(T-03) | 원문에 없음 (코드와도 불일치) |
| G-07 | [FieldReadinessModal.tsx:200](../../src/components/FieldReadinessModal.tsx#L200) | 버튼 "공인 165° 복원" | 위와 같다 | 원문에 없음 (코드와도 불일치) |
| G-08 | [App.tsx:1496](../../src/App.tsx#L1496) | 배너 "국제 공인 표준(165°)으로 복원" | 위와 같다 | 원문에 없음 (코드와도 불일치) |
| G-09 | [PostSetReportModal.tsx:115](../../src/components/PostSetReportModal.tsx#L115) | "{federation} 공인 ({kg}kg)" | 세트가 연맹의 공인을 받았다는 근거가 없다. 선택한 규정 프로필을 뜻한다면 표현을 바꿔야 한다 | 원문에 없음 |
| G-10 | [App.tsx:1299](../../src/App.tsx#L1299) | 라벨 "케틀벨 공인 중량" | 선택지 8–32 kg은 IUKL 1.3(8–40 kg)과 WKSF 1.4(8–48 kg)에 모두 있다. 36·40·48 kg은 빠져 있다 | 일치 (무게 목록 한정) |
| G-11 | [App.tsx:1308–1314](../../src/App.tsx#L1308-L1314) | "8 kg (Pink)", "12 kg (Blue)", "16 kg (Yellow · 표준)", "24 kg (Green · 표준)", "32 kg (Red · 프로)" | WKSF 7.3 (p.9): 8 Blue, 12 Brown, 16 Yellow, 20 Violet, 24 Green, 28 Orange, 32 Red. IUKL 4.2 (p.9) 색표는 RAL 코드 9개가 확인되지만 추출 레이아웃이 깨져 무게와의 대응을 확정하지 못했다. "표준"·"프로" 구분은 두 원문에 없다. WKSF 2.1의 연령·성별별 지정 무게가 가장 가까운 개념이다 | 불일치 (WKSF 8·12 kg 색). IUKL 색은 확인 불가. "표준"·"프로"는 원문에 없음 |
| G-12 | [App.tsx:1266](../../src/App.tsx#L1266) | "양손 더블 (2 KB · 클래식 표준)" | IUKL 1.3은 저크·LC를 2-KB 종목으로 정의한다. WKSF 1.4는 저크·LC를 한 팔 또는 두 팔로 정의한다 | 일치 (IUKL). WKSF는 해석 필요 |
| G-13 | [ruleProfiles.ts:6](../../src/engine/ruleProfiles.ts#L6), [22](../../src/engine/ruleProfiles.ts#L22) | 프로필 이름 "IUKL 공식 규정 (기본 표준)", "WKSF 공식 규정" | 프로필은 원문의 일부를 휴리스틱으로 구현했고 조항 인용 오류가 있다. "기본 표준"은 앱 기본값이라는 뜻이며 원문 근거는 없다 | 원문에 없음 (참고 대상) |
| G-14 | [ruleProfiles.ts:23](../../src/engine/ruleProfiles.ts#L23) | 배지 "WKSF 2023–2027" | p.18 "2023-2027 Season"과 일치한다. 2024-12-31 개정 승인본이라는 표시는 없다 | 일치 (참고 대상) |

[FieldReadinessModal.tsx:338](../../src/components/FieldReadinessModal.tsx#L338) 등 성능 공시 문구는 규정 근거가 아니라 합성 벤치마크에 관한 것이라 이 표의 범위 밖이다.

## 8. 해석 필요 항목

인용은 쟁점 구절만 원문 그대로 짧게 옮겼다. "현재 코드"는 기준 커밋의 동작이다.

| ID | 연맹·조항 (쪽) | 쟁점 구절 | 가능한 해석 | 해석별 판정 차이 | 현재 코드 |
| --- | --- | --- | --- | --- | --- |
| I-01 | IUKL 6.5 (p.15) | "(in this case, the lift is not counted)" | A: 옐로카드 경고를 받는 모든 위반은 그 반복을 무효로 한다. B: 6.11·6.16 등 노카운트 사유에 한정된 설명이고, 6.12·6.17의 경고는 계수에 영향이 없다 | A면 어깨 머무름, 랙 생략, 스윙 경고가 붙은 반복은 노카운트가 되어야 한다. B면 현재 코드와 같다 | B와 같다 (WARNING은 계수 유지) |
| I-02 | IUKL 5.14 (p.12), 6.10 (p.15) | "receives multiple warnings", "numerous warnings regarding the execution" | A: 6.12류 경고만 센다. B: 노카운트 옐로카드도 센다. 횟수는 두 해석 모두 심판 재량 | A면 노카운트가 많아도 STOP이 되지 않는다. B면 현재처럼 합산한다. 고정 한도 5는 어느 해석에서도 원문 근거가 없다 | B, 한도 5 |
| I-03 | IUKL 6.10 (p.15), 6.12 (p.16) | "placing the kettlebells on the shoulders" / "makes a pause /lingers keeping the bells on his/her shoulder" | A: 시간으로 구분한다(짧으면 경고, 길면 STOP). B: 단계로 구분한다(상단에서 랙으로 내려오는 중 멈춤은 경고, 랙에서 어깨 관절에 올려 쉬는 것은 STOP). C: 자세로 구분한다(팔꿈치를 벌려 어깨 관절에 걸치면 STOP) | A는 현재 코드다. B·C면 같은 지속 시간이라도 위치·자세에 따라 제재가 바뀐다 | A (200–620 ms 경고, 650 ms STOP) |
| I-04 | IUKL 6.10 (p.15), 6.27 (p.18) | "lowering of kettlebell(s) from a chest into a hanging position" | A: 팔을 펴고 늘어뜨린 hanging 자세까지 내린 경우. B: WKSF처럼 벨트선 아래로 내려간 경우 | 몸통 길이 기준 임계값(−0.92)의 의미와 UI 문구 "벨트선"이 바뀐다 | B에 가까운 휴리스틱 |
| I-05 | IUKL 6.18 (p.16), 6.36 (p.19), 6.6 (p.15) | "the judge will warn the athlete by showing a red card and command "Stop"", "after a repeated violation (ex.: doing more than one swing)" | A: 첫 발생부터 레드카드 STOP이고 그 반복은 노카운트("warn"은 번역 표현). B: 첫 발생은 경고, 재발 시 STOP | A면 현재 코드(F-21)와 UI 요약(P-10)이 둘 다 불일치한다. B면 현재 코드와 같지만 "red card"와 충돌한다 | B |
| I-06 | IUKL 6.21, 6.24 (p.17) | "(or will make an additional swing) while performing snatch by the first hand" / "if two swings are made by the same hand" | A: 첫 손의 추가 스윙은 6.21로 "Switch!", 6.24는 둘째 손에 적용한다. B: 6.24가 우선해 첫 손도 경고, 6.21은 선수가 스스로 바꾸는 경우를 설명한다 | A면 첫 손 추가 스윙에 경고 대신 SWITCH와 손 전환 1회 소진이 필요하다 | B |
| I-07 | IUKL 6.22 (p.17), WKSF 11.15 (p.15) | "if the kettlebell is put on the platform" / "touches the platform during oscillations is not considered a mistake" | IUKL A: 놓는 경우만 STOP이고 스윙 중 스침은 제재 없음. IUKL B: 모든 접촉이 STOP. WKSF: "oscillations" 범위를 스윙 최저점 근처로 한정할지, 스내치 중 모든 하강으로 볼지 | IUKL A면 90 ms 즉시 STOP이 과잉이다. WKSF는 스윙 상태 가드 유무에 따라 허용 범위가 달라진다 | IUKL B. WKSF는 가드 없이 항상 허용 |
| I-08 | IUKL 6.14–6.17 (p.16) | "while lowering kettlebells from the chest into the swing position" | A: 상단→랙→스윙 경로가 전제되므로 랙 생략은 6.17의 "기타 위반" 경고. B: 다음 반복의 시작 자세 고정이 없으므로 6.16 노카운트. C: 랙 경유 의무가 없다 | A는 현재 코드, B는 다음 반복 노카운트, C면 검사를 없앤다 | A |
| I-09 | WKSF 11.13 (p.14) | "The kettlebell does not touch the shoulder during the descent or ascent." | A: LC는 하강·상승 때 반드시 랙(어깨·가슴)을 거쳐야 하고, 생략하면 STOP. B: 번역 오류로 바로 위 항목(어깨에 기대 쉬기 금지)의 반복이다 | A면 랙 생략은 STOP이고 코드(WARNING)와 UI(노카운트)가 둘 다 다르다. B면 랙 생략에 대한 WKSF 조항이 없다 | WARNING (UI는 노카운트) |
| I-10 | WKSF 11.10 (p.14) | "except for the beginning of the exercise, after having the kettlebell first in the chest" | A: 운동 시작 시 처음 가슴에 올린 직후(첫 저크 전)에만 어깨 휴식을 허용한다. B: 매 반복 시작(랙 자세)마다 허용한다 | A면 첫 저크 전만 예외 처리하면 된다. B면 랙 정지와 어깨 휴식 STOP의 경계가 크게 바뀐다 | 명시적 예외 없음 |
| I-11 | WKSF 11.3 (p.13), IUKL 6.4 (p.14) | WKSF "control time appears through 30 seconds, 50 seconds, last 5 seconds every second" / IUKL "at 50 seconds, 30 seconds, 10 seconds, 5 seconds" | WKSF A: 마지막 1분의 경과 시점 9:30, 9:50, 그리고 마지막 5초. WKSF B: IUKL처럼 남은 시간. IUKL은 순서상 남은 시간으로 읽힌다 | WKSF A면 "남은 50초" 안내가 없고 남은 30초·10초에 안내한다 | 두 연맹 모두 IUKL B 순서 |
| I-12 | WKSF 11.11 (p.14) | "When the kettlebells do not hold down simultaneously" | A: 두 케틀벨을 동시에 내리지 않는다(하강 비동시). B: 상단에서 동시에 고정하지 않는다. C: 동시에 들어 올리지 않는다 | A·B면 하강·상단 비동시 검사가 필요하다. 코드는 상승 비대칭만 본다 | C에 해당하는 상승 비대칭 |
| I-13 | IUKL 6.25 (p.18), 6.31 (p.19). WKSF 11.17-부속 (p.16) | IUKL "the free hand has no support" / WKSF "free arm must not touch the tool for rack position" | IUKL A: 시작 자세 미충족이므로 노카운트(6.28 "시작 자세 고정 없음"). IUKL B: 6.29의 기타 위반 경고. WKSF: 마라톤 부속 규정을 클래식 원암 저크·LC에 준용할지 | IUKL B면 노카운트를 경고로 바꿔야 한다. WKSF에서 준용하지 않으면 클래식 원암에서는 근거가 없다 | 양 연맹 노카운트 |
| I-14 | IUKL 6.30 (p.18). WKSF 11.14 (p.15), 11.17-부속 (p.16) | IUKL "The change of hands is made once, in any way." / WKSF "arm change can be carried out with a swing" | A: 손 바꿈 시 스윙이나 다리 사이 하강을 허용하므로 그 순간의 추가 스윙·벨트 아래 하강은 면제한다. B: IUKL은 원암 저크만, WKSF는 마라톤만 명시하므로 다른 종목·시간에는 면제 근거가 없다 | A면 현재 면제를 유지한다. B면 IUKL 원암 LC와 WKSF 클래식에서 면제를 없애거나 별도 근거를 찾아야 한다 | A를 모든 SINGLE에 적용 |
| I-15 | IUKL 1.3 (p.3). WKSF 11.17 (p.15), 1.2 (p.3) | IUKL "Snatch 12 min with multiple hand changes" / WKSF "Only a multiple-hand change is allowed." | IUKL: 다회 전환은 스내치 12분에만 있다. WKSF: 11.17 제목의 "DISCIPLINES MARATHON & DISCIPLINE"이 12분 종목을 포함하는지 불명확하다 | 저크·LC 12분 다회와 IUKL 30분 옵션의 근거가 갈린다 | 모든 종목에 12·30분 다회 제공 |
| I-16 | WKSF 11.15 (p.15) | "…a double oscillation is performed. BEFORE the hand change was made, …" | A: 두 문장을 이어 "손 바꾸기 전에 행잉이나 이중 스윙을 하면 CHANGE HAND, 불응 시 STOP"으로 읽는다. B: 첫 문장은 위 STOP 목록의 반복이고, 둘째 문장은 손 바꿈 명령의 일반 절차다 | A면 첫 손의 이중 스윙·행잉에 STOP을 내는 코드(F-25, F-34b)가 다르다. B면 STOP이 맞지만 첫 문장이 문법적으로 성립하지 않는다. 11.14의 시작 스윙 CHANGE HAND 규정은 A와 방향이 같다 | 손 구분 없이 STOP |

## 9. RULE-001~004 결론

| 문제 ID | 원문 근거 | 결론 | 남은 불확실성 |
| --- | --- | --- | --- |
| RULE-001 | IUKL 6장 전체, 1.3·1.5·5.14. WKSF 11장 전체, 1.2·1.6·9.17 | 판본(1절)과 조항(5·6절)은 확인했다. 실행 없이 원문 문언으로 확인한 불일치는 세 종류다. (1) 조항 인용 31건 불일치(5절). (2) 제재·조건 불일치: F-08, F-15, F-17, F-21, F-26, F-48a. F-25·F-34b는 문장 부호 때문에 해석 필요로 분류했지만 가장 자연스러운 읽기로는 불일치다(I-16). (3) 원문에 없는 정책: WKSF 경고·카드 누적(F-42), 손 바꿈 초과 STOP(F-27), IUKL 스내치 행잉 STOP(F-34a), IUKL 바이애슬론 공식(F-48b). 모든 운동학 수치 임계값은 원문에 없는 휴리스틱이다(4절) | 해석 필요 16건(8절). 대회별 Competition Regulations와 실제 심판 운용은 확인하지 않았다. 등록부 상태 변경(UNVERIFIED → 일부 CONFIRMED)은 이 문서 범위 밖이다 |
| RULE-002 | IUKL 6.14–6.17 (p.16). WKSF 11.9·11.12–11.13 (p.14) | WKSF 11.13 문언을 그대로 읽으면 하강 중 랙(어깨) 생략은 **STOP**이다. 코드(WARNING, 점수 유지)와 UI(노카운트)가 서로 다르고, 둘 다 문언과 다르다. WKSF 11.9는 상단 고정과 계수 **후에** 하강한다고 정하므로, 하강 위반이 이미 계수한 반복을 소급해 취소할 근거는 없다. 따라서 STOP 해석에서는 현재의 점수 확정 시점(상단 고정)이 맞다. UI의 노카운트 설명은 어느 해석으로도 원문 근거가 약하다. IUKL에는 랙 경유 조항이 없어 현재의 경고 처리는 "기타 위반"(6.17) 해석에 기댄다 | I-08, I-09의 번역·해석. WKSF 심판의 운용 확인이 필요하다 |
| RULE-003 | IUKL 6.3 (p.14). WKSF 11.1 (p.13) | 두 원문 모두 Start 전 거상에 "내려놓고 운동을 시작하라"는 명령만 정하고 경고·노카운트를 두지 않는다. 무제재 처리는 일치한다. 그러나 (1) WKSF 이벤트 조항 `§11.5`는 틀렸고 11.1이어야 한다. (2) 배너·카드가 WKSF에서도 IUKL 조항을 표시한다. (3) "착지 확인 후 5초 재카운트"는 원문에 없는 앱 절차이며 실제 착지를 확인하지도 않는다. (4) 파일 영상 경로에는 검사가 없다 | 재시작 시 경기 시계를 어떻게 처리하는지는 두 원문 모두 정하지 않는다 |
| RULE-004 | IUKL 6.11·6.16·6.22·6.23. WKSF 11.11·11.15·11.16 | 첫 딥 팔 분리는 IUKL에만, 교대·비동시 노카운트는 WKSF에만 있다. 현재는 두 연맹 모두에 적용하고 상대 연맹의 조항을 기록한다(E-39, E-40). WKSF 스내치 스침 허용은 "스윙 중"으로 한정되는데 코드는 스윙 상태를 보지 않는다(F-33b). WKSF 상단 자유 손–케틀벨 접촉 STOP은 11.15와 일치하지만, UI 요약(P-21)이 노카운트만 안내해 사용자 설명과 다르다. WKSF 11.15의 마지막 두 문장을 이어 읽으면 손 바꾸기 전 이중 스윙·행잉은 CHANGE HAND인데, 코드는 STOP이다(F-25, F-34b). 11.14는 시작 직후 스윙 1회에 CHANGE HAND를 명시하므로 이 읽기와 방향이 같다 | I-07, I-12, I-14, I-16 |

## 10. 사용자 결정 필요

추천안은 원문 문언과 기존 프로젝트 원칙(연맹 분리, 근거 없는 확정 금지)에 따른 제안이다. 결정 전에는 코드를 바꾸지 않는다.

| ID | 결정 사항 | 선택지 | 원문 근거 | 추천안 | 영향 문제 ID |
| --- | --- | --- | --- | --- | --- |
| D-01 | IUKL 조항 표기 체계 | A: 연맹 × 종목 × 벨 모드(`bellMode`) × 반칙별 조항 표를 데이터로 두고 2025 판 번호로 고친다. B: 현재 문자열을 개별 수정한다 | 5절 불일치 31건. IUKL 6.9–6.36 | A. 6.8 중복은 "6.8(b)"처럼 구분해 표기한다 | RULE-001, RULE-004 |
| D-02 | IUKL LC 클린 전 연속 스윙 제재 | A: 첫 발생부터 노카운트와 STOP. B: 현행대로 경고 후 재발 시 STOP | 6.18, 6.36, 6.6 (I-05) | A (문언 우선). IUKL 심판 운용을 확인한 뒤 확정 | RULE-001 |
| D-03 | IUKL 스내치 첫 손 추가 스윙 | A: 6.21에 따라 SWITCH. B: 현행대로 6.24 경고 | 6.21, 6.24 (I-06) | A. 둘째 손에만 6.24 적용 | RULE-001 |
| D-04 | WKSF LC 랙 생략 하강 | A: 11.13 문언대로 STOP(점수 유지). B: 노카운트(UI 기준). C: 현행 WARNING | 11.9, 11.13 (I-09) | A. 단 이벤트에 "번역 해석 필요" 표시를 남기고, 확정 전에는 UI와 코드가 같은 정책을 쓰도록 먼저 맞춘다 | RULE-002 |
| D-05 | IUKL LC 랙 생략 하강 | A: 6.17 기타 위반 경고(현행). B: 다음 반복 노카운트. C: 검사 제거 | 6.14–6.17 (I-08) | A 유지. 조항은 6.17로 표기하고 UI 문구를 맞춘다 | RULE-002 |
| D-06 | IUKL 경고의 계수 효과 | A: 모든 경고가 해당 반복을 무효로 한다. B: 노카운트 사유만 무효(현행) | 6.5, 6.11–6.12 (I-01) | B 유지. 6.5 해석을 IUKL 심판에게 확인한다 | RULE-001, RULE-002 |
| D-07 | 카드·누적 종료 모델 | IUKL A: 경고와 노카운트를 따로 세고 누적 한도는 설정값(휴리스틱 표시). IUKL B: 현행 합산 5장. WKSF A: strict에서 경고 카드와 누적 STOP 제거. WKSF B: 현행 유지 | IUKL 5.14·6.10 (I-02). WKSF 9.17·11.6 | IUKL A, WKSF A. WKSF의 경고성 판정은 DO NOT COUNT/STOP/CHANGE HAND 중 하나에 대응시킨다 | RULE-001, RULE-002 |
| D-08 | WKSF 스내치 손 바꾸기 전 이중 스윙·행잉·시작 스윙 | A: 11.14–11.15대로 CHANGE HAND, 불응 시 STOP. 손 바꿈 직후 스윙 면제는 제거. B: 현행 STOP과 면제 유지 | 11.14, 11.15 (I-16) | A. 11.14의 시작 스윙 규정은 명확하므로 먼저 반영하고, 11.15 문장 해석은 WKSF 심판에게 확인한다 | RULE-001, RULE-004 |
| D-09 | 연맹 교차 검사(첫 딥, 비대칭) | A: 해당 연맹에서만 판정. B: 다른 연맹에서는 coaching 경고로만 표시. C: 현행 유지 | IUKL 6.11. WKSF 11.11 | A (strict), B (coaching) | RULE-004 |
| D-10 | 스내치 플랫폼 스침 | IUKL A: 놓는 경우만 STOP. IUKL B: 접촉 즉시 STOP(현행). WKSF: 스윙 상태 가드 추가 여부 | IUKL 6.22, WKSF 11.15 (I-07) | IUKL은 심판 확인 전 현행 유지하되 해석 필요로 표시. WKSF는 스윙 최저점 구간에서만 스침을 허용하는 가드 추가 | RULE-004 |
| D-11 | 부정 출발 절차 | A: 연맹별 조항·배너(IUKL 6.3, WKSF 11.1), 재카운트는 앱 절차라고 명시. B: 재카운트 없이 시작 명령만. C: 현행 | IUKL 6.3, WKSF 11.1 | A. 파일 영상 경로에서 검사할지는 별도 결정 | RULE-003 |
| D-12 | 팔꿈치 신전 제한 보정 | A: WKSF에서만 허용하고 "사전 신고"를 기록. IUKL strict에서는 비활성. B: 현행(양 연맹 허용) | WKSF 11.8, IUKL 해당 조항 없음 | A | RULE-001 |
| D-13 | 시간 안내 | A: 연맹별 안내 일정을 두고 WKSF는 해석 확정 전 IUKL 순서 사용을 표시. B: 현행 공통 | IUKL 6.4, WKSF 11.3 (I-11) | A | RULE-001 |
| D-14 | 바이애슬론 점수 | A: WKSF는 저크나 스내치가 0이면 최종 불인정. IUKL은 공식 출처를 찾기 전 "원문에 없음" 표시. B: 현행 공통 공식 | WKSF 1.6, IUKL 1.3·1.5 | A | RULE-001 |
| D-15 | 원암 손 바꿈 면제와 시간·다회 전환 옵션 | A: 연맹·종목·시간별로 허용 옵션과 면제를 제한한다(IUKL 다회는 스내치 12분만). B: 현행 | IUKL 1.3·6.30, WKSF 1.2·11.17-부속 (I-14, I-15) | A | RULE-001 |
| D-16 | "공인" 등 표현 | A: "공인", "국제 공인 표준"을 지우고 "IUKL/WKSF 규정 문서를 참고한 비공식 도구"로 바꾼다. 165°/166° 불일치를 고친다. B: 현행 | 7절 | A | RULE-001 |
| D-17 | 원암 저크·LC 자유 손 | A: IUKL은 6.29 기타 위반 경고, WKSF 클래식은 근거 확인 전 coaching 경고. B: 현행 노카운트 | IUKL 6.25·6.28·6.29, WKSF 11.17-부속 (I-13) | 심판 확인 전에는 A | RULE-001 |
| D-18 | 미구현 STOP 사유 | 플랫폼 이탈·신체 접촉(IUKL 6.7, WKSF 11.7), WKSF LC 행잉 휴식(11.13), 원암 저크 자유 손 정지(IUKL 6.26)를 구현할지, "관측 범위 밖"으로 UI에 명시할지 | 6.7, 6.26, 11.7, 11.13 | 우선 UI에 "미판정 항목"으로 명시하고, 구현은 실제 영상 검증 계획과 함께 정한다 | RULE-001 |

## 11. 원문 재대조 (10개 조항)

문서를 다 쓴 뒤, 불일치로 판정한 항목이 걸린 원문 조항 10개를 골라 PDF와 다시 대조했다. 1차 판독(`pdftotext -layout`, 문서 전체)과 다른 방식으로 해당 쪽만 `pdftotext -raw -f N -l N`으로 다시 추출했다. 조항 시작 위치, 인쇄된 쪽 번호, 항목 구성을 문서 기재와 비교했다.

| # | 원문 조항 (쪽) | 관련 판정 | 재대조 결과 | 조치 |
| --- | --- | --- | --- | --- |
| 1 | IUKL 6.15 (p.16) | E-10, P-11, P-12 불일치 | 쪽 일치. STOP 항목 네 개(준비 부족, 어깨 거치, 하강 중 다리 지지, 플랫폼 낙하) 확인. 다리 지지·낙하가 6.16이 아니라 6.15에 있음을 확인 | 유지 |
| 2 | IUKL 6.18 (p.16) | F-21, E-15, P-10 불일치 | 쪽 일치. "노카운트 + 레드카드 + Stop" 문언 확인 | 유지 (I-05 병기) |
| 3 | IUKL 6.21 (p.17) | E-27, P-15 불일치 | 쪽 일치. 첫 손 어깨 거치 또는 추가 스윙이면 "Switch!" | 유지 |
| 4 | IUKL 6.22 (p.17) | E-28, P-16, P-18 불일치 | 쪽 일치. STOP: 준비 부족, 둘째 손 어깨(팔) 거치, 플랫폼에 놓기 | 유지 |
| 5 | IUKL 6.23 (p.17) | E-35 불일치 | 쪽 일치. 노카운트: 프레스, 상단 고정 없음, 자유 손 접촉 | 유지 |
| 6 | IUKL 6.24 (p.17) | E-31, P-17 불일치 | 쪽 일치. 같은 손 두 번 스윙은 경고, 반복이나 2회 초과는 STOP, 기타 위반은 경고 | 유지 |
| 7 | WKSF 1.6 (p.3–4) | F-48a 불일치 | 바이애슬론 점수 문장은 p.3이 아니라 **p.4 첫 단락**에 이어진다. 0점 규칙 확인 | 쪽 표기를 p.3–4로 유지 |
| 8 | WKSF 11.1 (p.13) | E-03, F-44b 불일치 | 쪽 일치. Start 전 거상 시 main judge가 내려놓고 시작하라고 명령. 11.5는 계수 조항임을 재확인 | 유지 |
| 9 | WKSF 11.13 (p.14) | F-17 불일치, E-13 불일치, I-09 | 쪽 일치. STOP 항목 여섯 개 확인(행잉 휴식, 스윙 1회 초과, 플랫폼, 어깨 기댐, 이탈, 하강·상승 중 어깨 미접촉) | 유지 |
| 10 | WKSF 11.15 (p.15) | F-25, F-34b 불일치(1차), P-20 | 쪽과 항목은 일치. 그러나 마지막 부분이 "…performed." 뒤 마침표로 끊기고 "BEFORE the hand change was made…"가 새 문장으로 시작한다. 1차 판정은 두 문장을 이어 읽은 해석이었다 | **F-25, F-34b를 불일치에서 해석 필요로 변경**하고 I-16 추가. P-20은 11.14의 시작 스윙 규정 때문에 불일치 유지 |

재대조 결과 쪽 번호와 조항 위치의 오기는 없었다. 판정 2건은 문장 구조 문제로 "해석 필요"로 낮췄다.

## 12. 한계

- 두 원문은 영어판만 확인했다. 원어판(러시아어 등)과 공식 번역 정오표는 확인하지 않았다. WKSF 영문판의 번역 품질 문제는 [8절](#8-해석-필요-항목)에 남겼다.
- 원문이 위임하는 대회별 Competition Regulations(IUKL 1.2·7.1·9, WKSF 11.18)와 심판 세미나 자료, 실제 심판 운용은 확인하지 않았다. 해석 필요 항목은 연맹 심판의 확인이 있어야 확정할 수 있다.
- IUKL 4.2 색표는 텍스트 추출 레이아웃이 깨져 무게–색 대응을 확정하지 못했다(확인 불가). PDF를 이미지로 렌더링해 확인하지 않았다.
- IUKL 문서의 승인일과 WKSF 문서의 시행일은 원문에 없다. 연맹 웹사이트 공지 등 다른 출처로 보완하지 않았다.
- 로컬 사본은 확인일에 URL에서 다시 내려받아 비교하지 않았다. 1절의 SHA-256으로 사본을 식별한다.
- 이 문서는 코드를 실행하지 않았다. "구현됨", "일치"는 소스 경로와 원문 문언의 대응일 뿐이다. 실제 영상에서의 검출 정확도, 대리 지표의 타당성, 임계값의 적정성은 검증하지 않았다.
- [문제 등록부](issue-register.md)와 [아키텍처 감사](architecture-audit.md)는 갱신하지 않았다. RULE-001~004의 상태 변경과 신규 문제 등록은 [10절](#10-사용자-결정-필요)의 결정 이후에 한다.
