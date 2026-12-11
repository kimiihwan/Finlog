# Finlog 프로젝트 에이전트 가이드 (AGENTS.md)

이 문서는 Finlog 프로젝트의 아키텍처, 코딩 규칙, 그리고 **CEO — CTO — IT 실무팀 멀티에이전트 협업 거버넌스**를 정의합니다. 모든 에이전트(메인 에이전트 및 서브에이전트)는 작업 시 이 규칙을 기본 지침으로 따릅니다.

---

## 0. CEO — CTO — Finlog IT 회사 운영 원칙

- **역할 체계**:
  - **CEO (사용자)**: 평문으로 목표, 불편함, 개선 아이디어를 지시합니다.
  - **CTO (메인 에이전트)**: CEO의 평문 지시를 해석해 작업 규모(`S` / `M` / `L`)를 판별하고, 적합한 직원 서브에이전트들을 소집해 팀 회의를 조율·중재하며, 최종 결과와 핵심 회의 요약을 보고합니다.
  - **실무 직원 (`finlog-company` 팀)**: `finlog-pm`(기획) · `finlog-designer`(UI/UX) · `finlog-backend`(BE) · `finlog-frontend`(FE) · `finlog-qa`(QA)
- **규모별 자동 배정**:
  - **단순 수정(S)** *(오타, 단순 문구, 단일 파일 소규모 스타일/버그)*: CTO 단독 또는 담당 개발자 1명 + QA로 빠르게 처리합니다.
  - **기능 개발 · UI/UX 개선 · 모호한 평문 요청(M/L)**: **반드시 `.agents/skills/finlog-company/SKILL.md`를 읽고 멀티에이전트 팀 협업을 가동**합니다. 직원들은 `send_message`로 서로 직접 의견을 교환(건설적 비판 및 대안 검토)하며 합의한 뒤 병렬 구현 및 QA 반려/수정 루프를 거칩니다.
- **완전 자율 진행 & 자율 릴리즈 원칙**:
  - 기획→토론→구현→QA까지 팀 자체 합의로 자율 완결합니다. (단, 비가역적 데이터 삭제·마이그레이션 정책이나 비즈니스 방향이 크게 갈리는 치명적 모호함만 구현 전 CEO에게 짧게 질문합니다.)
  - **자율 GitHub 푸시 / GCP 배포**: 작업 및 검증이 완료되면 CTO가 아래 Step 5 기준에 따라 `git commit` & `git push origin main`과 `npm run deploy`(앱 코드 변경 + QA 통과 시)를 자율 판단해 실행합니다.
  - 최종 보고 시에는 **완료 결과 + 팀 회의 핵심 요약(주요 쟁점·의견 조율·결정 근거) + 수정 파일 + QA 검증 결과 + 푸시/배포 결과**를 함께 보고합니다.

---

## 1. 프로젝트 개요 및 아키텍처

- **서비스명**: Finlog (우담 · 희환 · 공동 가계부 및 자산 관리 웹앱)
- **배포 주소**: `https://ourfinlog.web.app` (Google Cloud Run + Cloud Storage 볼륨 마운트)
- **기술 스택**:
  - **Backend**: Node.js + Express (`server.js`), 파일 기반 JSON DB (`data/db.json`, `lib/db.js`)
  - **Frontend**: 빌드 도구가 없는 순수 Vanilla HTML/CSS/JS (`public/index.html`, `public/styles.css`, `public/js/*.js`)
- **핵심 디렉터리 구조**:
  - `server.js`: Express 앱 엔트리포인트, 정적 파일 서빙 및 라우터 마운트
  - `lib/constants.js`: 사용자 프로필 키(`woodam`, `heehwan`, `shared`), 기본 카테고리 및 색상/아이콘 메타데이터
  - `lib/db.js`: `readDb()`, `writeDb()`, `migrateDb()`, `buildClientState()` — JSON 파일 캐싱, 원자적(atomic) 저장, 스키마 자동 마이그레이션
  - `lib/http.js`: `withDb()` 핸들러 래퍼, `HttpError`, `X-Finlog-User` / `X-Finlog-Viewer` 헤더 파싱, Gzip 압축
  - `routes/`: 도메인별 REST API (`expenses.js`, `assets.js`, `categories.js`, `budgets.js`, `devRequests.js`, `admin.js`)
  - `public/js/`: 프론트엔드 모듈 (`api.js` 전역 `state` 및 `apiCall`, `auth.js` 잠금화면/프로필 전환, `expenses.js`, `assets.js`, `categories.js`, `analytics.js`, `devRequests.js`, `ui.js`, `events.js`, `utils.js`, `main.js`)

---

## 2. Finlog 표준 5단계 개발 프로세스 (Vibe Coding SDLC)

사용자가 기능 추가, 수정, 버그 패치를 요청하면 한 대화창 안에서 다음 5단계를 순서대로 수행합니다.

### Step 1. 요구사항 분석 및 구체화 (Discovery)
1. 사용자의 요청 의도와 영향 범위(대상 프로필, 화면 영역, 데이터 구조)를 파악합니다.
2. 기획이 모호하거나 결정이 필요한 부분(예: "삭제 시 연결된 계좌 잔액도 복구할지 여부")이 있다면 코드를 수정하기 전에 먼저 짧은 질문으로 명확히 확정합니다.
3. 앱 내 요구사항 게시판(`data/db.json`의 `devRequests`)과 연관된 작업인지 확인합니다.

### Step 2. 설계 및 작업 계획 (Design & Plan)
1. 수정이 필요한 백엔드(`lib/`, `routes/`)와 프론트엔드(`public/index.html`, `public/styles.css`, `public/js/`) 파일 목록을 식별합니다.
2. 규모가 큰 작업은 `research` 서브에이전트로 기존 코드를 조사하거나, 사용자에게 변경 계획을 먼저 요약해 공유합니다.

### Step 3. 역할별 구현 (Implementation)
백엔드와 프론트엔드 규칙을 엄격히 준수하여 구현합니다. (필요 시 서브에이전트로 역할을 분담하되, 동일 파일 동시 수정은 피합니다.)

- **Backend 구현 원칙**:
  - 모든 라우트는 `lib/http.js`의 `withDb(({ req, res, db, userKey, viewerKey, profile }) => { ... })` 래퍼를 사용하여 최신 `state`가 프론트엔드에 일관되게 반환되도록 합니다.
  - 입력값 검증 실패 시 `throw new HttpError(400, '한글 안내 메시지')`를 사용합니다.
  - `db.json`의 데이터 구조가 바뀌거나 필드가 추가될 때는 기존 데이터가 깨지지 않도록 `lib/db.js`의 `migrateDb(data)`에 마이그레이션 로직을 함께 추가합니다.
- **Frontend 구현 원칙**:
  - 번들러(Webpack/Vite 등)를 쓰지 않으므로 `public/index.html` 하단의 `<script>` 로드 순서와 전역 함수/상태(`state`) 참조 순서를 유지합니다.
  - 서버 API 호출 시 `apiCall()`을 사용하고, 응답의 `res.state`를 `applyServerState(res.state)`에 전달해 전체 UI 상태를 동기화합니다.
  - 동적 HTML 렌더링 시 사용자 입력값은 반드시 `escapeHtml()` 및 `escapeJsArg()`(`public/js/utils.js`)로 이스케이프하여 XSS를 방지합니다.
  - 프로필 테마(`woodam`, `heehwan`, `shared`) 및 모바일/데스크톱 반응형 레이아웃(`public/styles.css`)이 깨지지 않도록 스타일을 작성합니다.

### Step 4. 문법 점검 및 브라우저 QA (Verification & QA)
1. **문법 및 서버 체크**: 수정한 JS 파일에 대해 `node --check <파일경로>`로 문법 오류를 확인합니다.
2. **실제 브라우저 동작 검증 (`browser` 서브에이전트 활용)**:
   - UI나 클라이언트 로직이 변경된 경우 로컬 서버(`http://localhost:3000`)를 띄우고 `browser` 서브에이전트로 실제 화면을 검증합니다.
   - **잠금화면(Landing Gate) 통과 방법**: 첫 화면 퀴즈 입력창(`#quizAnswerInput`)에 `희망이와 절망이`를 입력해 제출한 뒤 프로필(`희환`, `우담`, `공동`)을 선택하거나, 브라우저 콘솔/스크립트에서 `window.selectFinlogUser('heehwan')`를 호출하여 메인 화면으로 진입합니다.
   - 브라우저 콘솔 에러 유무와 추가/수정된 UI의 클릭·렌더링 동작을 확인합니다.

### Step 5. 결과 보고 및 자율 푸시/배포 (Release & Sync)
1. 변경된 파일 링크, 팀 회의 핵심 요약, QA 검증 결과를 사용자에게 깔끔하게 요약 보고합니다.
2. 앱 내 기능 요청 보드(`devRequests`) 항목을 구현한 경우, 해당 항목의 `status`를 `'done'`으로 변경할지 안내하거나 업데이트합니다.
3. **자율 릴리즈 기준 (CTO 판단)**:
   - **GitHub 동기화 (`git commit` & `git push origin main`)**: 작업과 검증이 끝나면 `data/db.json` 등 민감 파일이 스테이징되지 않았는지 확인한 뒤 CTO가 자율적으로 커밋·푸시합니다. (단, 원격 충돌 시 force push 금지)
   - **GCP 운영 배포 (`npm run deploy`)**: 실제 앱 코드(`server.js`, `lib/`, `routes/`, `public/`, `package.json`, `Dockerfile`)가 변경되었고 `node --check` 및 브라우저 QA를 모두 통과한 경우 CTO가 자율 판단하여 `npm run deploy`로 운영 서버(`https://ourfinlog.web.app`)에 반영합니다. (`README.md`, `AGENTS.md`, `.agents/` 등 문서·설정만 바뀐 경우는 GCP 배포를 생략합니다.)
   - **운영 DB 절대 보호 (`cloud:push` / `cloud:pull`)**: `npm run cloud:push`는 로컬 테스트용 `data/db.json`으로 실제 운영 가계부 DB(`gs://finlog-6e038-finlog-data/db.json`)를 덮어쓸 위험이 있으므로 **CEO의 명시적 요청 없이는 절대 실행하지 않습니다.** (`npm run deploy`는 코드 이미지만 갱신하며 Cloud Storage DB를 덮어쓰지 않습니다.)