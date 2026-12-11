# Finlog

**우담 · 희환 · 공동 가계부 및 자산 관리 웹 애플리케이션**

- **운영 주소**: `https://ourfinlog.web.app`
- **기술 스택**: Node.js + Express (`server.js`), 파일 기반 JSON DB (`data/db.json`), 순수 Vanilla HTML/CSS/JS + Chart.js (별도 빌드 도구 없음)

---

## 주요 기능

- **3개 프로필 및 테마 전환**: 우담(`woodam`), 희환(`heehwan`), 공동(`shared`) 계정 전환 및 전용 테마·다크모드 지원
- **지출 및 할부 관리**: 지출 내역 등록/수정/삭제, 할부 개월 수 자동 분할 생성, 계좌 연동 및 필터링
- **분류별 도넛 & 월간 결산 리포트**: 대분류/상세분류 집중 도넛 차트, 전월·분기·반기·연도 비교 및 예산 대비 분석
- **자산 및 계좌 관리**: 보유 계좌·자산 잔액 관리, 자산 비중 차트 및 성장 추이 시각화
- **내장 요구사항 게시판 (`devRequests`)**: 앱 우측 드로어에서 바로 기능 요청·수정 사항을 기록하고 상태를 추적

---

## 폴더 구조 한눈에 보기

```text
Finlog/
├── server.js               # Express 엔트리포인트, 정적 파일 서빙, API 라우터 마운트
├── lib/                    # 백엔드 핵심 유틸 및 데이터 계층
│   ├── constants.js        # 프로필 키, 기본 카테고리 및 색상/아이콘 메타데이터
│   ├── db.js               # JSON DB 캐싱, 원자적 저장, migrateDb(), buildClientState()
│   ├── expenses.js         # 할부 개월 정규화 및 분할 지출 생성 로직
│   ├── http.js             # withDb() 핸들러 래퍼, HttpError, 사용자 헤더 파싱, Gzip
│   └── seed.js             # 초기/샘플 데이터 생성
├── routes/                 # 도메인별 REST API (/api/*)
│   ├── expenses.js         # 지출 CRUD 및 할부 처리
│   ├── assets.js           # 자산/계좌 관리
│   ├── categories.js       # 카테고리 관리
│   ├── budgets.js          # 월별 예산 관리
│   ├── devRequests.js      # 내장 요구사항 게시판 API
│   └── admin.js            # 상태 조회, 샘플 초기화 등 관리 API
├── public/                 # 프론트엔드 (Vanilla HTML/CSS/JS)
│   ├── index.html          # 메인 마크업 및 <script defer> 로드 순서 정의
│   ├── styles.css          # 라이트/다크·프로필 테마 및 반응형 스타일
│   ├── favicon.svg         # 파비콘
│   └── js/                 # 모듈별 클라이언트 로직 (api, auth, expenses, analytics, assets 등)
├── data/                   # 로컬 JSON DB 저장 폴더 (data/db.json — Git/Docker 제외)
├── .agents/                # 멀티에이전트 팀 협업 스킬 정의
│   └── skills/
│       ├── finlog-company/       # CEO-CTO-실무팀 멀티에이전트 협업 프로세스
│       ├── finlog-dev-process/   # Finlog 표준 5단계 개발/기술 체크리스트
│       └── finlog-dev-requests/  # 내장 요구사항 게시판 연동 개발 절차
├── AGENTS.md               # Finlog 아키텍처, 코딩 규칙 및 에이전트 거버넌스
├── Dockerfile              # Google Cloud Run 배포용 컨테이너 정의
├── deploy-cloud.ps1        # GCP Cloud Run 배포 및 Cloud Storage DB 동기화 스크립트
├── start-finlog.bat        # Windows 원클릭 로컬 실행 배치 파일
└── package.json            # 실행/배포 npm 스크립트 및 의존성
```

---

## 로컬 실행 및 주요 명령어

```powershell
# 1. 의존성 설치 (최초 1회)
npm install

# 2. 로컬 서버 실행 (http://localhost:3000)
npm start
# 또는 파일 변경 자동 재시작(개발용)
npm run dev
```

Windows 탐색기에서 [start-finlog.bat](./start-finlog.bat)를 더블클릭해도 바로 로컬 서버와 브라우저가 실행됩니다.

| 명령어 | 설명 | 주의사항 |
| :--- | :--- | :--- |
| `npm start` | 로컬 Express 서버 실행 (`localhost:3000`) | 로컬 `data/db.json` 사용 |
| `npm run dev` | `node --watch` 모드로 서버 실행 | 개발 중 코드 변경 시 자동 재시작 |
| `npm run deploy` | GCP Cloud Run에 최신 앱 코드 배포 | 코드 이미지만 갱신(운영 DB 보존) |
| `npm run cloud:pull` | 운영 Cloud Storage `db.json`을 로컬로 다운로드 | 로컬 테스트 DB가 덮어써짐 |
| `npm run cloud:push` | 로컬 `data/db.json`을 운영 Cloud Storage로 업로드 | **운영 가계부 데이터가 덮어써지므로 명시적 필요 시에만 실행** |

---

## 배포 아키텍처 (GCP)

- **애플리케이션**: `Dockerfile` 기반으로 빌드되어 **Google Cloud Run**(`asia-northeast3`, 서비스명 `finlog`)에서 실행됩니다.
- **영구 데이터**: Cloud Storage 버킷(`finlog-6e038-finlog-data/db.json`)을 컨테이너의 `/mnt/data`에 마운트해 코드가 재배포되어도 가계부 데이터가 유지됩니다.
- **보안 참고**: `data/`와 `.env`는 `.gitignore` 및 `.dockerignore`로 제외되어 GitHub 및 Docker 이미지에 포함되지 않습니다.

---

## 멀티에이전트 개발 조직 (`finlog-company`)

CEO(사용자)가 평문으로 목표나 불편함을 전달하면, 메인 에이전트(**CTO**)가 작업 규모(`S` / `M` / `L`)를 판별해 아래 전담 팀을 소집하고 의논·구현·QA·릴리즈를 자율적으로 조율합니다.

- **PM (`finlog-pm`)**: 프로필별 시나리오, 예외 케이스, 수용 기준(AC) 정의
- **UI/UX 디자이너 (`finlog-designer`)**: 3개 프로필 테마 및 모바일/데스크톱 반응형 UX 설계·감수
- **백엔드 개발자 (`finlog-backend`)**: `server.js`, `lib/`, `routes/` 구현 및 DB 마이그레이션
- **프론트엔드 개발자 (`finlog-frontend`)**: `public/` 마크업, 스타일, Vanilla JS 상태 동기화 및 XSS 방어 구현
- **QA 엔지니어 (`finlog-qa`)**: 크로스 리뷰, `node --check`, AC 검증 및 `browser` QA 연계

자세한 운영 규칙과 협업 절차는 [AGENTS.md](./AGENTS.md) 및 [.agents/skills/finlog-company/SKILL.md](./.agents/skills/finlog-company/SKILL.md)에서 확인할 수 있습니다.
