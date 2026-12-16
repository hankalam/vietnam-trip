# 베트남 가족여행 오프라인 웹앱

2027년 1월 21일~30일, 다낭·호이안·나트랑.

- PC에서 보기: `node serve.mjs` 실행 후 http://localhost:5173
- 추천 장소: `places.js`, 좌표·이동 시간·오프라인 지도: `geo.js`(자동 생성), 지도 화면: `map.js`
- 기본 일정: `data.js`. 앱에서 고친 내용은 각 휴대폰에만 저장되고 이 파일보다 우선한다.
- 휴대폰에 설치하려면 HTTPS 주소에 올려야 한다. 빌드 없이 `index.html`, `app.js`, `data.js`, `places.js`, `geo.js`, `map.js`, `vendor/`, `styles.css`, `sw.js`, `manifest.webmanifest`, `icons/`를 그대로 올리면 된다.
- 다시 올릴 때는 `sw.js`의 `CACHE` 버전 숫자를 올린다.
- 예약번호나 숙소 주소는 `data.js`에 적지 말고 앱에서 입력한다. 올린 파일은 주소를 아는 누구나 볼 수 있다.
