# 베트남 가족여행 오프라인 웹앱

2027년 1월 21일~30일, 다낭·호이안·나트랑.

- PC에서 보기: `node serve.mjs` 실행 후 http://localhost:5173
- 추천 장소: `places.js`, 좌표·이동 시간·오프라인 지도: `geo.js`(자동 생성), 지도 화면: `map.js`
- 기본 일정: `data.js`. 앱에서 고친 내용은 각 휴대폰에만 저장되고 이 파일보다 우선한다.
- 휴대폰에 설치하려면 HTTPS 주소에 올려야 한다. 빌드 없이 `index.html`, `app.js`, `data.js`, `places.js`, `geo.js`, `map.js`, `vendor/`, `styles.css`, `sw.js`, `manifest.webmanifest`, `icons/`를 그대로 올리면 된다.
- 다시 올릴 때는 `sw.js`의 `CACHE` 버전 숫자를 올린다.
- 예약번호나 숙소 주소는 `data.js`에 적지 말고 앱에서 입력한다. 올린 파일은 주소를 아는 누구나 볼 수 있다.

## 사진과 구글 평점

- `photos.js`와 `img/`의 사진은 위키미디어 공용의 자유 이용 사진입니다. `PHOTOS`는 장소별, `ITEM_PHOTOS`는 일정 항목별 사진이고, 작가와 이용 조건은 사진 아래에 나옵니다. 사진을 바꿀 때는 파일 이름도 바꾸고 `sw.js`의 목록을 고치세요.
- AI에게 물어보기는 질문과 일정을 휴대폰 공유 창으로 넘깁니다. 답은 고른 AI 앱에서 봅니다.
- 구글 평점은 저장하지 않고 열 때마다 구글 공식 부품으로 불러옵니다. `google.js`의 `GOOGLE_KEY`에 키를 넣으면 켜지고, 비어 있으면 구글 지도로 가는 버튼이 나옵니다.
- 키는 웹사이트 `https://hankalam.github.io`와 `Maps JavaScript API`, `Places UI Kit`으로 제한하고 하루 사용량 한도를 정한 것만 넣으세요.
