// 진단 화면과 신청서가 같은 기준으로 추천을 계산한다.
function score(s){
  let self=0;
  self+={high:38,mid:20,low:4}[s.daytime]||0;
  self+={large:30,some:16,none:2}[s.space]||0;
  self+={b4:28,b3:20,b2:12,b1:4,bx:14}[s.bill]||0;
  self+={factory:6,logistics:8,building:5,transport:6,land:0}[s.site]||0;
  let sell=0;
  sell+={large:40,some:20,none:2}[s.space]||0;
  sell+={low:28,mid:12,high:2}[s.daytime]||0;
  sell+={land:24,transport:10,building:6,logistics:6,factory:2}[s.site]||0;
  sell+=5;
  let rat=0,rs='ok';
  if(s.contract==='lowV'){rat=0;rs='already';}
  else if(s.peak==='over500'){rat=0;rs='peak';}
  else{
    rat+={highV:42,cx:22,general:10}[s.contract]||0;
    rat+={under500:34,px:16}[s.peak]||0;
    rat+={b4:24,b3:18,b2:9,b1:3,bx:12}[s.bill]||0;
  }
  // 여유 공간이 거의 없으면 지붕·부지를 확인하기 전까지 설치를 권하지 않는다.
  if(s.space==='none'){self=0;sell=0;}
  const cap=v=>Math.min(100,Math.round(v));
  return[{id:'self',name:'자가소비 태양광',score:cap(self)},{id:'sell',name:'태양광 발전(판매)',score:cap(sell)},{id:'rat',name:'수전합리화',score:cap(rat),status:rs}];
}

export function diagnose(state) {
  const ranked=score(state).sort((a,b)=>b.score-a.score);
  let lead=ranked[0];
  if(lead.id==='rat'&&(lead.status==='already'||lead.status==='peak'))lead=ranked.find(r=>r.id!=='rat')||lead;
  const weak=lead.score<32 || (lead.id==='rat' && state.contract!=='highV');
  return { ranked, lead, weak };
}

// 여섯 선택 코드만 URL 조각으로 전달한다. 표시 문구와 점수는 주소에서 받지 않는다.
const choices = {
  site: { factory: '공장', logistics: '물류·창고', building: '건물·상업시설', land: '유휴 토지', transport: '운수·차고지' },
  bill: { b1: '100만원 미만', b2: '100~500만원', b3: '500~1,500만원', b4: '1,500만원 이상', bx: '모름' },
  contract: { highV: '산업용 고압', lowV: '산업용 저압', general: '일반용', cx: '모름' },
  peak: { under500: '500kW 미만', over500: '500kW 이상', px: '모름' },
  daytime: { high: '많음', mid: '보통', low: '적음·야간 위주' },
  space: { large: '넓음', some: '일부 있음', none: '거의 없음' }
};
const fields = Object.keys(choices);
export function diagnosisHash(state) {
  return '#dx=' + fields.map(k => state[k]).join('.');
}

export function readDiagnosis(hash) {
  if (!hash.startsWith('#dx=') || hash.length > 100) return null;
  const codes = hash.slice(4).split('.');
  if (codes.length !== fields.length) return null;
  const state = {}, answer = {};
  for (const [i, key] of fields.entries()) {
    if (!Object.prototype.hasOwnProperty.call(choices[key], codes[i])) return null;
    state[key] = codes[i];
    answer[key] = choices[key][codes[i]];
  }
  const { ranked, lead, weak } = diagnose(state);
  const topic = weak ? 'unsure' : lead.id === 'rat' ? 'rational' : lead.id;
  const summary = [
    '[1분 자가진단] ' + (weak ? '정밀진단 필요' : lead.name + ' 추천'),
    ranked.map(m => m.name + ' ' + m.score + '점').join(' · '),
    answer.site + ' · 월 전기요금 ' + answer.bill,
    '계약 ' + answer.contract + ' · 최대 전력 ' + answer.peak,
    '낮 시간 사용 ' + answer.daytime + ' · 지붕·부지 ' + answer.space
  ].join('\n');
  return { topic, summary, site: answer.site, bill: answer.bill, bands: Object.values(choices.bill) };
}
