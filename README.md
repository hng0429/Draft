# FastClicker — 순차 고속 클릭 (Windows / macOS)

화면의 원하는 위치들을 **등록한 순서대로 매우 빠르게** 클릭하는 Windows 앱입니다.

## 사용법

1. `FastClicker.exe` 실행 (설치 불필요, .NET 런타임 내장 단일 파일)
2. 클릭할 위치에 마우스를 올리고 **F2** → 지점이 목록에 추가됩니다. 원하는 만큼 반복.
3. 각 지점의 버튼(왼쪽/오른쪽/가운데), 클릭 횟수(2 = 더블클릭), 클릭 후 대기(ms)를 설정
   - 목록에서 항목 선택 → 값 변경 → **선택 항목 수정**
   - **대기 일괄 적용**: 현재 대기 값을 모든 지점에 적용
4. 반복 횟수(0 = 무한), 한 바퀴 후 대기, 시작 지연을 설정
5. **F6** 또는 **시작** 버튼 → 실행. 다시 **F6** 또는 **Esc** 로 즉시 정지

| 단축키 | 동작 |
|---|---|
| F2 | 현재 마우스 위치를 지점으로 추가 (다른 창이 활성 상태여도 동작) |
| F6 | 시작 / 정지 |
| Esc | 실행 중 비상 정지 |

지점 목록과 설정은 **저장... / 불러오기...** 로 JSON 파일에 보관할 수 있습니다.

## 속도

- `SendInput`으로 이동+누름+뗌을 한 번에 전송하고, 전용 고우선순위 스레드에서 실행합니다.
- 대기 0 ms로 설정하면 대기 없이 연속 클릭합니다 (초당 수천 회 이상, 대상 프로그램이 처리할 수 있는 속도가 실제 한계).
- 짧은 대기는 스핀 대기로 1 ms 단위까지 정확하게 맞춥니다.
- 완료 후 상태 표시줄에 총 클릭 수와 초당 클릭 수가 표시됩니다.

## 참고

- 다중 모니터와 화면 배율(DPI)을 지원합니다. 좌표는 실제 픽셀 기준입니다.
- 관리자 권한으로 실행된 프로그램은 클릭이 전달되지 않을 수 있습니다. 그런 경우 FastClicker도 관리자 권한으로 실행하세요.
- 게임/서비스 이용 약관에서 자동 입력을 금지하는 경우가 있으니 주의하세요.

## macOS 버전 (`FastClickerMac/`)

기능은 Windows 버전과 같고, 프로필(JSON) 파일 형식도 같습니다. macOS 13 이상, Apple Silicon / Intel 모두 지원.

| 단축키 | 동작 |
|---|---|
| ⌃⌥A 또는 F2 | 현재 마우스 위치를 지점으로 추가 |
| ⌃⌥S 또는 F6 | 시작 / 정지 |
| Esc | 실행 중 비상 정지 |

처음 실행 시:

1. `FastClicker-macOS.zip`을 풀고 `FastClicker.app`을 **우클릭 → 열기** (서명되지 않은 앱이라 Gatekeeper 경고가 뜹니다)
2. 앱 상단의 **권한 요청** → 시스템 설정 → 개인정보 보호 및 보안 → **손쉬운 사용**에서 FastClicker를 켭니다. 권한이 없으면 클릭이 전달되지 않습니다.
3. 앱을 새 버전으로 교체한 뒤 클릭이 안 되면 손쉬운 사용 목록에서 FastClicker를 지웠다가 다시 추가하세요.

좌표는 macOS 포인트 단위(주 모니터 왼쪽 위가 원점)라 Windows에서 저장한 프로필의 좌표는 화면에 맞게 다시 잡아야 할 수 있습니다.

빌드 (Xcode 또는 Command Line Tools 필요):

```
cd FastClickerMac && ./build-app.sh     # → build/FastClicker.app, build/FastClicker-macOS.zip
```

## 빌드 (Windows)

Windows + .NET 8 SDK:

```
dotnet publish FastClicker/FastClicker.csproj -c Release -r win-x64 --self-contained -p:PublishSingleFile=true
```

GitHub에 push하면 Actions가 자동으로 빌드해 아티팩트로 올립니다.
- `Build FastClicker` → `FastClicker-win-x64` (FastClicker.exe)
- `Build FastClicker (macOS)` → `FastClicker-macOS` (FastClicker.app zip)

---

# 여행메이트 (Travel itinerary + nearby recommendations web app)

![여행메이트: 내 여행 · 항공권으로 추가 · 동선 추천 · 따라가는 지도 · 구글 저장 장소 · 일정 업데이트](docs/screenshots/tripmate-banner.jpg)

<sub>화면별 원본: [`docs/screenshots/`](docs/screenshots/) · 세로로 모아 보기: [tripmate-tiles.jpg](docs/screenshots/tripmate-tiles.jpg)</sub>

`docs/` 폴더에 있는 모바일 웹앱(PWA)입니다. iPhone·Android·PC 브라우저 어디서나 동작하고, 홈 화면에 추가하면 앱처럼 쓸 수 있습니다.

- 🧳 **내 여행** (첫 화면): 등록한 여행이 모두 모이는 진입점. 여행 중 → 다가오는 여행(D-day) → 지난 여행 순으로 정리하고, 여행 중 카드에는 오늘 며칠째인지·다음 일정·오늘/내일 비행을, 다가오는 여행에는 첫 비행을 보여 줌. 카드를 누르면 그 여행으로 들어가고(왼쪽 위 ‹ · Android 뒤로 버튼으로 복귀), 길게 누르면 편집·공유·삭제
- 🗓 여행별·날짜별 일정표 (장소 검색, 메모, 완료 체크, 장소 간 거리/도보 시간)
- 🍽 현재 위치 또는 일정 장소 기준 주변 추천: 음식점·카페·디저트·술집·쇼핑·기념품·마트·관광지 (시간대에 맞는 카테고리 자동 선택)
  - 장소 정보는 공개 Overpass 서버 여러 곳(overpass-api.de · maps.mail.ru · private.coffee · kumi.systems)에 차례로 물어 먼저 온 정상 응답을 쓰고(늦으면 2.5초 뒤 다음 서버에도), 모두 안 되면 Nominatim 장소 종류 검색으로 대신 찾음. 같은 조건은 10분 동안 다시 묻지 않음
  - 지금 위치가 여행지에서 멀면(여행 전 등) 일정 장소 기준으로 찾기를 권함
  - ⭐ **구글 지도 저장 장소 함께 보기**: 구글은 다른 앱이 저장한 장소를 읽어 갈 API를 열어 두지 않아서, [구글 테이크아웃](https://takeout.google.com/)에서 ‘저장됨’·‘지도(내 장소)’를 내보낸 zip(또는 안의 `.json`·`.csv`, ‘내 지도’ `.kml`)을 첫 화면 ⋯ → **구글 지도 저장 장소**로 고르면 기기 안에서 읽음. 주변 추천 맨 위에 ‘내가 저장한 곳’(반경 안, 가까운 순), 추천 결과 중 저장한 곳엔 **저장함** 배지, 지도엔 ★ 핀. 별표한 장소는 좌표가 들어 있고, 저장 목록 CSV는 좌표가 없어 장소 이름으로 위치를 찾음(Nominatim 초당 1회, 여행 지역 우선 — 몇 곳은 못 찾거나 다르게 찾을 수 있음). 목록별로 지울 수 있고 백업 파일에도 담김 (`docs/saved.js`)
- 🧭 길찾기 연결: 카카오맵·네이버지도(한국), Apple 지도, Google 지도
- 🔢 **번호 = 방문 순서**: 일정 목록의 번호 배지, 지도 핀 번호, 지도 아래 카드 번호가 모두 같음 (항공편은 ✈ 표시, 번호 없음)
- 🗺 **동선 지도**: 그날 일정 순서대로 핀을 선으로 잇고 진행 방향 화살표 표시. 아래 카드 줄을 넘기거나 핀을 누르면 해당 핀이 강조되고 지도가 그 장소와 다음 장소까지 부드럽게 확대해 따라감(지도를 움직이면 위에 **초기화** 버튼이 나타나 하루 동선 전체·첫 장소로 되돌림, 다른 탭에 다녀와도 보던 화면 유지). 카드에는 ‘다음 번호까지 도보 N분 · 거리’를 보여 줌. 카드를 한 번 더 누르면 일정 상세. **전체 일정**을 고르면 날짜별 색으로 모든 날의 동선을 한 지도에
- ✨ **동선 추천**: 가고 싶은 장소만 넣어 두면 이동 거리가 가장 짧은 순서를 계산해 지도로 비교(기존 점선 ↔ 추천 실선)하고, 오른쪽 위 **적용** 한 번에 일정 순서를 맞춤. 시간을 정한 일정은 그대로 두고 시간 미정 장소만 재배치하며, 출발점(자동·지금 1번부터·현재 위치), 출발한 곳으로 돌아오기, 예상 시각 채우기(첫 시각 + 머무는 시간) 선택 가능. 바꾼 뒤 **되돌리기** 지원. 장소 13곳까지는 정확한 최단 순서, 그보다 많으면 근사 계산. 거리는 직선 기준(실제 도로·대중교통 경로 아님)
- 🎟 **티켓 타임라인**: 등록한 티켓을 Day 1 → Day 2 … 날짜별로 묶고 그날 안에서는 시간순으로 나열(연결된 일정의 번호·시간 표시). 여행 중이면 오늘 날짜로 바로 이동, 일정에 연결 안 된 티켓은 맨 아래 ‘여행 전체’
- 🗺 지도에서 추천 장소(주변 음식점 등)도 함께 보기
- 🤖 Claude 연동: 앱에서 **Claude로 일정 만들기** → Claude가 짠 일정의 JSON 코드 블록을 **Claude 일정 붙여넣기**로 가져오기 (장소 좌표 자동 검색)
- 🔄 **일정 업데이트**: 여행 안 ⋯ → **일정 업데이트**에 바뀐 내용(예: ‘둘째 날 비 와서 실내 위주로’, ‘귀국편 19:40으로 변경’)을 적고 **Claude에게 보내기** → 지금 일정(일정마다 id 포함)과 함께 Claude 새 대화가 열림. 답변을 붙여넣으면 지금 일정과 비교해 **바뀜 · 새 일정 · 빠짐 · 그대로**로 보여 주고, 반영할 것만 골라 적용(완료 체크·메모·티켓·게이트·좌석은 유지, 빠지는 일정의 티켓은 연결만 풂). 적용 뒤 일정 탭에서 **되돌리기**. id가 없는 답변이라도 날짜가 겹치면 ‘이 여행에 반영 / 새 여행으로 추가’를 물어봄 (`docs/update.js`)
  - 같은 날 안의 변경도 반영: 시각·이름·장소 변경, 추가·삭제, 그리고 시간이 없는 일정의 **방문 순서**(지금 순서 → 바뀐 순서를 날짜별로 보여 주고 따로 끌 수 있음). 새 일정도 답변에 적힌 자리(예: 두 장소 사이)에 들어감
  - 여행 날짜만 밀렸으면 **여행 정보 편집**에서 시작일을 바꾸면 종료일과 모든 일정(항공편 도착일 포함)이 같은 날짜만큼 함께 옮겨짐(끌 수 있음, 되돌리기 가능)
- 🔗 링크 공유: `#import=` 링크를 열면 상대방 앱에 일정이 바로 추가됨
- 📷 **항공권으로 추가**: e티켓 확인서·탑승권 캡처나 사진, 예약 확인 PDF를 고르면 편명·출발/도착 공항·날짜·시각·좌석·게이트·예약번호를 읽어 항공편으로 넣어 줌. 왕복이면 두 편을 한 번에, 이미 있는 편이면 읽은 값으로 채움. 고른 파일은 그 항공편의 티켓으로 함께 보관. 예약 메일·문자 내용을 붙여넣어도 됨. 탑승권 바코드(IATA BCBP)는 zxing-wasm, 사진 글자는 Tesseract.js(한국어+영어)로 **모두 기기 안에서** 읽고 서버로 보내지 않음 (도구는 처음 쓸 때 약 8MB를 한 번 내려받음)
- ✈️ 항공편: 편명·출발/도착 공항(IATA)·시각을 등록하면 비행 시간(시간대 반영)과 다음 날 도착(+1)을 계산하고, 도착일에도 ‘도착’ 줄을 보여 줌
- 🅿️ 인천공항 터미널과 주차대행: 운항 항공사로 T1/T2를 자동 판단하고(직접 변경 가능), 해당 터미널의 **공식 주차대행 예약 페이지**와 접수 장소, ‘출발 3시간 전’ 안내를 표시. 귀국편이 다른 터미널에 도착하면 경고
- 🚪 게이트: 출발 전날·당일 일정 맨 위에 출발 카드. **게이트 확인**에서 인천공항 출발 현황·Google·네이버·FlightAware를 바로 열거나, **Claude에서 조회** → 답변을 붙여넣으면 시각·터미널·게이트가 자동 반영
- 🎟 티켓: 탑승권·입장권의 QR 이미지나 PDF를 일정에 연결해 보관. PDF는 기기에서 쪽마다 이미지로 바꿔 오프라인에서도 바로 열리고, 크게 보기는 흰 바탕 + 화면 꺼짐 방지
- 📆 **구글 캘린더 동기화**: 구글 계정을 연결하고 여행마다 **구글 캘린더에 넣기**를 켜면, 앱이 만든 ‘여행메이트’ 캘린더에 여행 기간(종일)·시간을 정한 일정(그 장소의 현지 시간대)·비행(출발/도착 공항 시간대, 3시간 전 알림)·시간 미정 장소(날마다 종일 일정 하나, 방문 순서대로)를 넣음. 앱에서 고치면 몇 초 뒤 바뀐 일정만 수정하고, 빠진 일정·끈 여행·지운 여행의 일정은 지움 (`docs/gsync.js`)
- ☁️ **구글 드라이브 백업**: 일정·구글 저장 장소·티켓 파일을 드라이브의 앱 전용 숨은 공간에 자동 백업(바뀌면 몇 초 뒤, 티켓은 새것만). 다른 휴대폰에서 같은 계정을 연결하면 ‘드라이브에 더 최근 백업이 있어요’ → **불러오기**. 다른 기기가 더 최근에 백업했으면 덮어쓰지 않고 불러오기/덮어쓰기를 물어봄
- 📅 **캘린더 파일로 내보내기**(로그인 없이): 여행 안 ⋯ → `.ics` 파일 저장 → 열면 구글·iPhone 캘린더에 추가
- 💾 데이터는 기기에 저장, 구글 드라이브 백업 또는 백업 파일로 내보내기/불러오기(티켓 파일 포함), 일정 텍스트 공유

장소 데이터: © OpenStreetMap contributors (Overpass API, Nominatim). API 키가 필요 없습니다.

### 항공편 · 게이트 · 주차대행 참고
- **인천공항 제2터미널 항공사 (2026년 기준 14개)**: 대한항공·아시아나항공(2026-01-14 이전)·진에어·에어부산·에어서울, 델타·에어프랑스·KLM·가루다인도네시아·샤먼항공·중화항공·아에로멕시코·스칸디나비아항공·버진애틀랜틱. 나머지는 제1터미널이며, 공동운항편은 실제 운항 항공사 기준입니다. 목록은 `docs/flights.js`의 `ICN_T2`에서 고칩니다.
- **주차대행**: 인천공항 공식 서비스는 예약 필수(현장 접수 불가)이고 맡긴 터미널에서만 차를 찾을 수 있습니다. 링크는 공식 안내 페이지(T1 `airport.kr/ap_ko/960`, T2 `airport.kr/ap_ko/961`)로 연결합니다.
- **게이트 자동 조회를 하지 않는 이유**: 인천공항 운항 정보 API(공공데이터포털)는 인증키가 필요하고 브라우저에서 직접 부를 수 없어(CORS), 서버 없이 GitHub Pages에서만 도는 이 앱에서는 ‘공식 페이지 열기 + Claude 조회 결과 붙여넣기 + 직접 입력’으로 처리합니다. 완전 자동이 필요하면 키를 숨겨 둘 작은 프록시 서버(예: Cloudflare Workers)를 추가해야 합니다.
- 공항 좌표·시간대: [mwgg/Airports](https://github.com/mwgg/Airports) (MIT)에서 188개 공항만 추려 `docs/flights.js`에 넣었습니다.
- PDF 변환: [pdf.js](https://github.com/mozilla/pdf.js) `pdfjs-dist@6.5.438` (Apache-2.0)을 `docs/vendor/pdfjs/`에 넣고, PDF 티켓을 추가할 때만 불러옵니다 (`SOURCE.md` 참고).
- 항공권 읽기: [Tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 · tesseract.js-core 7.0.0 (Apache-2.0)과 한국어·영어 학습 데이터(`4.0.0_best_int`)를 `docs/vendor/tesseract/`에, [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT, zxing-cpp Apache-2.0)를 `docs/vendor/zxing/`에 넣었습니다. 항공권으로 추가할 때만 불러옵니다 (각 폴더의 `SOURCE.md`). 읽은 글자에서 항공편을 찾는 규칙은 `docs/flights.js`의 `scanFlightsText`·`parseBCBP`에 있습니다.

### 구글 계정 연동 준비 (처음 한 번, 약 10분)
이 앱은 서버 없이 GitHub Pages에서만 돌기 때문에, 구글 로그인에 쓸 **OAuth 클라이언트 ID**를 내 구글 클라우드에서 한 번 만들어야 합니다(무료). 앱의 첫 화면 ⋯ → **구글 계정 연동**에도 같은 안내와 복사 버튼이 있습니다.

1. [새 프로젝트 만들기](https://console.cloud.google.com/projectcreate) — 이름은 아무거나 (예: `tripmate`)
2. [API 라이브러리](https://console.cloud.google.com/apis/library)에서 **Google Calendar API**와 **Google Drive API**를 각각 **사용**
3. [OAuth 동의 화면](https://console.cloud.google.com/auth/overview) — 앱 이름 `여행메이트`, 대상 **외부**, **테스트 사용자**에 내 Gmail 추가 (게시하지 않고 테스트 상태로 두면 나만 씀)
4. [클라이언트](https://console.cloud.google.com/auth/clients) → 클라이언트 만들기 → 유형 **웹 애플리케이션**
   - 승인된 JavaScript 원본: `https://hng0429.github.io`
   - 승인된 리디렉션 URI: `https://hng0429.github.io/Draft/`
5. 만든 클라이언트 ID(`…apps.googleusercontent.com`)를 앱의 **구글 계정 연동** 화면에 붙여넣고 **저장하고 구글로 연결**. 기기마다 넣기 싫으면 `docs/gsync.js`의 `CLIENT_ID`에 넣어 두면 됩니다(클라이언트 ID는 비밀번호가 아니라 공개돼도 되는 값)
6. 처음 연결할 때 ‘Google에서 확인하지 않은 앱’이 나오면 **고급 → 여행메이트(으)로 이동**, 권한 화면에서 캘린더·드라이브 항목을 모두 체크

알아 둘 점
- **권한은 최소한만**: 캘린더는 `calendar.app.created`(앱이 만든 캘린더만 만들고 고침, 다른 일정은 못 봄), 드라이브는 `drive.appdata`(앱 전용 숨은 폴더만, 내 드라이브 파일은 못 봄). 로그인 토큰은 그 기기에만 저장되고, 일정은 내 구글 계정으로만 보냅니다
- **한 시간마다 다시 연결**: 서버가 없는 웹앱은 구글 정책상 한 시간짜리 토큰만 받을 수 있습니다(새로 고침 토큰 없음). 끝난 뒤 바뀐 일정은 기억해 두었다가 일정 탭·첫 화면의 ‘구글에 반영 안 된 변경이 있어요’를 눌러 다시 연결하면 반영합니다(같은 계정이면 계정 선택 없이 바로 돌아옴)
- 캘린더에서 직접 고친 일정은 앱에서 그 일정을 다시 바꿀 때 앱 내용으로 덮어씁니다. 연결을 해제해도 캘린더와 드라이브 백업은 구글에 남습니다(드라이브 백업은 드라이브 설정 → 앱 관리에서 지움)
- 백업 파일은 한 번에 올리는 방식이라 5MB가 넘는 티켓 파일은 드라이브에 올리지 않습니다(연동 화면에 개수 표시)
- 참고 문서: [Calendar API 권한 범위](https://developers.google.com/calendar/api/auth) · [클라이언트 측 웹 앱 OAuth](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) · [드라이브 앱 데이터 폴더](https://developers.google.com/drive/api/guides/appdata)

### 디자인: Apple 디자인 규칙 + Liquid Glass
이 저장소에는 Claude Code 프로젝트 스킬 세 개가 들어 있어, 이 폴더에서 Claude Code를 쓰면 자동으로 로드됩니다.

| 스킬 | 역할 | 출처 |
| --- | --- | --- |
| [`apple-design-skill`](.claude/skills/apple-design-skill/SKILL.md) | 화면 규칙: 접근성·플랫폼 관례·시각·상호작용·글쓰기 5가지 관점 리뷰, 대비 검증된 토큰, Liquid Glass 체크리스트 | [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) 플러그인 빌드 (MIT) |
| [`apple-design`](.claude/skills/apple-design/SKILL.md) | 움직임 규칙: 즉각 반응, 끊을 수 있는 애니메이션, 스프링, 속도 이어받기, 운동량 투영, 고무줄 경계 | [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) |
| [`apple-hig-web`](.claude/skills/apple-hig-web/SKILL.md) | 이 앱에 적용한 결정 요약 (토큰·컴포넌트·체크리스트) | 이 저장소 |

- 화면 규칙 스킬은 Apple 가이드라인 원문 페이지를 뺀 **플러그인 빌드**만 넣었습니다. 원문은 MIT 라이선스 대상이 아니라서 공개 저장소에 두지 않습니다 (`SOURCE.md`, `NOTICE.md` 참고).
- **Liquid Glass**: [dashersw/liquid-glass-js](https://github.com/dashersw/liquid-glass-js)(MIT)의 셰이더 구성(그라디언트 틴트·림 라이트·가장자리 굴절광·캡슐 모양)을 실시간 CSS `backdrop-filter`로 옮겨, 탭 바·바 버튼·메뉴·액션 시트·알림·지도 컨트롤에만 썼습니다. 라이브러리 자체는 페이지를 한 번 캡처해 비추는 방식이라 내용이 계속 바뀌는 이 앱에는 넣지 않았습니다. 이유와 대응표: [`references/liquid-glass-js.md`](.claude/skills/apple-hig-web/references/liquid-glass-js.md).
- 접근성: 모든 글자 4.5:1 이상, Dynamic Type, 다크 모드, 동작 줄이기(크로스페이드), 투명도 줄이기(불투명 재질), 대비 증가를 지원합니다.

파일 구성: `docs/core.js`(데이터·검색·가져오기·동선 최적화 로직), `docs/flights.js`(공항·항공사·터미널·주차대행·운항 정보·항공권 글자/바코드 해석), `docs/scan.js`(항공권 이미지·PDF 읽기), `docs/tickets.js`(티켓 보관 IndexedDB·PDF 변환), `docs/update.js`(일정 업데이트 비교), `docs/saved.js`(구글 저장 장소 가져오기), `docs/gsync.js`(구글 로그인·캘린더 동기화·드라이브 백업·.ics), `docs/app.js`(UI·스프링 애니메이션), `docs/style.css`(디자인 토큰·Liquid Glass 재질·컴포넌트).

## 배포 (GitHub Pages)
1. GitHub 저장소 → **Settings → Pages**
2. **Source: Deploy from a branch**, Branch: `claude/wonderful-bell-iby5l8`, Folder: `/docs` → **Save**
3. 1~2분 뒤 `https://hng0429.github.io/Draft/` 에서 접속

## Claude 프로젝트 지침으로 쓰기 (선택)
Claude에서 **프로젝트**를 만들고 지침(Custom instructions)에 아래 내용을 넣어 두면, 그 프로젝트에서 여행 일정을 부탁할 때마다 앱에 붙여넣을 수 있는 형식으로 답해 줍니다.

```
여행 일정을 짜 달라고 하면, 일정을 보기 좋게 설명한 뒤 마지막에 '여행메이트' 앱에 가져올 수 있도록 아래 형식의 JSON 코드 블록 하나를 출력해줘.
- date는 YYYY-MM-DD, time은 24시간제 HH:MM
- place는 지도에서 검색되는 정확한 장소명(현지 공식 명칭), address는 가능한 한 구체적인 주소
- lat/lon은 알고 있으면 넣고, 확실하지 않으면 생략
- 식사·카페 일정도 포함하고, memo에는 추천 메뉴·예약·이동 팁을 짧게 적어줘
- 비행기 이동은 flight 객체로: no(편명), from/to(IATA 공항 코드), arr(도착 현지 시각), arrDate(도착 날짜가 다를 때만). 이때 time은 출발 시각
- 내가 알려 준 항공편만 flight로 넣고, 편명을 모르면 지어내지 말 것
{"tripmate":1,"name":"여행 제목","start":"YYYY-MM-DD","end":"YYYY-MM-DD","items":[{"date":"YYYY-MM-DD","time":"09:05","title":"인천 → 나리타","flight":{"no":"KE703","from":"ICN","to":"NRT","arr":"11:30"}},{"date":"YYYY-MM-DD","time":"13:00","title":"일정 이름","place":"장소명","address":"주소","lat":0,"lon":0,"memo":"메모"}]}
```
