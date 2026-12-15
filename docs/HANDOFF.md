# 작업 인계 (Phase 5-B)

- 작성일: 2026-12-16
- 브랜치: `research/phase-5b-rule-traceability`
- 기준 커밋: `main`의 `f7dbef61e26fd6fa32343317c68c2bac258d4bbc`
- `main` 병합과 PR 생성은 하지 않았다.

## 완료한 일

- IUKL 2025와 WKSF 2023–2027 규정 원문을 코드와 대조해 [validation/rule-traceability.md](validation/rule-traceability.md)를 작성했다.
  - 원문 판본과 SHA-256 해시
  - 정방향 대조 57행
  - § 인용 정합성 70건 (불일치 31건)
  - 수치 임계값: 모두 원문에 없는 휴리스틱
  - 역방향 대조: IUKL 6.1–6.36, WKSF 11.1–11.17, 다른 장의 판정 관련 조항
  - "공인" 표현 14곳
  - 해석 필요 16건, RULE-001~004 결론, 사용자 결정 18건
- 원문 조항 10개를 PDF와 다시 대조했다. 그 결과 F-25와 F-34b를 "해석 필요"로 낮췄다.
- `src/` 코드는 바꾸지 않았다. `npm run lint`는 통과했다.

## 미결정 사항

**D-01~D-18은 모두 미결정이다.** 결정 전에는 코드를 바꾸지 않는다. 선택지, 원문 근거, 추천안은 [rule-traceability.md 10절](validation/rule-traceability.md#10-사용자-결정-필요)에 있다.

## 남은 일

- [issue-register.md](validation/issue-register.md)의 RULE-001~004 상태 갱신과 신규 문제 등록. 결정 이후에 한다.
- 해석 필요 16건(I-01~I-16)을 연맹 심판이나 공식 자료로 확인.
- IUKL 4.2 색표 확인. 텍스트 추출 레이아웃이 깨져 있으므로 PDF를 이미지로 확인해야 한다.
- 대회별 Competition Regulations 확인.

## 다음 작업

1. D-01~D-18을 검토하고 결정한다.
2. 결정에 따라 조항 표기 데이터화(D-01)와 연맹별 제재 수정 범위를 정해 별도 브랜치에서 구현한다.
3. 결정 내용을 문제 등록부에 반영한다.

## 다른 PC에서 필요한 자료

- 규정 PDF는 저장소에 없고 커밋하지 않는다. 원래 위치는 `C:\Users\uhyon\dev\kettlebell-rules\`였다.
- 다른 PC에서는 rule-traceability.md 1절의 URL에서 PDF를 받고, 같은 절의 SHA-256 해시로 같은 사본인지 확인한다.
- 텍스트 추출물은 임시 폴더에만 있었으므로 다시 만들어야 한다. 사용한 명령은 `pdftotext -layout`이다.
