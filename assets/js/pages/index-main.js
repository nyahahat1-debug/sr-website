import { diagnose, diagnosisHash } from './diagnosis.js';

const reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;

// scroll progress bar
const prog=document.getElementById('progress');
if(prog&&!reduce){
  const onScroll=()=>{const h=document.documentElement;const sc=h.scrollTop/(h.scrollHeight-h.clientHeight);prog.style.width=(sc*100)+'%';};
  document.addEventListener('scroll',onScroll,{passive:true});onScroll();
}

// (히어로 영상은 3D 스테이지의 #stageVideo 가 담당 — scene3d/main.js)

// count-up helper
function countUp(el){
  const to=parseFloat(el.dataset.to),dec=parseInt(el.dataset.dec||'0'),suf=el.dataset.suffix||'';
  el.textContent=to.toLocaleString('ko-KR',{minimumFractionDigits:dec,maximumFractionDigits:dec})+suf;   // v2: 카운트업 애니메이션 제거 — 숫자는 바로 보여준다
}

// reveal + trigger nested animations
const io=new IntersectionObserver(e=>e.forEach(x=>{
  if(x.isIntersecting){
    const el=x.target;el.classList.add('in');setTimeout(()=>el.classList.add('done'),1000);
    el.querySelectorAll('.cu').forEach(countUp);
    if(el.classList.contains('report')){
      el.classList.add('swept');
      const bars=el.querySelectorAll('.bar');
      bars.forEach((b,i)=>setTimeout(()=>b.style.height=b.dataset.h+'%',reduce?0:i*48+300));
    }
    io.unobserve(el);
  }
}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
document.querySelectorAll('.cu').forEach(countUp);   // v2: 숫자는 스크롤과 무관하게 즉시 표시

// hero trust-bar count-up (not inside .reveal, fire after entrance)
(window.__srIntro||Promise.resolve()).then(()=>setTimeout(()=>{document.querySelectorAll('.trust-bar .cu').forEach(countUp);},reduce?0:600));

// prep bars
const bw=document.getElementById('bars');
if(bw)bw.querySelectorAll('.bar').forEach(b=>b.style.height='6px');

(function(){
  const state={site:null,bill:null,contract:null,peak:null,daytime:null,space:null};
  const f=document.getElementById('dxForm');if(!f)return;
  f.querySelectorAll('.chips').forEach(g=>{
    g.addEventListener('click',e=>{
      const c=e.target.closest('.chip');if(!c)return;
      g.querySelectorAll('.chip').forEach(x=>x.classList.remove('sel'));
      if(state[g.dataset.key]!==c.dataset.v)document.getElementById('dxResult').hidden=true;
      c.classList.add('sel');state[g.dataset.key]=c.dataset.v;
      g.closest('.dx-q').classList.remove('missing');
      document.getElementById('dxHint').textContent='';
    });
  });
  const bm={b1:70,b2:300,b3:1000,b4:2000};
  function verdict(m){
    if(m.id==='rat'&&m.status==='already')return{t:'해당 없음',rec:false};
    if(m.id==='rat'&&m.status==='peak')return{t:'전환 불가',rec:false};
    if(m.score>=62)return{t:'추천',rec:true};
    if(m.score>=38)return{t:'검토 가능',rec:false};
    return{t:'적합도 낮음',rec:false};
  }
  function reason(m){
    if(m.id==='self')return'낮 시간 전력 사용과 지붕·부지 조건을 보면, 자가소비 방식이 가장 경제적일 가능성이 높습니다.';
    if(m.id==='sell')return'자가 소비가 많지 않고 활용할 부지가 있어, 발전판매 사업이 적합합니다.';
    if(state.contract==='cx'||state.peak==='px')return'고압 계약 여부와 실제 피크(500kW 미만)가 확인되면, 태양광 없이 저압 계약으로 바꿔 전기료를 줄일 수 있는 조건일 수 있습니다. 절감 폭은 현장별 분석으로 확인하며(시공 전 분석 사례 1건: 최근 12개월 사용 자료 기반 예상 절감률 약 31%), 전환 공사 범위는 현장 확인 후 정해집니다.';
    return'현재 고압 요금에 실제 피크가 500kW 미만이라, 저압(갑) 계약으로 바꾸면 전기료가 줄 수 있는 조건입니다. 절감 폭은 현장별 분석으로 확인하며(시공 전 분석 사례 1건: 최근 12개월 사용 자료 기반 예상 절감률 약 31%), 수전설비 변경 공사 범위·비용은 현장 확인 후 정해집니다.';
  }
  document.getElementById('dxRun').addEventListener('click',()=>{
    let miss=false;
    f.querySelectorAll('.chips').forEach(g=>{if(!state[g.dataset.key]){g.closest('.dx-q').classList.add('missing');miss=true;}});
    if(miss){document.getElementById('dxHint').textContent='모든 항목을 선택해 주세요.';return;}
    const {ranked,lead,weak}=diagnose(state);
    const mid=bm[state.bill];
    let est=null;
    if(lead.id==='rat'&&mid){est={note:'절감 폭은 계약전력·실제 피크·요금제·수전설비 조건에 따라 달라 현장별 분석으로 확인합니다. 시공 전 분석 사례 1건의 예상 절감률은 최근 12개월 사용 자료 기반 약 31% 였습니다(실제 결과는 조건에 따라 다르며 보장하지 않음).'};}   // 2026-10-29: 20~30% 비율은 검증된 범위가 아니라 금액 추정을 표시하지 않는다
    const bars=ranked.map(m=>{const v=verdict(m);const top=m.id===lead.id&&!weak;return`<div class="dx-brow"><span class="dx-bname">${m.name}</span><span class="dx-btrack"><span class="dx-bfill ${top?'top':''}" data-w="${m.score}"></span></span><span class="dx-bverdict ${v.rec?'rec':''}">${v.t} · ${m.score}</span></div>`;}).join('');
    let html='';
    if(weak){html=`<div class="dx-rlabel">진단 결과</div><div class="dx-rhead">조건이 경계에 있어 단정하기 어렵습니다.<br><b>정밀진단으로 정확히 짚어 드립니다.</b></div><div class="dx-reason">최근 전기요금 명세와 현장 정보를 보면 숫자로 가려낼 수 있습니다.</div>`;}
    else{html=`<div class="dx-rlabel">진단 결과 · 추천</div><div class="dx-rhead">현재 조건에서는 <b>${lead.name}</b> 방식이 가장 적합합니다.</div><div class="dx-reason">${reason(lead)}</div>`;if(est)html+=`<div class="dx-est"><span class="el">수전합리화 절감 폭</span><span class="ev dx-est-note">${est.note}</span></div>`;}
    html+=`<div class="dx-bars">${bars}</div><div class="dx-rfoot">* 입력 정보 기반 참고용이며 절감을 보장하지 않습니다. 실제 효과와 전환 공사 범위는 현장 분석 후 확정됩니다.</div><div class="dx-rcta"><a href="contact.html${diagnosisHash(state)}" class="btn btn-sky">이 결과로 정밀진단 신청</a></div>`;
    const box=document.getElementById('dxResult');
    box.innerHTML=html;box.hidden=false;
    box.querySelectorAll('.dx-bfill').forEach(x=>x.style.width=x.dataset.w+'%');
    box.scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  document.getElementById('dxReset').addEventListener('click',()=>{
    Object.keys(state).forEach(k=>state[k]=null);
    f.querySelectorAll('.chip').forEach(c=>c.classList.remove('sel'));
    f.querySelectorAll('.dx-q').forEach(q=>q.classList.remove('missing'));
    document.getElementById('dxHint').textContent='';
    document.getElementById('dxResult').hidden=true;
  });
})();
