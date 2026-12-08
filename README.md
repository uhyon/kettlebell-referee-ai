# GirevoyJudge AI (v1.0.0)

**IUKL(기본) · WKSF(선택) 국제 케틀벨 스포츠 공인 기술 규정 기반 100% 온디바이스 AI 심판 및 훈련 분석 PWA**

- **지원 종목**: ① 저크 (`JERK`, 2-KB 더블 / 1-KB 싱글), ② 롱사이클 (`LONG_CYCLE`, 2-KB 더블 / 1-KB 싱글), ③ 스내치 (`SNATCH`, 1-KB 싱글), 클래식 바이애슬론 합산 (`Jerk × 1.0 + Snatch × 0.5`)
- **온디바이스 프라이버시**: MediaPipe 3D Pose Landmarker (WebGPU/Wasm) + 33-Keypoint 1€ Filter + 통합 심판 FSM이 클라이언트 브라우저 내부에서만 구동되어 **서버 GPU 비용 0원, 외부 카메라 영상 업로드 0 Byte**를 보장합니다.

---

## 1. 로컬 실행 및 필드 스트레스 벤치마크

```bash
# 의존성 설치 및 개발 서버 실행
npm install
npm run dev

# 린트 및 프로덕션 정적 빌드 (dist/)
npm run lint
npm run build

# Phase 4 다중 환경(체형·사선·로우앵글·저조명·파울 F1·지연 시간) 벤치마크 재현
npm run benchmark
```

벤치마크 실행 시 `src/data/fieldBenchmarkResults.json`에 무보정 실측 수치가 저장되며, 앱 상단의 **`필드 점검 · 성능 공시`** 모달에 즉시 반영됩니다.

---

## 2. 정식 웹(PWA) 클라우드 배포

모든 AI 추론이 브라우저 내부(WebGPU/Wasm)에서 수행되므로 별도 백엔드 서버 없이 정적 호스팅만으로 즉시 정식 서비스 배포가 가능합니다.

### ① Vercel 정식 배포 (`vercel.json` 포함)
```bash
npx vercel --prod
```
- `/wasm/*.wasm` MIME(`application/wasm`) 및 `/models/*.task` 1년 Immutable 캐시 헤더가 자동 적용됩니다.

### ② Netlify 정식 배포 (`netlify.toml` 포함)
```bash
npx netlify-cli deploy --build --prod
```

### ③ Docker / Google Cloud Run 컨테이너 배포 (`Dockerfile` + `nginx.conf` 포함)
```bash
docker build -t girevoy-judge-ai:1.0.0 .
docker run -p 8080:8080 girevoy-judge-ai:1.0.0
```

---

## 3. 모바일 앱스토어(iOS App Store / Google Play) 확장 패키징

웹 PWA 정식 배포 검증 후 모바일 스토어 출시 시 [`capacitor.config.ts`](./capacitor.config.ts) (`ai.girevoyjudge.app`)를 통해 코드 수정 없이 네이티브 래핑이 가능합니다.

```bash
npm install -D @capacitor/cli @capacitor/core @capacitor/ios @capacitor/android
npm run build
npx cap add ios
npx cap add android
npx cap sync
```

- **iOS (`ios/App/App/Info.plist`)**: `NSCameraUsageDescription` (`케틀벨 동작 실시간 픽세이션 및 규정 판정을 위해 기기 내 카메라 접근이 필요합니다. 영상은 외부 서버로 전송되지 않습니다.`) 추가 후 Xcode 아카이브 배포
- **Android (`android/app/src/main/AndroidManifest.xml`)**: `<uses-permission android:name="android.permission.CAMERA" />` 확인 후 Android Studio AAB 서명 빌드
