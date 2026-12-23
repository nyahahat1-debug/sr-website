(function(){
  var g=document.getElementById('gate'); if(!g)return;
  var done=function(){ document.documentElement.classList.remove('gate-open'); window.__srGateDone&&window.__srGateDone(); };
  // 첫 방문에도 바로 내용을 보여 준다. 기존 영상 도입부는 ?gate 로 재생한다.
  var query=new URLSearchParams(location.search);
  if(!query.has('gate')||query.has('nogate')){ g.remove(); done(); return; }
  document.documentElement.classList.add('gate-open');
  g.classList.add('in');                                               // 등장·회전은 CSS 애니메이션
  var btn=document.getElementById('gEnter'), leaving=false;
  setTimeout(function(){ try{ btn.focus({preventScroll:true}); }catch(e){} },1400);
  btn.addEventListener('click',function(){
    if(leaving)return; leaving=true; g.classList.add('leave');
    var reduce=false; try{ reduce=matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
    setTimeout(function(){ g.remove(); done(); }, reduce?50:1000);
  });
})();
