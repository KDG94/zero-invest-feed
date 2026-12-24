/* 원래 게임의 2주 픽 문서를 순위와 글만 남겨 feed.json에 넣는다.
   node pick.js 문서.json   하나라도 이상하면 아무것도 바꾸지 않고 이유를 적는다.
   ETF 이름, 가격, 거래대금, 순자산은 옮기지 않는다. 계산식은 게임의 model.js와 같다 */
const fs=require('fs');
function pct(v,base){const b=base.filter(x=>x!=null&&isFinite(x));if(v==null||!isFinite(v)||b.length<5)return null;let lo=0,eq=0;for(const x of b){if(x<v)lo++;else if(x===v)eq++}return b.includes(v)?(b.length===1?50:100*(lo+(eq-1)/2)/(b.length-1)):100*Math.min(1,(lo+eq/2)/b.length)}
const MODEL2={ver:'v2',w:{rs:25,mat:20,fl:20,br:15,ind:10,val:10},rs:{w1:.35,m1:.4,m3:.25},T:9,ev:3,rot:.3,cap:6,
 nm:{rs:'상대강도',mat:'재료의 신선도와 지속성',fl:'수급(ETF 자금과 순환매)',br:'참여 폭',ind:'산업 실물 지표',val:'과열 감점'}};
function rank2(doc){const bm=doc.bm,X=doc.rows.map(r=>{const d={};for(const k of['w1','m1','m3'])d[k]=r[k]-bm[k];d.w2=null;return{...r,d,sig:null}}),sg=doc.sig||{},ev=(doc.ev||[]).filter(e=>!e.u),clip=(v,a,b)=>Math.max(a,Math.min(b,v));
 const fl=e=>e.f1==null||!e.na?null:.6*e.f1/e.na+.4*e.f1m/e.na/4;
 for(const x of X){const g=sg[x.s]||{},f={};f.rs=Object.entries(MODEL2.rs).reduce((a,[k,w])=>a+w*pct(x.d[k],X.map(e=>e.d[k])),0);
  f.mat=g.fresh==null?null:(g.fresh+g.keep)/2;x.flr=fl(x);f.fl=x.flr==null?null:(1-MODEL2.rot)*pct(x.flr,X.map(fl))+MODEL2.rot*(50+50*clip(g.rot||0,-1,1));f.br=g.br??null;f.ind=g.ind??50;f.val=clip((30-x.m1)/25*100,0,100);x.hot=x.m1>=30?2:x.m1>=25?1:0;x.f=f;
  x.ev=ev.filter(e=>(e.up||[]).includes(x.s)).length-ev.filter(e=>(e.dn||[]).includes(x.s)).length;x.adj=clip(x.ev*MODEL2.ev-(g.fade?MODEL2.ev:0),-MODEL2.cap,MODEL2.cap)}
 const use=Object.keys(MODEL2.w).filter(k=>X.every(x=>x.f[k]!=null)),W=use.reduce((a,k)=>a+MODEL2.w[k],0);
 for(const x of X){x.base=use.reduce((a,k)=>a+MODEL2.w[k]*x.f[k],0)/W;x.score=clip(x.base+x.adj,0,100)}
 X.sort((a,b)=>b.score-a.score||(a.s<b.s?-1:1));X.forEach((x,i)=>x.rank=i+1);
 /* 점수 차이를 확률로 바꾼다. 자료가 비거나 계절성이 근거를 약하게 하면 확률을 더 고르게 편다 */
 const T=MODEL2.T*(1+(100-W)/100)*(doc.season?.fx<0?1.15:1),e=X.map(x=>Math.exp((x.score-X[0].score)/T)),Z=e.reduce((a,b)=>a+b,0),n=X.length;
 X.forEach((x,i)=>{x.p1=e[i]/Z;let s=x.p1;for(let j=0;j<n;j++)if(j!==i){const a=e[j]/Z;s+=a*e[i]/(Z-e[j]);for(let k=0;k<n;k++)if(k!==i&&k!==j)s+=a*e[k]/(Z-e[j])*e[i]/(Z-e[j]-e[k])}x.p3=s});
 return{date:doc.date,v:2,eq:X,cm:[],use,cover:W,adj:false,w2:false,T}}
const SEC='국내 반도체|2차전지|자동차|로봇|바이오|은행·고배당|증권|건설|조선|방산|화장품|전력설비|국내 원자력|미국 반도체|글로벌 사이버보안|미국 AI 소프트웨어|미국 원자력·SMR|미국 에너지|금|원유'.split('|');
const bad=[],ck=(o,m)=>{if(!o)bad.push(m)},F=JSON.parse(fs.readFileSync('feed.json','utf8')),D=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
ck(D.v===2,'v: 2인 문서만 넣는다');ck(/^\d{4}-\d\d-\d\d$/.test(D.date||''),'date: 날짜 형식');ck(Array.isArray(D.rows)&&D.rows.length===20&&D.rows.every(r=>SEC.includes(r.s)),'rows: 섹터 20개의 이름이 맞지 않음');
if(!bad.length){const L=F.pk||(F.pk=[]);ck(!L.some(p=>p.date===D.date),'이미 있는 날짜. 지난 픽은 고치지 않는다');ck(!L.length||L[L.length-1].date<D.date,'마지막 픽보다 앞선 날짜');
const R=rank2(D),r2=x=>+x.toFixed(2),r4=x=>+x.toFixed(4),pick=(o,k)=>Object.fromEntries(k.filter(z=>o&&o[z]!=null&&o[z]!=='').map(z=>[z,o[z]]));
const P={date:D.date,at:D.at,src:D.src,use:R.use,cover:R.cover,rk:R.eq.map(x=>({s:x.s,sc:r2(x.score),p1:r4(x.p1),p3:r4(x.p3),adj:x.adj,f:Object.fromEntries(R.use.map(k=>[k,r2(x.f[k])])),...(x.hot?{hot:x.hot}:{}),...(x.fx?{fx:1}:{})})),
rep:Object.fromEntries(Object.entries(D.rep||{}).map(([s,v])=>[s,pick(v,['why','risk','src'])])),sig:Object.fromEntries(Object.entries(D.sig||{}).map(([s,v])=>[s,pick(v,['why','src'])])),ev:(D.ev||[]).map(e=>pick(e,['d','st','t','b','up','dn','src'])),h:D.h,next:D.next,...(D.regime?{regime:pick(D.regime,['t','b','src'])}:{}),...(D.season?{season:pick(D.season,['t','b','src'])}:{}),stop:D.stop||[]};
ck(!/KODEX|TIGER|RISE |ACE |SOL |PLUS |HANARO|KoAct|TIME |KIWOOM/.test(JSON.stringify(P)),'ETF 상품 이름이 들어 있음(공개 저장소라 넣지 않는다)');
ck(R.eq.slice(0,3).every(x=>P.rep[x.s]?.why?.length&&P.rep[x.s].risk),'1~3위에 근거(why)나 위험(risk)이 없음');
if(!bad.length){L.push(P);F.pk=L.slice(-14);fs.writeFileSync('feed.json',JSON.stringify(F,null,1));console.log('넣었습니다:',D.date,P.rk.slice(0,3).map(x=>`${x.s} ${Math.round(x.p3*100)}%`).join(', '))}}
if(bad.length){console.log('넣지 않았습니다:');bad.forEach(b=>console.log(' -',b));process.exit(1)}
