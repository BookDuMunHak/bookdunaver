# BookDu Naver Blog Studio

네이버 블로그에 올릴 원고를 작성하고 검토하는 한국어 작업실입니다. PC·모바일에서 게시 모습을 확인하고 제목, 본문, 태그, 이미지를 준비한 뒤 네이버에서 직접 게시합니다. 발행 상태도 사용자가 직접 표시합니다.

## 설치 및 실행

Node.js 22 이상과 npm을 사용합니다.

```sh
npm ci
npm run dev
```

터미널에 표시된 로컬 주소의 `/bookdunaver/` 경로를 여세요. 처음 접속하면 예시 게시물 세 편이 샘플 표시와 함께 나타납니다.

```sh
npm run typecheck
npm run build
npm run preview
```

브라우저 테스트는 프로덕션 빌드를 대상으로 실행합니다.

```sh
npx playwright install chromium
npm run build
npm test
```

시스템 Chromium을 사용하려면 `BOOKDU_CHROMIUM_PATH=/usr/bin/chromium npm test`처럼 지정합니다.

## 화면과 주요 기능

| 화면 | 사용 방법 |
| --- | --- |
| 가상 블로그 | 상단 **블로그 보기**에서 프로필, 카테고리, 게시물 목록을 확인합니다. 게시물을 열어 PC·모바일 보기와 복사·다운로드를 사용할 수 있습니다. |
| 대시보드 | 상태별 개수를 확인하고, 제목·카테고리·태그로 검색하거나 카테고리로 좁힙니다. 새 게시물을 만들고 기존 원고를 열거나 복제·삭제할 수 있습니다. |
| 편집 | 제목·카테고리·상태·태그를 설정합니다. 본문, 소제목, 이미지, 인용문, 구분선, 목록을 블록으로 추가하고 화살표로 순서를 바꿉니다. 텍스트를 선택한 후 굵게·강조·색상·링크를 적용합니다. 목록 항목은 줄을 바꿔 작성합니다. |
| 미리보기 | PC와 모바일 본문 폭을 전환합니다. 제목, 작성일, 정렬, 이미지 너비와 설명, 태그를 확인할 수 있습니다. 실제 네이버 게시 화면과 차이가 있을 수 있습니다. |
| 복사 및 다운로드 | 제목·서식 본문·일반 텍스트 본문·태그·전체 텍스트를 따로 복사합니다. 원본 이미지와 순번이 붙은 ZIP 파일을 내려받을 수 있습니다. |
| 백업 | 원고와 참조 이미지가 포함된 JSON을 내보냅니다. 가져온 원고는 새 게시물로 추가됩니다. |

글과 이미지 원본은 현재 브라우저 프로필의 IndexedDB에 자동 저장됩니다. 주소 또는 브라우저 프로필을 바꾸면 다른 저장소가 사용됩니다. 사이트 데이터 삭제나 기기 변경에 대비해 JSON 백업을 내려받아 보관하세요. 복제한 글은 원본과 이미지를 공유합니다.

## 네이버에 옮기기

1. **미리보기**에서 PC와 모바일을 확인합니다.
2. **복사 및 다운로드**에서 제목과 본문을 각각 복사한 뒤 스마트에디터 ONE의 해당 입력란에 붙여넣습니다.
3. 붙여넣기 결과에 맞춰 문단과 서식을 조정합니다. 서식 복사가 제한되는 브라우저에서는 일반 텍스트 복사 또는 선택된 텍스트의 수동 복사를 사용할 수 있습니다.
4. 이미지 번호 표식을 기준으로 내린 원본을 차례대로 직접 업로드하고 표식을 지웁니다. 이미지 설명과 태그를 각각 옮깁니다.
5. 네이버에서 최종 화면을 확인하고 원하는 시점에 직접 발행합니다.

[네이버 스마트에디터 ONE 붙여넣기 검증 가이드](docs/NAVER_COPY_TEST.md)

## 콘텐츠 JSON 가져오기

`content/posts/`에 작성 예제가 있습니다. **백업 → JSON 가져오기**에서 게시물 객체 한 개, 게시물 배열, 또는 앱 백업 파일을 선택합니다. 앱은 블록의 `lines`에 텍스트 조각과 서식을 저장합니다. 간단한 원고에는 `text`를 사용할 수 있습니다.

```json
{
  "title": "산책하며 읽은 책",
  "category": "책과 독서",
  "tags": ["산책", "읽기"],
  "blocks": [
    { "type": "heading", "text": "저녁 산책" },
    { "type": "paragraph", "lines": [[{"text": "읽고 나서 오래 남은 구절", "bold": true}]] },
    { "type": "image", "src": "/images/reading.svg", "align": "center", "width": 75, "caption": "전자책과 종이책" }
  ]
}
```

정적 이미지 참조는 앱의 `public/images/`에 실제로 들어 있는 파일이어야 합니다. 로컬 이미지 원본을 편집기에서 추가하고 백업을 내보내면 이미지 바이너리까지 함께 옮길 수 있습니다. `content/posts/`에 원고를 한 파일당 한 편씩 저장하면 빌드에 포함됩니다. 앱은 브라우저마다 파일 이름별로 한 번만 원고를 추가합니다. 기존 파일을 수정한 원고는 JSON 가져오기를 사용하면 브라우저에서 편집한 내용과 별도로 열 수 있습니다. 빌드에 포함하는 원고와 이미지에는 개인정보나 비밀을 넣지 마세요.

## GitHub Pages 배포와 색인 제외 확인

1. 저장소를 **Private**으로 유지합니다. 비공개 저장소에서 GitHub Pages를 사용할 수 있는 요금제와 조직 정책인지 확인합니다.
2. **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택합니다.
3. PR을 `main`에 병합하면 `.github/workflows/deploy.yml`이 프로덕션 빌드를 만들어 GitHub Pages에 배포합니다. Pages 설정과 Actions 실행 결과에 따라 실제 주소를 확인할 수 있습니다.

예상 주소는 [https://bookdumunhak.github.io/bookdunaver/](https://bookdumunhak.github.io/bookdunaver/)입니다. 블로그 홈은 `#/blog`, 게시물은 `#/blog/post/…`를 사용합니다. 이 경로를 새로고침하면 GitHub Pages가 같은 앱 HTML을 반환하고 브라우저가 해당 화면을 복원합니다. 브라우저에서 작성한 원고 링크는 해당 데이터가 있는 브라우저에서 열립니다.

배포 후 HTML과 크롤링 정책을 확인합니다.

```sh
SITE_URL='https://bookdumunhak.github.io/bookdunaver'
curl -fsS "$SITE_URL/" | rg -i '<meta name="robots" content="noindex, nofollow">'
curl -fsS -o /dev/null -w '%{http_code}\n' "$SITE_URL/images/ai.svg"
curl -fsS "$SITE_URL/robots.txt"
curl -i 'https://bookdumunhak.github.io/robots.txt'
```

대시보드, 블로그 홈, 상세, 편집 미리보기에서 같은 HTML의 `noindex, nofollow` 메타 태그를 사용합니다. GitHub Pages에서는 앱이 이미지·정적 파일에 `X-Robots-Tag` 같은 사용자 정의 응답 헤더를 설정할 수 없습니다. 프로젝트가 제공하는 `/bookdunaver/robots.txt`는 차단 규칙을 두지 않습니다. 크롤러가 실제로 읽는 파일은 호스트 루트인 `https://bookdumunhak.github.io/robots.txt`입니다. 루트 사이트를 운영한다면 `/bookdunaver/` 크롤링을 막는 규칙이 없어야 검색엔진이 HTML의 `noindex`를 읽을 수 있습니다. 사이트맵 생성 및 검색엔진 등록 기능은 없습니다.

**색인 제외는 접근 제어가 아닙니다.** 공개 Pages 주소를 아는 외부 사용자는 앱과 빌드에 포함된 글 및 이미지에 접근할 수 있습니다. 민감한 원고와 개인정보가 담긴 이미지·백업은 배포 파일에 추가하지 마세요. 비공개 운영 방법은 [배포 문서](docs/PRIVATE_DEPLOYMENT.md)를 참고하세요.

## 소스 구조와 향후 개선

- `src/pages/`와 `src/components/`에 대시보드, 편집기, 미리보기가 있습니다.
- `src/lib/`와 `src/types/`에 IndexedDB 저장, 원고 검증, 복사·내보내기, 블록 타입이 있습니다.
- `content/posts/`와 `public/images/`에 한국어 샘플 세 편과 프로젝트에서 제작한 삽화가 있습니다.
- 네이버 붙여넣기 호환성 기록, 브라우저별 편집 동작 검증, 원고 변경 이력 보관을 향후 개선할 수 있습니다.
