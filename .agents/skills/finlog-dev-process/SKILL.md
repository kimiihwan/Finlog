---
name: finlog-dev-process
description: >-
  Standard 5-stage development workflow (Discovery -> Design -> Implementation -> Browser QA -> Release) for Finlog.
  Use this skill whenever the user asks to develop a new feature, modify UI/UX, refactor code, or fix a bug in Finlog following the standard development process.
---

# Finlog 표준 기능 개발 & 수정 프로세스

이 스킬은 Finlog의 **소규모 수정(S) 빠른 처리 절차**와 **각 개발/QA 단계에서 모든 에이전트가 반드시 지켜야 할 Finlog 기술 체크리스트 기준서**입니다.

> [!NOTE]
> **멀티에이전트 팀 협업(`finlog-company`)과의 관계**:
> 중·대규모 기능 개발, UI/UX 개선, 또는 여러 직무의 판단이 필요한 평문 요청(`M` / `L` 규모)은 [finlog-company](../finlog-company/SKILL.md) 스킬을 우선 사용해 PM·디자이너·BE·FE·QA 팀 협업을 가동하고, 본 문서는 각 역할이 구현·QA 단계에서 준수하는 기술 기준서로 활용합니다.

## 작업 규모별 진행 방식

- **소규모 수정 (S — 텍스트 변경, 단순 스타일 수정, 간단한 버그 패치)**:
  - 1~2단계를 한 줄로 요약한 뒤 곧바로 구현(3단계) 및 문법/UI 확인(4단계)을 수행합니다.
- **중·대규모 기능 개발 / 모호한 평문 개선 요청 (M / L)**:
  - [finlog-company](../finlog-company/SKILL.md)의 5단계 멀티에이전트 협업 프로토콜을 가동하여 직원 간 직접 토론(`send_message`)과 QA 반려/수정 루프를 거쳐 처리합니다.

---

## 단계별 실행 체크리스트

### Phase 1: 기획 및 요구사항 확정 (PM 역할)
1. 요구사항에서 다음 4가지를 확인합니다:
   - **대상 프로필**: 개인(`woodam`, `heehwan`) 전용인지, `shared`(공동) 포함 전체 공통인지?
   - **데이터 저장 여부**: `data/db.json`에 영구 저장되어야 하는 값인지, 프론트엔드 `state`에서만 유지되는 필터/뷰 상태인지?
   - **UI 위치**: 지출 내역, 자산/계좌 관리, 카테고리/예산 설정, 통계/리포트, 요구사항 메모장 중 어디에 표시되는지?
   - **예외 처리**: 빈 값 입력, 삭제 시 연동 데이터 처리 등 엣지 케이스는 어떻게 할지?
2. 결정이 필요한 항목이 있으면 사용자에게 먼저 질문하여 확정한 뒤 다음 단계로 넘어갑니다.

### Phase 2: 영향도 분석 및 설계 (Architect 역할)
1. 관련 파일들을 읽고 수정 범위를 좁힙니다:
   - 데이터/초기값: [lib/constants.js](../../../lib/constants.js), [lib/db.js](../../../lib/db.js)
   - API 라우트: [routes/expenses.js](../../../routes/expenses.js), [routes/assets.js](../../../routes/assets.js), [routes/categories.js](../../../routes/categories.js), [routes/budgets.js](../../../routes/budgets.js), [routes/devRequests.js](../../../routes/devRequests.js), [routes/admin.js](../../../routes/admin.js)
   - 프론트엔드 상태/렌더링: [public/index.html](../../../public/index.html), [public/styles.css](../../../public/styles.css), `public/js/*.js`
2. 새로운 전역 함수나 이벤트 리스너가 필요하면 [public/js/events.js](../../../public/js/events.js) 및 [public/index.html](../../../public/index.html)의 연결 구조를 확인합니다.

### Phase 3: 백엔드 & 프론트엔드 구현 (Developer 역할)
1. **Backend**:
   - `withDb` 래퍼를 사용해 API 엔드포인트를 작성/수정합니다.
   - `buildClientState()` 반환 구조에 새 상태가 포함되어야 한다면 [lib/db.js](../../../lib/db.js)와 [public/js/api.js](../../../public/js/api.js)의 `applyServerState()`를 함께 업데이트합니다.
2. **Frontend**:
   - HTML 마크업([public/index.html](../../../public/index.html)) → 상태/API([public/js/api.js](../../../public/js/api.js)) → 도메인 렌더링(`public/js/*.js`) → 이벤트 바인딩([public/js/events.js](../../../public/js/events.js)) → 스타일([public/styles.css](../../../public/styles.css)) 순서로 누락 없이 반영합니다.

### Phase 4: 문법 검사 및 브라우저 QA (QA 엔지니어 역할)
1. 수정한 모든 `.js` 파일에 대해 문법 검사를 실행합니다:
   ```powershell
   node --check server.js
   ```
2. UI 및 동작 검증이 필요한 경우:
   - 로컬 서버가 떠 있는지 확인하고(안 떠 있으면 백그라운드 실행), `browser` 서브에이전트를 호출해 `http://localhost:3000`에서 검증합니다.
   - `browser` 서브에이전트 프롬프트에 **잠금 해제 방법(`window.selectFinlogUser('heehwan')` 실행 또는 퀴즈 정답 `희망이와 절망이` 입력 후 프로필 선택)**과 **구체적인 테스트 시나리오(클릭할 버튼, 확인할 화면 상태)**를 명시합니다.

### Phase 5: 자율 푸시/배포 및 완료 보고 (Release Manager 역할)
1. **자율 릴리즈 판단**:
   - 작업과 검증이 끝나면 `data/db.json` 등 민감 파일이 포함되지 않았는지 확인 후 `git commit` & `git push origin main`을 진행합니다.
   - 실제 앱 코드가 변경되었고 문법 검사(`node --check`) 및 브라우저 QA를 통과했다면 `npm run deploy`로 운영 배포까지 자율 진행합니다. (`cloud:push`는 CEO 명시 요청 시에만 실행)
2. 사용자에게 다음 내용을 간결하게 정리해 보고합니다:
   - **변경 요약**: 무엇이 어떻게 구현/수정되었는지
   - **수정된 파일 목록**: 클릭 가능한 파일 링크
   - **검증 결과**: 문법 체크 및 브라우저 테스트 통과 여부
   - **릴리즈 결과**: GitHub 푸시 및 GCP 운영 배포(`npm run deploy`) 실행 여부