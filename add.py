#!/usr/bin/env python3
"""하루치 자료를 검사하고 feed.json에 넣는다.
   python3 add.py day.json [ev.json]   하나라도 이상하면 아무것도 바꾸지 않고 이유를 적는다"""
import json,re,sys,datetime as dt
SX='semi bat car robot bio bank brok cons ship def cos pow nuc usemi cyber soft unuc uen gold oil steel game chem solar space silver'.split()
SEC='국내 반도체|2차전지|자동차|로봇|바이오|은행·고배당|증권|건설|조선|방산|화장품|전력설비|국내 원자력|미국 반도체|글로벌 사이버보안|미국 AI 소프트웨어|미국 원자력·SMR|미국 에너지|금|원유'.split('|')
BRAND=re.compile(r'KODEX|TIGER|RISE |ACE |SOL |PLUS |HANARO|KoAct|TIME |KIWOOM')
bad=[]
def ck(ok,m):
    if not ok:bad.append(m)
num=lambda x:isinstance(x,(int,float)) and not isinstance(x,bool)
day=lambda s:isinstance(s,str) and re.fullmatch(r'\d{4}-\d\d-\d\d',s) is not None
F=json.load(open('feed.json',encoding='utf8'));D=json.load(open(sys.argv[1],encoding='utf8'));L=F['days'][-1]
ck(day(D.get('d')),'d: 날짜 형식')
if not bad:
    ck(D['d']>=L['d'],f"d: 마지막 날짜({L['d']})보다 앞섬");ck(dt.date.fromisoformat(D['d']).weekday()<5,'d: 주말')
P=F['days'][-2] if D.get('d')==L['d'] and len(F['days'])>1 else (None if D.get('d')==L['d'] else L)
for k,n in(('k','코스피'),('q','코스닥')):
    v=D.get(k);ck(isinstance(v,list) and len(v)==2 and all(map(num,v)),f'{k}: [{n} 종가, 등락률]')
    if isinstance(v,list) and len(v)==2 and all(map(num,v)) and P:
        c=(v[0]/P[k][0]-1)*100;ck(abs(c-v[1])<=.02,f'{k}: 직전 종가 {P[k][0]}로 계산하면 {c:.2f}%인데 {v[1]}%로 적힘')
if 'x' in D:
    v=D['x'];ck(isinstance(v,list) and len(v)==2 and all(map(num,v)) and 500<v[0]<3000 and abs(v[1])<100,'x: [원·달러 환율, 전일 대비 원]')
seen={u['d'] for x in F['days'] if x['d']!=D.get('d') for u in x.get('u',[])}
for u in D.get('u',[]):
    ck(day(u.get('d')) and u['d']<D['d'] and u['d'] not in seen,f"u: {u.get('d')} 날짜가 겹치거나 이상함")
    ck(num(u.get('p')) and all(num(u[z]) and abs(u[z])<20 for z in 'pns' if z in u),'u: p는 S&P 500, n은 나스닥, s는 필라델피아 반도체 등락률')
for z in 'go':ck(z not in D or(num(D[z]) and abs(D[z])<25),z+': 등락률 숫자')
for e in D.get('sx',[]):ck(e.get('k') in SX and e.get('v') in(-2,-1,1,2) and isinstance(e.get('w'),str) and 0<len(e['w'])<=40,f'sx: {e}')
ck(len({e.get('k') for e in D.get('sx',[])})==len(D.get('sx',[])),'sx: 같은 업종이 두 번')
ck(len(D.get('say',''))<=90,'say: 90자 이내')
KEY=set(SX)
for k,v in D.get('r',{}).items():ck(k in KEY and isinstance(v,list) and len(v)==2 and num(v[0]) and abs(v[0])<=30 and isinstance(v[1],str) and 0<len(v[1])<=60,f'r: {k} {v} ([등락률, 근거로 삼은 업종 지수나 종목 이름])')
for k,n in (('usemi','u의 s'),('gold','g'),('oil','o')):ck(k not in D.get('r',{}),f'r: {k}는 {n}로 넣는다')
p=D.get('pts',[]);ck(isinstance(p,list) and len(p)<=3 and all(isinstance(x,str) and 0<len(x)<=200 for x in p),'pts: 200자 이내 문장 3개까지')
if 'les' in D:ck(isinstance(D['les'],dict) and all(isinstance(D['les'].get(z),str) and 0<len(D['les'][z])<=n for z,n in(('t',50),('b',390))),'les: {t 제목, b 본문 390자 이내}')
if 'qz' in D:
    z=D['qz'];ck(isinstance(z,dict) and isinstance(z.get('q'),str) and isinstance(z.get('w'),str) and isinstance(z.get('o'),list) and len(z['o'])==3 and all(isinstance(x,str) and x for x in z['o']) and z.get('a') in(0,1,2),'qz: {q 질문, o 보기 3개, a 정답 번호 0~2, w 해설}')
for i in D.get('issues',[]):ck(all(isinstance(i.get(z),str) for z in 'tbs') and i['s'].startswith('https://') and len(i['b'])<=300,f"issues: {i.get('t')}")
ck(set(D)<=set('d k q x u g o r sx say issues pts les qz'.split()),'모르는 항목: '+','.join(set(D)-set('d k q x u g o r sx say issues pts les qz'.split())))
E=json.load(open(sys.argv[2],encoding='utf8')) if len(sys.argv)>2 else F.get('ev',[])
for e in E:ck(all(isinstance(e.get(z),str) for z in('d','st','t','b')) and all(s in SEC for s in e.get('up',[])+e.get('dn',[])),f"ev: {e.get('t')}")
ck(not BRAND.search(json.dumps([D,E],ensure_ascii=False)),'ETF 상품 이름이 들어 있음(공개 저장소라 넣지 않는다)')
if bad:print('넣지 않았습니다:');[print(' -',b) for b in bad];sys.exit(1)
if L['d']==D['d']:F['days'][-1]=D
else:F['days'].append(D)
for x in F['days'][:-5]:[x.pop(z,None) for z in('say','issues','pts','les','qz')]
F['ev']=E;F['at']=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=9)).strftime('%Y-%m-%d %H:%M')
json.dump(F,open('feed.json','w',encoding='utf8'),ensure_ascii=False,indent=1);print('넣었습니다:',D['d'],'모두',len(F['days']),'일')
