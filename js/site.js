(function(){
  var btn=document.getElementById('dl'),msg=document.getElementById('dlmsg');
  function load(src){return new Promise(function(ok,bad){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.appendChild(s);});}
  function col(n){var s='';n++;while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
  function clean(n,used){var s=n.replace(/[\[\]:*?\/\\$%,()&]/g,'').replace(/\s+/g,' ').trim().slice(0,31);var b=s,i=2;while(used[s]){s=b.slice(0,28)+' '+i++;}used[s]=1;return s;}
  function srcFor(n,S){if(n==='Enrollment')return S.Enrollment;if(n.charAt(0)==='%')return S['%'];if(/2026 \$|operating|\$M/i.test(n)&&!/pay/i.test(n))return S.fin;return S.staff;}
  function build(){
    var D=window.FISD_DATA,XL=window.XLSX,wb=XL.utils.book_new(),used={};
    var readme=[['Frisco ISD Bond Facts: 10 year peer comparison'],['Data as of '+D.asof+'. Source files: Texas Education Agency PEIMS Student Enrollment, PEIMS Staff Salaries and FTE Counts, and PEIMS Actual Financial Data (FY2016 to FY2024).'],['School years are labeled by the fall to spring span, for example 2025-26.'],['Dollar figures marked 2026 $ are adjusted for inflation using CPI-U (July to June average).'],['Peer median excludes Frisco. Regional median uses Plano, Allen, McKinney, Prosper, and Lewisville. Rank 1 = highest value of 16.'],['Operating spending = all funds, objects 6100 to 6400, functions 11 to 61. Payments between districts (function 91) are state recapture for Frisco.'],['Staff role codes changed in recent years, so title level counts can shift from recoding. Broad totals are more reliable.'],['Source: friscoisdbondfacts.com. Political advertising paid for by Stephen Jordan.']];
    XL.utils.book_append_sheet(wb,XL.utils.aoa_to_sheet(readme),'README');
    if(D.sup){var sp=[['Superintendent pay, 2025-26'],['Source: TEA PEIMS Superintendent Salary Report, 2025-26. Base pay excludes supplements; total pay = base plus supplemental pay. Rank is among all 1,220 Texas superintendent positions by total pay.'],[],['District','County district no.','Superintendent','Base pay','Total pay','Supplements','Texas rank by total pay','Enrollment']];
      D.sup.forEach(function(r,i){var n=5+i;sp.push([r[1],r[0],r[2],r[3],r[4],null,r[5],r[6]]);});
      var sws=XL.utils.aoa_to_sheet(sp);D.sup.forEach(function(r,i){var n=5+i;sws['F'+n]={t:'n',f:'E'+n+'-D'+n};});
      sws['!cols']=[{wch:18},{wch:12},{wch:28},{wch:12},{wch:12},{wch:12},{wch:14},{wch:12}];
      XL.utils.book_append_sheet(wb,sws,'Superintendent pay 2025-26');}
    D.m.forEach(function(m){
      var rows=[[m.n],['Source: '+srcFor(m.n,D.src)],[],['District','County district no.','Group'].concat(m.y.map(function(y){return (y-1)+'-'+String(y).slice(2);}))];
      D.d.forEach(function(d,i){rows.push([d[1],d[0],D.groups[i]].concat(m.v[i]));});
      rows.push(['Peer median (15)']);rows.push(['Regional median (5)']);rows.push(['Frisco rank (1 = highest)']);
      var ws=XL.utils.aoa_to_sheet(rows),first=5,last=first+D.d.length-1;
      m.y.forEach(function(y,j){var c=col(3+j);
        ws[c+(last+1)]={t:'n',f:'MEDIAN('+c+(first+1)+':'+c+last+')'};
        ws[c+(last+2)]={t:'n',f:'MEDIAN('+c+(first+1)+':'+c+(first+5)+')'};
        ws[c+(last+3)]={t:'n',f:'RANK('+c+first+','+c+first+':'+c+last+',0)'};
      });
      ws['!ref']='A1:'+col(2+m.y.length)+(last+3);
      ws['!cols']=[{wch:22},{wch:12},{wch:10}].concat(m.y.map(function(){return {wch:11};}));
      ws['!freeze']={xSplit:1,ySplit:4};
      XL.utils.book_append_sheet(wb,ws,clean(m.n,used));
    });
    XL.writeFile(wb,'Frisco_ISD_10yr_Peer_Data.xlsx');
  }
  if(btn)btn.addEventListener('click',function(){
    btn.disabled=true;btn.textContent='Preparing...';
    var p=window.XLSX?Promise.resolve():load('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    p.then(function(){return window.FISD_DATA?null:load('data/fisd-data.js');}).then(build).then(function(){btn.textContent='Download spreadsheet (.xlsx)';btn.disabled=false;}).catch(function(){btn.textContent='Download spreadsheet (.xlsx)';btn.disabled=false;msg.textContent='Download failed. Please try again or email info@friscoisdbondfacts.com.';});
  });
})();
(function(){
  var data=[["2026",195.3],["2027",195.3],["2028",195.3],["2029",195.3],["2030",195.3],["2031",195.3],["2032",195.3],["2033",195.3],
            ["2034",186.5],["2035",155.4],["2036",155.4],["2038",113.8],["2040",99.6],["2042",41.0]];
  var svg=document.getElementById("ds"), ns="http://www.w3.org/2000/svg";
  if(!svg) return;
  var box=svg.parentNode, narrow=(box.clientWidth||900)<560;
  var W=narrow?440:900,H=narrow?350:390,L=narrow?48:60,R=narrow?18:34,T=narrow?36:40,B=narrow?34:40,max=220, n=data.length, bw=(W-L-R)/n, fs=narrow?12:13;
  svg.setAttribute("viewBox","0 0 "+W+" "+H);
  var dx=bw*0.26, dy=-bw*0.2, base=H-B;
  function y(v){return T+(base-T)*(1-v/max)}
  function el(t,a,txt,p){var e=document.createElementNS(ns,t);for(var k in a)e.setAttribute(k,a[k]);if(txt)e.textContent=txt;(p||svg).appendChild(e);return e}
  function pts(a){return a.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ")}
  var grid="#FFFFFF1F",txt="#AEB9BF",ink="#F2F1EC",sky="#A8D8EE";
  var defs=el("defs",{});
  var gf=el("linearGradient",{id:"dsFront",x1:0,y1:0,x2:0,y2:1},null,defs);
  el("stop",{offset:"0","stop-color":"#F39A82"},null,gf); el("stop",{offset:"1","stop-color":"#C9543B"},null,gf);
  [0,50,100,150,200].forEach(function(v){
    el("line",{x1:L,x2:W-R+dx,y1:y(v),y2:y(v),stroke:grid,"stroke-width":1});
    el("text",{x:L-6,y:y(v)+4,"text-anchor":"end","font-size":fs,fill:txt},"$"+v+"M");
  });
  var ghost=el("g",{"class":"ghost"}), labels=el("g",{}), bars=[];
  data.forEach(function(d,i){
    var x=L+i*bw+bw*0.14,w=bw*0.6,top=y(d[1]);
    var g=el("g",{"class":"bar"});
    var side=el("polygon",{fill:"#7A3324"},null,g), cap=el("polygon",{fill:"#F7B4A2"},null,g), front=el("rect",{x:x,width:w,fill:"url(#dsFront)"},null,g);
    var b={v:d[1],set:function(v){var t=y(v);
      side.setAttribute("points",pts([[x+w,t],[x+w+dx,t+dy],[x+w+dx,base+dy],[x+w,base]]));
      cap.setAttribute("points",pts([[x,t],[x+dx,t+dy],[x+w+dx,t+dy],[x+w,t]]));
      front.setAttribute("y",t.toFixed(1)); front.setAttribute("height",Math.max(0,base-t).toFixed(1));}};
    el("text",{x:x+w/2,y:base+18,"text-anchor":"middle","font-size":fs,fill:txt},narrow?"'"+d[0].slice(2):d[0]);
    if(i>=8){
      var gt=y(195.3);
      el("rect",{x:x,y:gt,width:w,height:top-gt,fill:"#A8D8EE14",stroke:sky,"stroke-width":1.4,"stroke-dasharray":"4 4"},null,ghost);
      el("polygon",{points:pts([[x,gt],[x+dx,gt+dy],[x+w+dx,gt+dy],[x+w,gt]]),fill:"none",stroke:sky,"stroke-width":1.2,"stroke-dasharray":"4 4"},null,ghost);
    }
    if((i===7||i>=9)&&!(narrow&&i===10)) b.label=el("text",{x:x+w/2+dx/2,y:top+dy-7,"text-anchor":"middle","font-size":narrow?11:13,"font-weight":700,fill:ink},"$"+Math.round(d[1]),labels);
    bars.push(b);
  });
  el("text",{x:W-R+dx,y:y(195.3)+dy-22,"text-anchor":"end","font-size":fs,"font-weight":700,fill:sky},"Rate held flat?",ghost);
  svg.appendChild(labels);
  // Entrance: every bar starts at the $195M level, then the post-2033 bars drop one at a time.
  var still=false; // Full animation on every device, regardless of OS motion settings (publisher's choice).
  var drop=bars.slice(8), timers=[], running=false;
  function finish(){bars.forEach(function(b){b.set(b.v);if(b.label){b.label.style.opacity=1}});ghost.style.opacity=1;}
  function play(){
    if(running) return; running=true;
    timers.forEach(clearTimeout); timers=[];
    bars.forEach(function(b,i){b.set(i>=8?195.3:b.v)});
    drop.forEach(function(b){if(b.label){b.label.style.transition="none";b.label.style.opacity=0}});
    ghost.style.transition="none"; ghost.style.opacity=0;
    var start=still?400:700,gap=still?260:420,dur=still?480:800;
    var ease=still?function(p){return 1-Math.pow(1-p,3)}:function(p){var s=1.4;p=p-1;return p*p*((s+1)*p+s)+1};
    drop.forEach(function(b,k){
      timers.push(setTimeout(function(){
        var t0=performance.now();
        (function step(now){var p=Math.min(1,Math.max(0,(now-t0)/dur));b.set(195.3+(b.v-195.3)*ease(p));
          if(p<1){requestAnimationFrame(step)}else{b.set(b.v);if(b.label){b.label.style.transition="opacity .35s ease";b.label.style.opacity=1}}
        })(t0);
      },start+k*gap));
    });
    timers.push(setTimeout(function(){ghost.style.transition="opacity .7s ease";ghost.style.opacity=1;running=false},start+(drop.length-1)*gap+dur));
  }
  var rp=document.getElementById("replay");
  if(rp) rp.addEventListener("click",function(){running=false;play()});
  if(!("IntersectionObserver" in window)){ play() }
  else{
    bars.forEach(function(b,i){b.set(i>=8?195.3:b.v)}); drop.forEach(function(b){if(b.label)b.label.style.opacity=0}); ghost.style.opacity=0;
    var go=function(){if(document.hidden){document.addEventListener("visibilitychange",function v(){if(!document.hidden){document.removeEventListener("visibilitychange",v);play()}})}else{play()}};
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.disconnect();go()}})},{threshold:0.3});
    io.observe(box);
  }
  var fine=window.matchMedia&&matchMedia("(hover:hover) and (pointer:fine)").matches&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(fine){
    box.addEventListener("pointermove",function(e){var r=box.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;svg.style.transform="rotateX("+(py*-5).toFixed(2)+"deg) rotateY("+(px*7).toFixed(2)+"deg)"});
    box.addEventListener("pointerleave",function(){svg.style.transform=""});
  }
})();
(function(){
  var inp=document.getElementById("calcv"); if(!inp) return;
  var rows=[["Today (2026-27)",195.3],["2035, if no new debt",155.4],["2040, if no new debt",99.6]];
  var fmt=function(v){return "$"+Math.round(v).toLocaleString("en-US")};
  function run(){
    var v=Math.max(0,Number(String(inp.value).replace(/[^0-9.]/g,""))||0);
    rows.forEach(function(r,i){
      var rate=0.27*r[1]/195.3;
      document.getElementById("cr"+i).textContent="$"+rate.toFixed(3);
      document.getElementById("ca"+i).textContent=fmt(v*rate/100);
    });
  }
  inp.addEventListener("input",run); run();
})();
(function(){
  var SITE='https://friscoisdbondfacts.com';
  function share(title,url,btn){
    if(navigator.share){navigator.share({title:title,url:url}).catch(function(){});return;}
    var done=function(){var t=btn.textContent;btn.textContent='Link copied';setTimeout(function(){btn.textContent=t},1800)};
    if(navigator.clipboard){navigator.clipboard.writeText(url).then(done,function(){prompt('Copy this link:',url)})}else{prompt('Copy this link:',url)}
  }
  // Share button for each headline number, with its own link.
  var slug=function(s){return s.toLowerCase().replace(/&[a-z]+;/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)};
  document.querySelectorAll('#numbers .hl').forEach(function(card){
    var h=card.querySelector('h3'),b=card.querySelector('b'); if(!h||!b) return;
    if(!card.id) card.id='n-'+slug(h.textContent);
    var btn=document.createElement('button'); btn.type='button'; btn.className='share'; btn.textContent='Share this number';
    btn.addEventListener('click',function(){share(b.textContent+': '+h.textContent,SITE+location.pathname+'#'+card.id,btn)});
    card.appendChild(btn);
  });
  document.querySelectorAll('[data-share]').forEach(function(btn){
    btn.addEventListener('click',function(){share(document.title,SITE+location.pathname,btn)});
  });
  // Email signup.
  var f=document.getElementById('signup'); if(!f) return;
  var msg=f.querySelector('.formmsg'), sb=f.querySelector('button[type=submit]');
  // Cloudflare Turnstile: loads only when a site key is set on #ts.
  var tsBox=document.getElementById('ts'), tsKey=tsBox&&tsBox.getAttribute('data-sitekey'), tsId=null, tsToken='';
  if(tsKey){
    window.onTsLoad=function(){tsId=turnstile.render(tsBox,{sitekey:tsKey,appearance:'interaction-only',size:'flexible',action:'signup',
      callback:function(t){tsToken=t},'expired-callback':function(){tsToken=''},'error-callback':function(c){tsToken='';window.tsErr=c}})};
    var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTsLoad&render=explicit';s.async=true;s.defer=true;document.head.appendChild(s);
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var email=f.email.value.trim(), first=f.first_name.value.trim();
    if(!first){msg.textContent='Please enter your first name.';f.first_name.focus();return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){msg.textContent='Please enter a valid email address.';f.email.focus();return;}
    sb.disabled=true; msg.textContent='Saving...';
    // Wait briefly for the Turnstile token if the visitor submitted before it was ready.
    var waited=0;
    (function go(){
      if(tsKey && !tsToken && window.turnstile && tsId!==null){ tsToken=turnstile.getResponse(tsId)||''; }
      if(tsKey && !tsToken && waited<12000){ msg.textContent='One moment, checking you are human...'; waited+=300; return setTimeout(go,300); }
      send();
    })();
  });
  function send(){
    var email=f.email.value.trim(); msg.textContent='Saving...';
    fetch('/api/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({first_name:f.first_name.value.trim(),email:email,zip:f.zip.value.trim(),website:f.website.value,source:f.source.value,turnstile:tsToken})})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok&&j.ok,j:j}})})
      .then(function(x){
        if(x.ok){f.reset();msg.textContent=(x.j&&x.j.message)||'Almost done. Check your inbox to confirm.';}
        else{msg.textContent=(x.j&&x.j.error)||'Something went wrong. Please try again.';}
      })
      .catch(function(){msg.textContent='Something went wrong. Please try again.';})
      .then(function(){sb.disabled=false;if(tsId!==null&&window.turnstile){turnstile.reset(tsId);tsToken=''}});
  }
})();
// Mobile menu: open, close on link tap or Escape, keep focus inside while open.
(function(){
  var btn=document.querySelector('.menu-btn'),nav=document.getElementById('site-nav');
  if(!btn||!nav) return;
  var closeBtn=nav.querySelector('.nav-close');
  function setOpen(open){
    nav.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);
    btn.setAttribute('aria-expanded',open?'true':'false');
    if(open){var a=nav.querySelector('a');if(a)a.focus()}else{btn.focus()}
  }
  btn.addEventListener('click',function(){setOpen(true)});
  closeBtn.addEventListener('click',function(){setOpen(false)});
  nav.addEventListener('click',function(e){if(e.target.closest('a')&&nav.classList.contains('open')){nav.classList.remove('open');document.body.classList.remove('menu-open');btn.setAttribute('aria-expanded','false')}});
  document.addEventListener('keydown',function(e){
    if(!nav.classList.contains('open')) return;
    if(e.key==='Escape'){setOpen(false);return}
    if(e.key==='Tab'){var f=nav.querySelectorAll('a,button'),first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
  });
  window.matchMedia('(min-width:721px)').addEventListener('change',function(m){if(m.matches&&nav.classList.contains('open')){nav.classList.remove('open');document.body.classList.remove('menu-open');btn.setAttribute('aria-expanded','false')}});
})();
