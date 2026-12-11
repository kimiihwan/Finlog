---
name: finlog-dev-requests
description: >-
  Manage and implement feature/modification requests from Finlog's built-in Dev Request Board (data/db.json devRequests & routes/devRequests.js).
  Use this skill when the user asks to check, list, prioritize, or implement pending dev requests ("요구사항 게시판 확인해줘", "밀린 기능 요청 처리해줘", "요구사항 메모장 반영해줘").
---

# Finlog 요구사항 게시판(`devRequests`) 연동 개발 스킬

Finlog 웹앱 우측 드로어에는 사용자(희환, 우담, 공동)가 직접 작성한 요구사항 메모장(`devRequests`)이 내장되어 있습니다. 이 스킬은 앱에 등록된 요구사항을 읽어와 표준 개발 프로세스로 구현하고 완료(`done`) 처리까지 수행합니다.

## 실행 절차

### 1. 최신 데이터 확인 및 대기 중인 요구사항 조회
1. 사용자가 운영 서버(클라우드)에 적어둔 최신 요구사항을 가져오길 원한다면, 먼저 `npm run cloud:pull`로 클라우드 `db.json`을 가져올지 확인합니다. (로컬 `data/db.json`을 바로 읽어도 된다면 즉시 읽습니다.)
2. [data/db.json](../../../data/db.json)의 `devRequests` 배열에서 `status === "open"`인 항목들을 추출하여 표로 브리핑합니다:
   - **ID** (`req-...`)
   - **작성자** (`희환` / `우담` / `공동`)
   - **태그** (`기능추가` / `UI/디자인` / `수정요청`)
   - **내용** (`content`)
   - **작성일시** (`createdAt`)

### 2. 구현 대상 선정 및 설계 브리핑
1. 사용자가 특정 항목(또는 번호)을 지정하면, 해당 요구사항을 구현하기 위한 규모(`S` / `M` / `L`)를 판단합니다.
2. **중·대규모이거나 여러 건을 한 번에 처리할 때**는 [finlog-company](../finlog-company/SKILL.md) 스킬을 가동해 PM·디자이너·BE·FE·QA 팀이 상호 의논 및 병렬 구현·교차 검증을 수행하도록 합니다. (소규모 단건은 `finlog-dev-process`로 빠르게 처리 가능)

### 3. 구현 및 검증 (`finlog-company` / `finlog-dev-process` 준수)
1. 규모에 맞춰 [finlog-company/SKILL.md](../finlog-company/SKILL.md) 또는 [finlog-dev-process/SKILL.md](../finlog-dev-process/SKILL.md)의 구현·문법 체크·브라우저 QA 절차를 따라 기능을 구현하고 검증합니다.

### 4. 요구사항 상태 완료(`done`) 업데이트 및 릴리즈
1. 구현 및 검증이 끝나면 [data/db.json](../../../data/db.json)의 해당 `devRequests` 항목 `status`를 `"done"`으로 변경합니다(또는 실행 중인 로컬 서버에 `PUT /api/dev-requests/:id` 요청).
2. QA 통과 후 `AGENTS.md`의 자율 릴리즈 기준에 따라 GitHub 커밋·푸시 및 `npm run deploy`(앱 코드 변경 + 브라우저 QA 통과 시)를 판단해 실행합니다. (`npm run cloud:push`는 CEO의 명시적 승인 없이는 절대 실행하지 않습니다.)