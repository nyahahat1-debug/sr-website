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
    g.setAttribute('role','group');
    g.setAttribute('aria-label',g.closest('.dx-q').querySelector('.ql').textContent.replace(/^\d+/, ''));
    g.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed','false'));
    g.addEventListener('click',e=>{
      const c=e.target.closest('.chip');if(!c)return;
      g.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',String(x===c)));
      if(state[g.dataset.key]!==c.dataset.v)document.getElementById('dxResult').hidden=true;
      state[g.dataset.key]=c.dataset.v;
      g.closest('.dx-q').classList.remove('missing');
      document.getElementById('dxHint').textContent='';
    });
  });

  function verdict(method, top) {
    if(method.status==='already')return '이미 저압';
    if(method.status==='peak')return '별도 확인';
    if(method.id==='rat' && state.contract!=='highV')return '공급전압 확인';
    if(method.id!=='rat' && state.space==='none')return '면적 확인';
    if(top)return '우선 검토';
    return method.score>=38?'비교 검토':'우선순위 낮음';
  }
  function reason(m){
    if(m.id==='self')return'낮에 발전한 전기를 사업장에서 쓰면 전기를 덜 사게 됩니다. 시간대별 사용량과 실제로 패널을 올릴 수 있는 면적을 확인해 보세요.';
    if(m.id==='sell')return'생산한 전기를 팔 때는 부지 인허가와 전력망 연결 가능 여부를 먼저 확인하세요. 접속 비용과 판매 단가에 따라 수익이 달라집니다.';
    return '고압 전기를 쓰고 있다면 계약전력과 최근 12개월의 최대수요전력을 확인해 보세요. 한전의 공급 조건과 설비 변경 비용을 확인해야 저압 전환이 유리한지 알 수 있습니다.';

  }
  document.getElementById('dxRun').addEventListener('click',()=>{
    let miss=false;
    f.querySelectorAll('.chips').forEach(g=>{if(!state[g.dataset.key]){g.closest('.dx-q').classList.add('missing');miss=true;}});
    if(miss){
      const q=f.querySelector('.dx-q.missing');
      document.getElementById('dxHint').textContent='선택하지 않은 항목을 확인해 주세요.';
      q.querySelector('.chip').focus({preventScroll:true});
      q.scrollIntoView({block:'center',behavior:reduce?'instant':'smooth'});
      return;
    }
    const {ranked,lead,weak}=diagnose(state);
    const bars=ranked.map(m=>{
      const top=m.id===lead.id&&!weak;
      const label=verdict(m,top);
      return `<div class="dx-brow">
        <span class="dx-bname">${m.name}</span>
        <span class="dx-btrack"><span class="dx-bfill ${top?'top':''}" data-w="${m.score}"></span></span>
        <span class="dx-bverdict ${top?'rec':''}">${label}${m.score?' · '+m.score+'점':''}</span>
      </div>`;
    }).join('');
    const headline=weak?'현장 확인이 더 필요합니다.':`<b>${lead.name}</b>부터 검토해 보세요.`;
    const explanation=weak
      ? '설치 가능한 면적과 낮 시간 전기 사용량, 고지서에 적힌 공급전압을 확인해 보세요.'
      : reason(lead);
    const html=`<div class="dx-rlabel">1분 자가진단 결과</div>
      <div class="dx-rhead">${headline}</div>
      <div class="dx-reason">${explanation}</div>
      <div class="dx-bars">${bars}</div>
      <div class="dx-rfoot">점수는 선택한 조건에 따른 검토 우선순위입니다. 실제 절감률이나 설치 가능 여부는 현장 분석이 필요합니다.</div>
      <div class="dx-rcta"><a href="contact.html${diagnosisHash(state)}" class="btn btn-sky">이 조건으로 무료 상담 신청</a></div>`;
    const box=document.getElementById('dxResult');
    box.innerHTML=html;box.hidden=false;box.focus({preventScroll:true});
    box.querySelectorAll('.dx-bfill').forEach(x=>x.style.width=x.dataset.w+'%');
    box.scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'});
  });
  document.getElementById('dxReset').addEventListener('click',()=>{
    Object.keys(state).forEach(k=>state[k]=null);
    f.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed','false'));
    f.querySelectorAll('.dx-q').forEach(q=>q.classList.remove('missing'));
    document.getElementById('dxHint').textContent='';
    document.getElementById('dxResult').hidden=true;
    f.querySelector('.chip').focus();
  });
})();
