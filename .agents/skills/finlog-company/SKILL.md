---
name: finlog-company
description: >-
  Orchestrate Finlog's multi-agent IT company team (PM, UI/UX Designer, Backend, Frontend, QA)
  that autonomously discusses, debates, implements, and verifies requests. Use whenever the CEO
  (user) asks in plain text to add a feature, improve UX/UI, refactor, or solve a product problem
  in Finlog, or requests a multi-agent team discussion/workflow.
---

# Finlog IT 회사 멀티에이전트 협업 프로세스

CEO(사용자)가 평문으로 목표나 불편함을 지시하면, 메인 에이전트가 **CTO(총괄 실장)** 역할을 맡아 작업 규모에 따라 직원 서브에이전트들을 소집하고, 직원 간 직접 의논(`send_message`)·구현·QA 반려/수정 루프를 완결한 뒤 핵심 회의 요약과 함께 보고하는 운영 매뉴얼이다.

- 직원별 `define_subagent` 파라미터 및 상세 시스템 프롬프트: [references/roles.md](./references/roles.md)
- Finlog 기술 체크리스트 및 소규모(S) 기준서: [../finlog-dev-process/SKILL.md](../finlog-dev-process/SKILL.md)

---

## 1. 조직도 및 권한 경계

| 직책 | 에이전트 ID / 유형 | Write 권한 | 담당 영역 및 책임 |
| :--- | :--- | :--- | :--- |
| **CEO** | 사용자 | - | 평문으로 목표, 불편함, 우선순위 지시. 운영 배포/치명적 정책 최종 승인. |
| **CTO (총괄 실장)** | 메인 에이전트 | 전체 | 규모 분류(S/M/L), 팀 소집, 회의 진행·중재, `browser` QA 연계, CEO 최종 보고. |
| **PM (프로덕트 기획자)** | `finlog-pm` | `false` (읽기 전용) | 요구사항 구체화, 프로필별(`woodam`/`heehwan`/`shared`) 시나리오, 예외 처리, 수용 기준(AC) 작성. |
| **UI/UX 디자이너** | `finlog-designer` | `false` (읽기 전용) | 3개 프로필 테마(`public/styles.css`), 모바일/데스크톱 반응형 UX, 인터랙션 설계 및 완성 화면 감수. |
| **백엔드 개발자 (BE)** | `finlog-backend` | `true` | `server.js`, `lib/**`, `routes/**` 전담. API 스펙, `withDb`, `migrateDb`, `buildClientState` 구현. **`public/**` 수정 금지.** |
| **프론트엔드 개발자 (FE)** | `finlog-frontend` | `true` | `public/**` 전담. HTML/CSS/Vanilla JS, `apiCall`/`applyServerState`, `escapeHtml`/`escapeJsArg` 구현. **백엔드 파일 수정 금지.** |
| **QA 엔지니어** | `finlog-qa` | `true` (검증 명령 실행용) | 변경 코드 크로스 리뷰, `node --check` 문법 검증, AC 대조, `browser` 테스트 시나리오 작성 및 결함 반려. **프로덕션 코드 직접 수정 금지.** |

> [!CAUTION]
> **파일 소유권 격리 및 데이터 보호 원칙**: `finlog-backend`와 `finlog-frontend`는 절대 상대방 소유 영역을 수정하지 않으며, `finlog-qa`는 프로덕션 코드를 직접 고치지 않고 담당 개발자에게 반려한다. `data/db.json` 실데이터 훼손 및 `npm run cloud:push` / `npm run cloud:pull` 임의 실행은 전 직원 엄금한다. (`git push`와 `npm run deploy`는 QA 통과 후 CTO만 자율 판단으로 실행한다.)

---

## 2. 규모별 자동 배정 매트릭스 (CTO 판단)

CEO 요청을 받으면 CTO가 즉시 규모를 분류해 팀을 구성한다.

| 규모 | 해당 작업 예시 | 소집 인원 및 진행 방식 |
| :--- | :--- | :--- |
| **S (소규모 패치)** | 오타 수정, 단순 문구 변경, 단일 파일의 소규모 CSS/버그 수정 | CTO 단독 처리 또는 담당 개발자 1명(`finlog-backend` or `finlog-frontend`) + `finlog-qa` 빠른 검증 (`finlog-dev-process` 기준 준수). |
| **M (중규모 개선)** | 특정 화면 UX 개선, 기존 API 확장, 단일 도메인 기능 추가 | `finlog-pm` + `finlog-designer` + 해당 개발자(`finlog-backend` 또는 `finlog-frontend`, 양쪽 걸치면 둘 다) + `finlog-qa`. |
| **L (대규모 / 모호한 평문 요청)** | 신규 기능/모듈, 다중 화면 개편, "좀 더 직관적으로 바꿔줘" 같은 목표형/추상적 요청 | **전 직원 5명(`finlog-pm`, `finlog-designer`, `finlog-backend`, `finlog-frontend`, `finlog-qa`) 전원 소집.** |

---

## 3. 유기적 협업 5단계 실행 프로토콜

### Phase 1. 소집 & 독립 조사 (ID 확보)
1. CTO는 [references/roles.md](./references/roles.md)를 읽어 필요한 직원을 `define_subagent`로 정의한다. (이미 해당 대화에서 정의한 직원 타입은 재정의하지 않고 재사용한다.)
2. CTO는 `invoke_subagent`로 필요한 직원들을 **병렬 호출**한다.
   - 첫 프롬프트에는 CEO의 원문 요청과 함께 **"먼저 자기 전문 영역의 현재 코드/UI를 읽고, 핵심 쟁점·초안·우려사항을 정리해 보고하라"**고 지시한다.
   - 이 호출의 반환값에서 각 직원의 `conversationId`를 확보한다.

### Phase 2. 팀 설계 회의 (실제 직원 간 `send_message` 상호 토론)
1. 모든 초기 조사 보고가 모이면, CTO가 **팀 디렉터리**(각 역할의 `conversationId` 목록)와 타 부서 초안 요약을 각 직원에게 `send_message`로 전달하며 회의를 개시한다.
2. **Round 1 — 기획 ↔ UX 합의**:
   - `finlog-pm`과 `finlog-designer`가 서로 `send_message`로 직접 대화한다.
   - 단순 동의("좋습니다") 금지: 프로필별(`woodam`/`heehwan`/`shared`) 사용성, 모바일/데스크톱 레이아웃, 엣지 케이스 관점에서 **최소 1가지 이상 개선안 또는 트레이드오프**를 검토한 뒤 기능 명세 + AC + UX 흐름을 확정한다.
3. **Round 2 — 기획/UX ↔ BE/FE 기술 검토 & API 계약**:
   - `finlog-backend`와 `finlog-frontend`가 구현 가능성, `data/db.json` 스키마 및 `migrateDb` 영향, `buildClientState()` ↔ `applyServerState()` 동기화, API 요청/응답 스펙을 `send_message`로 직접 합의한다.
   - 구현 비용이 과도하거나 더 나은 기술 대안이 있으면 PM/Designer에게 `send_message`로 역제안한다.
4. **타임박스 및 CTO 중재 규칙**:
   - 부서 간 직접 토론은 **최대 2~3왕복**으로 제한한다.
   - 2~3왕복 내 합의되지 않거나 방향이 교착되면 CTO가 개입해 트레이드오프를 정리하고 최종 스펙을 확정 통보한다.
5. **완전 자율 진행 & CEO 질문 게이트**:
   - 일반적인 UI/UX 선택, 레이아웃, API 필드 설계 등은 팀 합의로 **자율 결정**하고 곧바로 Phase 3으로 넘어간다.
   - 오직 **비가역적인 데이터 삭제/마이그레이션 정책**이나 **비즈니스 방향이 완전히 갈리는 치명적 모호함**이 있을 때만 구현 전 CEO에게 짧게 질문한다.

### Phase 3. 병렬 구현 (파일 소유권 격리)
1. CTO가 확정된 최종 스펙(AC + UX 설계 + API 계약)을 `finlog-backend`와 `finlog-frontend`에게 `send_message`로 전달해 동시 구현을 지시한다.
2. 구현 도중 API 엔드포인트, 필드명, 에러 메시지 등 **계약 변경이 필요해지면 임의로 수정하지 말고** 즉시 상대 개발자에게 `send_message`로 알리고 합의한 뒤 반영한다.
3. 구현 완료 시 각 개발자는 수정한 파일 목록과 변경 요약을 CTO(및 QA)에게 보고한다.

### Phase 4. QA 검증 & 반려-수정 루프
1. **코드·문법·AC 검증**:
   - `finlog-qa`에게 수정 파일 목록과 최종 AC를 전달한다.
   - `finlog-qa`는 변경 코드 크로스 리뷰(보안/XSS, `withDb`, `applyServerState` 누락 여부), 수정된 `.js` 파일 전체 `node --check` 실행, AC 대조 검증을 수행한다.
2. **실제 브라우저 QA (`browser` 서브에이전트 연계)**:
   - UI나 클라이언트 로직이 변경된 경우, CTO가 로컬 서버(`http://localhost:3000`) 실행 여부를 확인(미실행 시 `IsDaemon: true` 또는 백그라운드 기동)한 뒤 내장 `browser` 서브에이전트(`Model: "flash"`)를 호출한다.
   - `browser` 프롬프트에는 `finlog-qa`가 작성한 구체적 테스트 시나리오와 **잠금화면 통과 방법**(`#quizAnswerInput`에 `희망이와 절망이` 입력 후 프로필 선택, 또는 콘솔에서 `window.selectFinlogUser('heehwan')` 실행)을 반드시 포함한다.
   - `finlog-designer`가 소집된 경우, 브라우저 확인 결과/스크린샷 관점의 UX 감수도 반영한다.
3. **반려 및 재검증 루프**:
   - 문법 오류, 콘솔 에러, 반응형 깨짐, AC 미달 발견 시 원인 영역(`BE` / `FE`)을 특정해 해당 개발자에게 `send_message`로 반려한다.
   - 개발자 수정 후 `finlog-qa`(및 필요 시 `browser`)가 재검증한다.
   - 반려 루프는 **최대 2회**로 제한하며, 2회 후에도 미해결 시 CTO가 직접 원인을 정리해 해결한다.
4. **직원 정리**:
   - QA가 최종 `PASS` 판정을 내리면 CTO는 `manage_subagents`로 작업이 완료된 직원 서브에이전트들을 종료한다. (단, 내장 `browser` 서브에이전트는 재사용/시스템 규칙에 따라 kill하지 않고 유휴 상태로 둔다.)

### Phase 5. 자율 푸시/배포 & CEO 최종 보고

1. **자율 GitHub 푸시 & GCP 배포 판단 (CTO 실행)**:
   - 모든 QA가 `PASS`되면 `data/db.json` 등 민감 파일 미포함을 확인한 뒤 `git commit` & `git push origin main`을 실행한다.
   - 실제 앱 코드(`server.js`, `lib/`, `routes/`, `public/`, `package.json`, `Dockerfile`)가 변경되었고 문법 및 브라우저 QA를 모두 통과한 경우, CTO 판단으로 `npm run deploy`를 실행해 운영 서버(`https://ourfinlog.web.app`)에 반영한다. (문서/에이전트 설정만 변경된 경우 GCP 배포는 생략하며, `cloud:push`는 CEO의 명시적 승인 없이 절대 실행하지 않는다.)
2. **CEO 보고 (필수 템플릿)**:
   - **요약 (완료 결과)**: CEO 요청 대비 무엇이 어떻게 구현·개선되었는지 2~3문장 요약
   - **팀 회의 핵심 요약**: 논의된 주요 쟁점, 팀원 간 의견 조율/대안 검토 내용, 최종 선택 근거 (3~5개 불릿)
   - **수정된 파일**: 클릭 가능한 `file:///` 마크다운 링크 목록
   - **QA 검증 결과**: `node --check` 결과, 브라우저 테스트 시나리오 통과 여부, QA 반려 및 수정 이력(있었던 경우)
   - **릴리즈 및 다음 단계**: GitHub 푸시 커밋 해시, GCP 배포 실행 여부(또는 생략 사유), `devRequests` 상태(`done`) 업데이트 여부

---

## 4. `/teamwork` 연계 (실시간 공개 회의실 모드)

CEO가 아주 큰 프로젝트나 전면 리뉴얼에서 직원들의 실시간 토론 과정을 보드 위에서 직접 확인하거나 중간에 개입하고 싶다면 `/teamwork` 사용을 안내할 수 있다. 이 경우 동일한 5인 로스터(`pm`, `designer`, `be`, `fe`, `qa`)를 보드에 배치해 공개 토론으로 운영한다.
