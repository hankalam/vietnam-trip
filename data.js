// 여행 기본 데이터. 앱에서 고친 내용은 휴대폰(localStorage)에 따로 저장되며 이 파일은 초안이다.
// p: places.js의 장소, opts: 바꿔 고를 수 있는 추천 후보, stay: 예약한 숙소, dur: 머무는 시간(분)
// walk: 0 거의 안 걸음, 1 조금, 2 보통, 3 많이
// ref/offset: 예약(항공편) 시각을 기준으로 몇 분 뒤인지. 예약 시각을 넣으면 함께 움직인다.
// area: 같은 값끼리만 '다른 날과 맞바꾸기'가 된다.
export const CHECKED_AT = '2026년 12월 17일';

export const DAYS = [
  { date: '2027-01-21', city: '인천 → 다낭', area: 'fly', title: '밤 비행기로 출발',
    tip: '현지 시각은 한국보다 2시간 느립니다. 자정 무렵 도착하니 숙소에 늦은 체크인을 미리 알려두세요.', rain: '',
    items: [
      { id: 'a1', time: '17:55', dur: 150, ref: 'f1', offset: -180, title: '인천공항 도착', kind: '이동', walk: 1, note: '체크인, 수하물, 출국심사. 저녁은 공항에서 미리 드세요. 터미널은 항공권에서 확인하세요.' },
      { id: 'a2', time: '20:55', dur: 0, ref: 'f1', offset: 0, title: '인천 출발', kind: '항공', walk: 0, note: '기내가 서늘할 수 있으니 부모님 겉옷과 상비약은 손가방에.' },
      { id: 'a3', time: '23:50', dur: 45, title: '다낭 도착(예상)', kind: '항공', walk: 1, p: 'dad', note: '베트남 시각 기준 예상입니다. 정확한 시각은 항공권을 보고 수정하세요. 입국심사와 짐 찾기에 45분을 잡았습니다.' },
    ] },
  { date: '2027-01-22', city: '다낭', area: 'arrive', title: '시내를 가볍게, 밤에는 용다리',
    tip: '새벽에 숙소에 들어가는 날이라 오전을 비웠습니다. 금요일이라 밤에 용다리 불쇼를 볼 수 있습니다.', rain: '린응사 대신 참 조각 박물관으로 바꾸세요. 실내이고 1시간이면 충분합니다.',
    items: [
      { id: 'b0', time: '00:50', dur: 30, title: '숙소 체크인', kind: '숙소', walk: 0, stay: 'h1', note: '호텔 픽업이나 차량을 미리 예약하면 편합니다.' },
      { id: 'b1', time: '09:00', dur: 90, title: '늦은 조식과 휴식', kind: '휴식', walk: 0, stay: 'h1', note: '숙소 조식 마감 시간을 확인하세요.' },
      { id: 'b2', time: '10:50', dur: 25, title: '다낭 대성당', kind: '관광', walk: 1, p: 'dnChurch', note: '' },
      { id: 'b3', time: '11:25', dur: 50, title: '한시장 구경', kind: '쇼핑', walk: 2, p: 'hanMarket', note: '말린 과일과 얇은 겉옷을 사기 좋습니다.' },
      { id: 'b4', time: '12:30', dur: 70, title: '점심', kind: '식사', walk: 0, p: 'bepHen', opts: ['bepHen', 'anThoi', 'mq1a', 'bcc109'], note: '' },
      { id: 'b5', time: '13:50', dur: 45, title: '커피 한잔', kind: '식사', walk: 0, p: 'congDn', opts: ['congDn', 'reply1988', 'namHouse'], note: '' },
      { id: 'b6', time: '14:50', dur: 60, title: '숙소에서 낮잠', kind: '휴식', walk: 0, stay: 'h1', note: '' },
      { id: 'b7', time: '16:10', dur: 70, title: '린응사 해수관음상', kind: '관광', walk: 2, p: 'linhUng', note: '해 지기 전 바다 전망이 좋은 시간입니다.' },
      { id: 'b8', time: '17:50', dur: 90, title: '해산물 저녁', kind: '식사', walk: 0, p: 'moc', opts: ['moc', 'bepCuon', 'madameLan'], note: '' },
      { id: 'b9', time: '20:30', dur: 50, title: '용다리 불쇼', kind: '관광', walk: 1, p: 'dragon', note: '밤 9시 시작 전에 자리를 잡으세요.' },
      { id: 'b10', time: '21:45', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h1', note: '' },
    ] },
  { date: '2027-01-23', city: '다낭', area: 'dn', title: '바나힐 하루',
    tip: '가장 많이 걷는 날이라 오후에는 숙소와 마사지로 쉽니다. 산 위는 쌀쌀하니 겉옷과 얇은 우비를 챙기세요.', rain: '안개나 비가 심하면 오행산·호이안 날과 통째로 맞바꾸세요.',
    items: [
      { id: 'c1', time: '09:00', dur: 100, title: '케이블카와 골든브리지', kind: '관광', walk: 2, p: 'bana', note: '사람이 몰리기 전에 다리부터 보세요. 왕복 차량을 예약하면 내려와서 차를 찾지 않아도 됩니다.' },
      { id: 'c2', time: '10:50', dur: 60, title: '프랑스 마을 산책', kind: '관광', walk: 2, p: 'bana', note: '계단과 경사가 있습니다. 힘드시면 바로 카페로 가세요.' },
      { id: 'c3', time: '12:00', dur: 70, title: '산 위에서 점심', kind: '식사', walk: 0, p: 'bana', note: '입장권을 살 때 뷔페 포함권을 고르면 편합니다.' },
      { id: 'c4', time: '13:20', dur: 55, title: '정원 구경 후 내려오기', kind: '관광', walk: 2, p: 'bana', note: '케이블카 줄을 감안해 넉넉히 잡았습니다.' },
      { id: 'c5', time: '15:00', dur: 120, title: '숙소에서 휴식', kind: '휴식', walk: 0, stay: 'h1', note: '' },
      { id: 'c6', time: '17:15', dur: 90, title: '마사지', kind: '휴식', walk: 0, p: 'herbalDn', note: '하루 전에 예약하세요.' },
      { id: 'c7', time: '19:00', dur: 60, title: '속 편한 저녁', kind: '식사', walk: 0, p: 'quanNhan', opts: ['quanNhan', 'bepCuon', 'moc'], note: '' },
      { id: 'c8', time: '20:15', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h1', note: '' },
    ] },
  { date: '2027-01-24', city: '다낭 · 호이안', area: 'dn', title: '오행산과 호이안 등불',
    tip: '호이안은 해 질 무렵부터가 예쁩니다. 낮잠을 꼭 주무시고 오후에 출발하세요.', rain: '오행산은 돌계단이 미끄러우니 빼세요. 호이안에서는 찻집과 마사지로 시간을 보내면 됩니다.',
    items: [
      { id: 'd1', time: '08:30', dur: 50, title: '해변 산책', kind: '관광', walk: 1, p: 'myKhe', note: '조식을 먹고 천천히 걸으세요.' },
      { id: 'd2', time: '10:00', dur: 80, title: '오행산', kind: '관광', walk: 2, p: 'marble', note: '' },
      { id: 'd3', time: '11:45', dur: 60, title: '점심', kind: '식사', walk: 0, p: 'bepCuon', opts: ['bepCuon', 'baDuong', 'quanNhan'], note: '' },
      { id: 'd4', time: '13:00', dur: 100, title: '숙소에서 낮잠', kind: '휴식', walk: 0, stay: 'h1', note: '밤까지 이어지는 날입니다.' },
      { id: 'd5', time: '15:35', dur: 30, title: '복건회관', kind: '관광', walk: 1, p: 'phucKien', note: '구시가 입장권을 먼저 사세요. 차는 시장 근처에서 내립니다.' },
      { id: 'd6', time: '16:20', dur: 30, title: '내원교와 풍흥 고가', kind: '관광', walk: 2, p: 'hoian', note: '두 곳이 붙어 있습니다.' },
      { id: 'd7', time: '16:55', dur: 45, title: '차 마시며 쉬기', kind: '식사', walk: 0, p: 'teahouse', opts: ['teahouse', 'cocobox', 'faifo'], note: '' },
      { id: 'd8', time: '17:45', dur: 75, title: '저녁', kind: '식사', walk: 0, p: 'morningGlory', opts: ['morningGlory', 'cargo', 'madamKieu', 'missLy'], note: '까오러우와 화이트로즈가 호이안 대표 음식입니다.' },
      { id: 'd9', time: '19:05', dur: 30, title: '등불 배', kind: '관광', walk: 1, p: 'boat', note: '' },
      { id: 'd10', time: '19:40', dur: 35, title: '야시장', kind: '쇼핑', walk: 2, p: 'haNight', note: '힘드시면 생략하고 바로 돌아가세요.' },
      { id: 'd11', time: '21:05', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h1', note: '돌아올 차량과 만날 장소를 미리 정해두세요.' },
    ] },
  { date: '2027-01-25', city: '다낭 → 나트랑', area: 'fly', title: '나트랑으로 이동',
    tip: '국내선 시각이 정해지면 예약에 넣으세요. 공항 일정이 함께 바뀝니다. 그 전까지는 오후 1시로 임시 배치합니다.', rain: '저녁은 숙소 근처 식당으로 바꾸세요.',
    items: [
      { id: 'e1', time: '08:30', dur: 90, title: '조식 후 체크아웃', kind: '휴식', walk: 0, stay: 'h1', note: '여권을 금고에 두고 오지 않았는지 확인.' },
      { id: 'e2', time: '11:00', dur: 100, ref: 'f2', offset: -120, title: '다낭공항 도착', kind: '이동', walk: 1, p: 'dad', note: '국내선 터미널로 가세요. 수하물 무게 제한은 국제선과 다를 수 있습니다. 점심은 공항에서 가볍게.' },
      { id: 'e3', time: '13:00', dur: 0, ref: 'f2', offset: 0, title: '다낭 출발', kind: '항공', walk: 0, note: '비행시간 약 1시간 10분.' },
      { id: 'e4', time: '14:10', dur: 35, ref: 'f2', offset: 70, title: '캄란공항 도착', kind: '항공', walk: 1, p: 'cxr', note: '' },
      { id: 'e5', time: '15:40', dur: 60, ref: 'f2', offset: 160, title: '나트랑 숙소 체크인', kind: '숙소', walk: 0, stay: 'h2', note: '' },
      { id: 'e6', time: '17:00', dur: 40, title: '해변 산책', kind: '관광', walk: 1, p: 'promenade', note: '힘드시면 생략하세요.' },
      { id: 'e7', time: '18:00', dur: 70, title: '저녁', kind: '식사', walk: 0, p: 'dvq', opts: ['dvq', 'yens', 'lanterns'], note: '' },
      { id: 'e8', time: '19:30', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h2', note: '' },
    ] },
  { date: '2027-01-26', city: '나트랑', area: 'nt', title: '시내 명소와 머드온천',
    tip: '더워지기 전에 명소를 보고 오후에는 따뜻한 물에서 쉽니다.', rain: '포나가르 탑만 짧게 보고, 롱선사 대신 카페에서 쉬세요.',
    items: [
      { id: 'g1', time: '08:20', dur: 60, title: '포나가르 탑', kind: '관광', walk: 2, p: 'ponagar', note: '조식을 먼저 드시고 출발하세요.' },
      { id: 'g2', time: '09:35', dur: 30, title: '나트랑 대성당', kind: '관광', walk: 1, p: 'ntChurch', note: '' },
      { id: 'g3', time: '10:15', dur: 35, title: '롱선사', kind: '관광', walk: 2, p: 'longson', note: '' },
      { id: 'g4', time: '11:05', dur: 50, title: '점심', kind: '식사', walk: 0, p: 'nguyenLoan', opts: ['nguyenLoan', 'phoHong', 'lanterns'], note: '' },
      { id: 'g5', time: '12:10', dur: 45, title: '커피 한잔', kind: '식사', walk: 0, p: 'rainforest', opts: ['rainforest', 'congNt', 'cccp'], note: '' },
      { id: 'g6', time: '13:10', dur: 90, title: '숙소에서 낮잠', kind: '휴식', walk: 0, stay: 'h2', note: '' },
      { id: 'g7', time: '15:00', dur: 120, title: '머드온천', kind: '휴식', walk: 1, p: 'iresort', opts: ['iresort', 'thapBa'], note: '오래 담그지 말고 물을 자주 드세요.' },
      { id: 'g8', time: '17:50', dur: 70, title: '저녁', kind: '식사', walk: 0, p: 'yens', opts: ['yens', 'lanterns', 'cookbook'], note: '' },
      { id: 'g9', time: '19:20', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h2', note: '' },
    ] },
  { date: '2027-01-27', city: '나트랑', area: 'nt', title: '케이블카 타고 섬으로',
    tip: '1월에는 파도가 있어 배로 도는 섬 투어 대신 빈원더스를 넣었습니다.', rain: '케이블카가 멈추면 해양학 박물관과 롯데마트로 바꾸거나, 쉬는 날과 통째로 맞바꾸세요.',
    items: [
      { id: 'w1', time: '09:20', dur: 40, title: '케이블카 타기', kind: '이동', walk: 1, p: 'vinwonders', note: '당일 운영시간을 출발 전에 확인하세요. 부모님 여권을 챙기세요.' },
      { id: 'w2', time: '10:00', dur: 120, title: '아쿠아리움과 정원', kind: '관광', walk: 3, p: 'vinwonders', note: '11:00 새 쇼, 11:30 인어쇼 시각에 맞춰 움직이면 앉아서 쉴 수 있습니다. 시각은 당일 확인하세요.' },
      { id: 'w3', time: '12:00', dur: 60, title: '섬에서 점심', kind: '식사', walk: 0, p: 'vinwonders', note: '' },
      { id: 'w4', time: '13:10', dur: 40, title: '케이블카로 돌아오기', kind: '이동', walk: 1, p: 'vinwonders', note: '' },
      { id: 'w5', time: '14:10', dur: 120, title: '숙소에서 휴식', kind: '휴식', walk: 0, stay: 'h2', note: '' },
      { id: 'w6', time: '16:30', dur: 90, title: '마사지', kind: '휴식', walk: 0, p: 'annam', note: '하루 전에 예약하세요.' },
      { id: 'w7', time: '18:30', dur: 80, title: '해산물 저녁', kind: '식사', walk: 0, p: 'thanhSuong', opts: ['thanhSuong', 'cookbook', 'lanterns'], note: '' },
      { id: 'w8', time: '20:10', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h2', note: '' },
    ] },
  { date: '2027-01-28', city: '나트랑', area: 'nt', title: '쉬엄쉬엄 쇼핑하는 날',
    tip: '여유를 둔 날입니다. 앞에서 못 한 일정을 여기로 옮기세요.', rain: '담시장을 빼고 롯데마트와 빈컴 플라자 같은 실내로 다니세요.',
    items: [
      { id: 'i1', time: '09:30', dur: 120, title: '숙소 수영장이나 해변', kind: '휴식', walk: 0, stay: 'h2', note: '바다는 안전 깃발을 확인하고, 파도가 높으면 들어가지 마세요.' },
      { id: 'i2', time: '11:45', dur: 50, title: '점심', kind: '식사', walk: 0, p: 'phoHong', opts: ['phoHong', 'nguyenLoan', 'lanterns'], note: '' },
      { id: 'i3', time: '12:50', dur: 110, title: '숙소에서 낮잠', kind: '휴식', walk: 0, stay: 'h2', note: '' },
      { id: 'i4', time: '15:00', dur: 50, title: '담시장 기념품', kind: '쇼핑', walk: 2, p: 'damMarket', note: '' },
      { id: 'i5', time: '16:05', dur: 60, title: '롯데마트 장보기', kind: '쇼핑', walk: 1, p: 'lotteNt', note: '커피, 말린 과일, 과자 선물.' },
      { id: 'i6', time: '17:20', dur: 40, title: '커피 한잔', kind: '식사', walk: 0, p: 'congNt', opts: ['congNt', 'cccp', 'rainforest'], note: '' },
      { id: 'i7', time: '18:10', dur: 70, title: '저녁', kind: '식사', walk: 0, p: 'lanterns', opts: ['lanterns', 'yens', 'thanhSuong'], note: '' },
      { id: 'i8', time: '19:35', dur: 0, title: '숙소로 돌아오기', kind: '휴식', walk: 0, stay: 'h2', note: '' },
    ] },
  { date: '2027-01-29', city: '나트랑', area: 'last', title: '느긋하게 쉬다가 밤에 공항으로',
    tip: '비행기는 30일 새벽 2시지만, 공항에는 오늘 밤에 갑니다. 숙소를 30일 체크아웃으로 잡으면 밤까지 방에서 쉴 수 있습니다.', rain: '혼쫑곶을 빼고 조식 후 바로 카페로 가세요.',
    items: [
      { id: 'j1', time: '09:30', dur: 50, title: '혼쫑곶', kind: '관광', walk: 2, p: 'honchong', note: '' },
      { id: 'j2', time: '11:15', dur: 50, title: '점심', kind: '식사', walk: 0, p: 'dvq', opts: ['dvq', 'phoHong', 'nguyenLoan'], note: '' },
      { id: 'j3', time: '12:20', dur: 40, title: '커피 한잔', kind: '식사', walk: 0, p: 'cccp', opts: ['cccp', 'rainforest', 'congNt'], note: '' },
      { id: 'j4', time: '13:15', dur: 240, title: '짐 싸고 낮잠', kind: '휴식', walk: 0, stay: 'h2', note: '밤을 새우는 일정이라 낮잠이 중요합니다.' },
      { id: 'j5', time: '17:40', dur: 80, title: '마지막 저녁', kind: '식사', walk: 0, p: 'cookbook', opts: ['cookbook', 'yens', 'lanterns'], note: '남은 동을 여기서 쓰세요.' },
      { id: 'j6', time: '19:20', dur: 150, title: '숙소에서 씻고 쉬기', kind: '휴식', walk: 0, stay: 'h2', note: '' },
      { id: 'j7', time: '22:00', dur: 0, title: '공항으로 출발', kind: '이동', walk: 0, stay: 'h2', note: '밤이라 차량을 미리 예약하세요. 여권, 휴대폰, 약 확인.' },
      { id: 'j8', time: '23:00', dur: 0, title: '캄란공항 도착', kind: '이동', walk: 1, p: 'cxr', note: '국제선 터미널로 가세요.' },
    ] },
  { date: '2027-01-30', city: '나트랑 → 인천', area: 'fly', title: '집으로',
    tip: '29일 밤에 공항에 가 있어야 하는 비행기입니다.', rain: '',
    items: [
      { id: 'k1', time: '02:00', dur: 0, ref: 'f3', offset: 0, title: '나트랑 출발', kind: '항공', walk: 0, p: 'cxr', note: '' },
      { id: 'k2', time: '09:00', dur: 0, title: '인천 도착(예상)', kind: '항공', walk: 1, note: '한국 시각 기준 예상입니다. 정확한 시각은 항공권을 보고 수정하세요.' },
    ] },
];

const base = { code: '', vi: '', addr: '', phone: '', memo: '' };
export const BOOKINGS = [
  { ...base, id: 'f1', type: '항공', title: '인천 → 다낭', date: '2027-01-21', time: '20:55', booked: true },
  { ...base, id: 'h1', type: '숙소', title: '다낭 숙소', date: '2027-01-21', time: '', booked: false, memo: '21일~25일, 4박. 5명, 객실 2~3개. 자정 넘어 도착하므로 체크인 날짜는 21일로 예약.' },
  { ...base, id: 'f2', type: '항공', title: '다낭 → 나트랑', date: '2027-01-25', time: '', booked: false },
  { ...base, id: 'h2', type: '숙소', title: '나트랑 숙소', date: '2027-01-25', time: '', booked: false, memo: '25일~30일, 5박 권장. 5명, 객실 2~3개. 29일 밤까지 방을 쓰기 위해서입니다.' },
  { ...base, id: 'f3', type: '항공', title: '나트랑 → 인천', date: '2027-01-30', time: '02:00', booked: true, memo: '29일(금) 밤에 공항으로 출발.' },
];

export const CHECKS = [
  { group: '지금 할 일', items: [
    ['p1', '여권 만료일 확인: 2027년 7월 말 이후까지 남아 있어야 안전'],
    ['p2', '다낭 → 나트랑 국내선 예약 (25일)'],
    ['p3', '다낭 숙소 예약 (21일~25일): 5명이라 객실 2~3개, 같은 층과 늦은 체크인 요청'],
    ['p4', '나트랑 숙소 예약 (25일~30일): 객실 2~3개, 같은 층 요청'],
    ['p5', '여행자보험 가입: 70대는 가입 조건과 보장 한도가 다를 수 있어 먼저 확인'],
    ['p6', '부모님 복용약과 영문 처방전 준비'],
  ] },
  { group: '출발 일주일 전', items: [
    ['q1', '21일 밤 다낭공항 픽업 예약: 5명과 짐이라 16인승 요청'],
    ['q2', '23일 바나힐 왕복 차량(7인승 이상)과 입장권 예약'],
    ['q3', '29일 밤 캄란공항행 차량 예약: 16인승 요청'],
    ['q7', '저녁 식당 5명 자리 예약: 목 식당, 모닝글로리 등'],
    ['q4', '유심 또는 eSIM 준비, Grab 앱 설치와 카드 등록'],
    ['q5', '구글 지도에서 다낭·호이안·나트랑 오프라인 지도 저장'],
    ['q6', '달러 또는 동 환전'],
  ] },
  { group: '출발 3일 전부터', items: [
    ['r1', '베트남 온라인 사전입국신고(PAI) 필요 여부 확인 후 작성'],
    ['r2', '온라인 체크인, 좌석 확인'],
    ['r3', '날씨 보고 바나힐과 호이안 날짜 결정'],
    ['r4', '비행기 모드로 이 앱이 열리는지 확인'],
  ] },
  { group: '짐', items: [
    ['s1', '여권, 항공권, 숙소 예약 확인서(종이 사본도)'],
    ['s2', '긴팔 겉옷: 다낭과 바나힐은 쌀쌀함'],
    ['s3', '얇은 우비나 접이식 우산'],
    ['s4', '미끄럽지 않은 편한 신발'],
    ['s5', '수영복: 머드온천, 수영장'],
    ['s6', '상비약: 지사제, 소화제, 해열제, 파스'],
    ['s7', '모기 기피제, 자외선 차단제'],
    ['s8', '보조배터리(기내 휴대), 충전기'],
  ] },
];

export const PHRASES = [
  { group: '기본', items: [
    ['안녕하세요', 'Xin chào', '신 짜오'],
    ['감사합니다', 'Cảm ơn', '깜 언'],
    ['죄송합니다 / 실례합니다', 'Xin lỗi', '신 로이'],
    ['화장실이 어디예요?', 'Nhà vệ sinh ở đâu?', '냐 베 신 어 더우'],
  ] },
  { group: '식당', items: [
    ['고수는 빼주세요', 'Đừng cho rau mùi (ngò)', '등 쪼 자우 무이 (응오)'],
    ['맵지 않게 해주세요', 'Làm không cay giúp tôi', '람 콩 까이 줍 또이'],
    ['덜 짜게 해주세요', 'Làm nhạt một chút giúp tôi', '람 냣 못 쭛 줍 또이'],
    ['얼음 없는 생수 주세요', 'Cho tôi nước suối, không đá', '쪼 또이 느억 쑤오이, 콩 다'],
    ['계산해 주세요', 'Tính tiền giúp tôi', '띤 띠엔 줍 또이'],
  ] },
  { group: '쇼핑 · 이동', items: [
    ['얼마예요?', 'Bao nhiêu tiền?', '바오 니에우 띠엔'],
    ['너무 비싸요', 'Đắt quá', '닷 꽈'],
    ['여기로 가주세요', 'Cho tôi đến địa chỉ này', '쪼 또이 덴 디아 찌 나이'],
    ['천천히 운전해 주세요', 'Xin chạy chậm thôi', '신 짜이 쩜 토이'],
    ['여기서 기다려 주세요', 'Xin đợi tôi ở đây', '신 더이 또이 어 더이'],
  ] },
  { group: '부모님을 위해', items: [
    ['부모님이 오래 걷기 힘드세요', 'Bố mẹ tôi không đi bộ lâu được', '보 메 또이 콩 디 보 러우 드억'],
    ['엘리베이터가 있나요?', 'Có thang máy không?', '꼬 탕 마이 콩'],
    ['휠체어가 있나요?', 'Có xe lăn không?', '꼬 쌔 란 콩'],
    ['잠깐 앉아도 될까요?', 'Tôi ngồi đây một chút được không?', '또이 응오이 더이 못 쭛 드억 콩'],
    ['약하게 마사지해 주세요', 'Xin làm nhẹ thôi', '신 람 녜 토이'],
  ] },
  { group: '아프거나 급할 때', items: [
    ['도와주세요!', 'Cứu tôi với!', '끄우 또이 버이'],
    ['구급차를 불러주세요', 'Xin gọi xe cấp cứu', '신 고이 쌔 껍 끄우'],
    ['병원으로 가주세요', 'Đưa tôi đến bệnh viện', '드어 또이 덴 벤 비엔'],
    ['가슴이 아파요', 'Tôi bị đau ngực', '또이 비 다우 응윽'],
    ['배가 아파요', 'Tôi bị đau bụng', '또이 비 다우 붕'],
    ['열이 나요', 'Tôi bị sốt', '또이 비 쏫'],
    ['여권을 잃어버렸어요', 'Tôi bị mất hộ chiếu', '또이 비 멋 호 찌에우'],
  ] },
];

export const CONTACTS = [
  ['경찰', '113', '113'],
  ['화재', '114', '114'],
  ['구급차', '115', '115'],
  ['영사안전콜센터 (24시간, 한국어)', '+82-2-3210-0404', '+82232100404'],
  ['주다낭 총영사관 (근무시간)', '+84-236-356-6100', '+842363566100'],
  ['주호치민 총영사관 사건사고 긴급전화', '+84-93-850-0238', '+84938500238'],
];
export const HOSPITALS = [['다낭', 'vinmecDn'], ['나트랑', 'vinmecNt']];

export const GUIDE = [
  ['입국', [
    '한국 여권은 45일까지 무비자입니다. 여권은 입국일 기준 6개월 이상 남아 있어야 안전합니다.',
    '온라인 사전입국신고(PAI)는 다낭공항에서 필수라는 안내와 선택이라는 안내가 엇갈립니다. 도착 3일 전부터 작성할 수 있다고 하니, 공식 사이트에서 확인하고 미리 작성해 두세요.',
    '대행료를 받는 비슷한 사이트가 많습니다. 주소가 immigration.gov.vn으로 끝나는지 확인하세요.',
    '전자담배는 베트남에서 금지되어 있으니 가져가지 마세요.',
  ], [['공식 사전입국신고 사이트', 'https://prearrival.immigration.gov.vn']]],
  ['1월 날씨', [
    '다낭·호이안은 대략 18~25도로 흐리거나 비 오는 날이 잦습니다. 바다 수영은 기대하지 않는 편이 좋습니다.',
    '나트랑은 대략 21~27도로 더 따뜻하고 비가 적습니다. 다만 북동풍 때문에 파도가 높을 수 있습니다.',
    '바나힐 정상은 더 춥습니다. 긴바지와 겉옷이 필요합니다.',
  ]],
  ['이동', [
    'Grab 앱은 타기 전에 요금이 나와 흥정할 필요가 없습니다. 차량 번호를 확인하고 타세요.',
    '5명이 한 차에 타려면 Grab에서 7인승을 고르세요. 짐이 있는 공항 이동은 7인승도 좁으니 16인승을 예약하거나 두 대로 나눠 타세요.',
    '길을 건널 때는 뛰거나 갑자기 멈추지 말고 천천히 일정한 속도로.',
  ]],
  ['돈', [
    '지폐의 0이 많아 헷갈립니다. 특히 2만 동과 50만 동은 색이 비슷하니 꼭 숫자를 보세요.',
    '어림 계산은 0을 하나 떼고 반으로 나누기. 10만 동이면 약 5천 원대입니다.',
    '여행이 설(2027년 2월 6일) 2주 전이라 항공권과 숙소가 오를 수 있습니다. 예약을 서두르세요.',
  ]],
  ['건강', [
    '수돗물은 마시지 말고 생수를 드세요.',
    '부모님 약은 부치는 짐이 아니라 손가방에 원래 포장 그대로 넣으세요.',
    '대부분의 날에 숙소에서 쉬는 시간을 넣었습니다. 힘드시면 오후 일정부터 빼세요.',
  ]],
];
