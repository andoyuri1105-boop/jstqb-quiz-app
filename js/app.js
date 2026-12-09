const host=document.querySelector('#app'),nav=document.querySelector('nav');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const panel=(html,cl='')=>`<section class="panel ${cl}">${html}</section>`;
const btn=(text,action,cl='',attrs='')=>`<button type="button" data-act="${action}" class="${cl}" ${attrs}>${esc(text)}</button>`;
const pct=(n,d)=>d?Math.round(100*n/d)+'%':'—';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dateDay=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const key='jstqb-tore-v1', marks=['復習したい','理解が曖昧','問題や解説に疑問がある'], mastery=['覚えていない','曖昧','覚えた'];
const fresh=()=>({version:1,attempts:[],marks:{},notes:{},cards:{},exams:[],sessions:{practice:null,exam:null},settings:{order:true}});
let Q,T,S,by,term,state,view='ホーム',active='practice',message='',cardPos=0,cardOpen=false,termFilter='',termChapter='',termWeak=false,termReverse=false,reportIndex=0,examDetails=false;
const tabs=['ホーム','演習','復習','模試','暗記'];
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{message='この端末に記録を保存できません。ホームから記録を書き出してください。'}}
function insights(){
 const map=new Map(),lo=new Map();
 for(const a of state.attempts){
  const h=map.get(a.id)||{count:0,ok:0,wrong:0,streak:0,first:a.ok};
  h.count++;h.ok+=Number(a.ok);h.wrong+=Number(!a.ok);h.streak=a.ok?h.streak+1:0;h.last=a.ok;h.due=a.due;map.set(a.id,h);
  const l=by.get(a.id).objectiveId,x=lo.get(l)||[0,0];x[0]+=Number(a.ok);x[1]++;lo.set(l,x);
 }
 return {map,lo};
}
const isWeak=(id,lo)=>{const x=lo.get(by.get(id).objectiveId);return x&&x[0]/x[1]<.8};
function put(html){host.innerHTML=(message?`<p role="status" class="notice">${esc(message)}</p>`:'')+html;message='';
 nav.innerHTML=tabs.map(t=>btn(t,'tab','','data-to="'+t+'" '+(t===view?'aria-current="page"':''))).join('')}
const options=rows=>rows.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('');
const chapters=S=>S.chapters.map(c=>[c.number,'第'+c.number+'章 '+c.title]);
const tag=t=>`<span class="tag">${esc(t)}</span>`;
const stat=(label,value)=>`<div class="stat"><small>${label}</small><b>${value}</b></div>`;
function home(){
 const {map,lo}=insights(),n=state.attempts.length,ok=state.attempts.filter(a=>a.ok).length,first=[...map.values()].filter(x=>x.first).length;
 const practice=Q.filter(q=>q.mode==='practice'),done=practice.filter(q=>map.has(q.id)).length,due=[...map.values()].filter(h=>h.due<=dateDay()).length;
 let weak=[...lo].filter(([,x])=>x[0]/x[1]<.8).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);
 let hist=state.exams.slice(-3).reverse().map(x=>`<p>第${x.exam}回 · ${x.score}/40 · ${esc(new Date(x.at).toLocaleDateString('ja-JP'))}</p>`).join('');
 put('<h1>学習ホーム</h1>'+panel(`<small>通常学習の進捗</small><h2>${done} / 400問</h2><progress max="400" value="${done}"></progress><p>通常400問 · 模試200問 · 全600問</p>`+btn(state.sessions.practice?'演習を再開':'演習を選ぶ',state.sessions.practice?'resumePractice':'tab','primary','data-to="演習"'),'hero')+
 panel('<h2>学習記録</h2><div class="stats">'+[stat('回答済み（固有）',map.size),stat('未回答（全600問）',600-map.size),stat('回答回数',n),stat('正解',ok),stat('不正解',n-ok),stat('正答率',pct(ok,n)),stat('初回正答率',pct(first,map.size)),stat('復習正答率',pct(ok-first,n-map.size)),stat('通常進捗',pct(done,400))].join('')+'</div><small>模試の未回答は試験得点では0点。回答回数には含みません。</small>')+
 panel('<h2>章別の通常学習</h2>'+S.chapters.map(c=>{const qs=practice.filter(q=>q.chapter===c.number),hs=qs.map(q=>map.get(q.id)).filter(Boolean);return `<p>第${c.number}章　${esc(c.title)}<br><small>${hs.length}/${qs.length}問 · 正答率 ${pct(hs.reduce((s,h)=>s+h.ok,0),hs.reduce((s,h)=>s+h.count,0))}</small></p><progress value="${hs.length}" max="${qs.length}"></progress>`}).join(''))+
 panel('<h2>今日の復習</h2>'+btn('期限到来 '+due+'問','due','primary')+'<p>苦手な学習目標</p>'+ (weak.slice(0,5).map(([id,x])=>tag(id+' '+(Q.find(q=>q.objectiveId===id)?.objective||'')+' '+pct(...x))).join('')||'まだありません。'))+
 panel('<h2>模試と暗記</h2>'+(hist||'<p>模試は未受験です。</p>')+`<p>覚えた用語 ${Object.values(state.cards).filter(x=>x===2).length} / ${T.length}語</p><small>学習目標　初回80%・復習90%・各章80%・模試3回連続85%。模試の合格基準は26/40です。</small>`)+
 panel('<h2>データと教材</h2><div class="row">'+btn('記録を書き出す','export')+'<label>記録を読み込む<input type="file" id="import" accept=".json,application/json"></label></div><p><a href="./downloads/JSTQB-600.xlsx" download>600問のExcel</a> · <a href="./data/questions.json" download>問題JSON</a></p><small>日本語版 2023V4.0.J02 準拠の非公式教材。<a href="https://www.jstqb.jp/syllabus/">公式資料</a></small>'));
}
function setup(review=false){
 const s=state.sessions.practice;
 const modes=review?[['due','復習期限が到来'],['wrong','間違えたことがある'],['weak','苦手な学習目標'],['marked','全ブックマーク'],...marks.map((m,i)=>['mark'+i,m]),['exam','受験済みの模試']]:[['chapter','章・節を選ぶ'],['shuffle','選択した範囲をシャッフル'],['new','未回答のみ']];
 put('<h1>'+view+'</h1>'+(s?panel(btn('中断した演習を再開','resumePractice','primary')):'')+
 panel('<label class="field">出題モード<select id="mode">'+options(modes)+'</select></label><h2>章を選択</h2><div class="grid">'+S.chapters.map(c=>`<label><input type="checkbox" class="chapter" value="${c.number}" checked> 第${c.number}章</label>`).join('')+'</div><label class="field">節<select id="section">'+options([['','すべての節'],...Array.from(new Set(Q.map(q=>q.section))).sort().map(s=>[s,s+' '+Q.find(q=>q.section===s).keywords[0]])])+'</select></label><label class="field">出題数<select id="limit">'+options([10,20,40,600].map(n=>[n,n===600?'全問':n+'問']))+'</select></label><label><input id="order" type="checkbox" '+(state.settings.order?'checked':'')+'> 選択肢をシャッフル</label><p>'+btn('演習を始める','start','primary wide')+'</p>')+(review?doubts():''));
}
function eligible(q){return !q.exam||state.exams.some(x=>x.exam===q.exam)}
function doubts(){const list=Q.filter(q=>eligible(q)&&state.marks[q.id]?.includes(2));return panel('<h2>疑問メモ</h2>'+(list.map(q=>`<details><summary>${esc(q.id)}　${esc(q.question)}</summary><p>${esc(state.notes[q.id])}</p>${btn('問題・解説・メモをコピー','copy','','data-id="'+q.id+'"')}</details>`).join('')||'<p>登録された疑問はありません。</p>'))}
function start(mode,limit,cs,section){
 if(state.sessions.practice&&!confirm('今の演習を終了し、新しい演習を始めますか？ 回答履歴は保存されます。'))return;
 const {map,lo}=insights();let qs=Q.filter(q=>{
 if(!eligible(q)||!cs.includes(q.chapter)||(section&&section!==q.section))return false;
 if(['chapter','shuffle','new'].includes(mode)&&q.exam)return false;
 let h=map.get(q.id),m=state.marks[q.id]||[];
 if(mode==='due')return h?.due<=dateDay();if(mode==='wrong')return h?.wrong>0;if(mode==='weak')return isWeak(q.id,lo);
 if(mode==='new')return !h;if(mode==='marked')return m.length>0;if(mode.startsWith('mark'))return m.includes(+mode.slice(4));if(mode==='exam')return !!q.exam;return true});
 if(mode!=='chapter')qs=shuffle(qs);if(mode==='due'||mode==='weak')qs.sort((a,b)=>Number(!!isWeak(b.id,lo))-Number(!!isWeak(a.id,lo)));
 if(!qs.length){message='条件に合う問題がありません。';return render()}
 session('practice',qs.slice(0,limit));}
function session(kind,qs,exam=0){const orders={};qs.forEach(q=>orders[q.id]=state.settings.order?shuffle(q.choices.map(c=>c.id)):q.choices.map(c=>c.id));
 state.sessions[kind]={ids:qs.map(q=>q.id),pos:0,orders,picks:{},graded:{},flags:[],exam,end:exam?Date.now()+3600000:0};active=kind;view='回答';save();render()}
function matches(q,selected){return q.answer.length===selected.length&&q.answer.every(a=>selected.includes(a))}
function record(q,selected){const h=insights().map.get(q.id),ok=matches(q,selected),streak=ok?(h?.streak||0)+1:0;
 state.attempts.push({id:q.id,at:Date.now(),ok,pick:[...selected],due:dateDay(streak<=1?1:streak===2?3:7)});return ok}
function explain(q){return panel('<h2>解説</h2><p>'+esc(q.explanation)+'</p>'+q.choices.map(c=>`<p><b>${q.answer.includes(c.id)?'○':'×'} ${esc(c.text)}</b><br>${esc(c.reason)}</p>`).join('')+(q.calculation&&q.calculation!==q.explanation?'<p><b>考え方</b> '+esc(q.calculation)+'</p>':'')+`<small>日本語版 ${q.version} · p.${q.page} · ${q.objectiveId}</small>`)}
function bookmarks(q){let m=state.marks[q.id]||[];return panel('<h2>ブックマーク</h2><div class="row">'+marks.map((label,i)=>btn(label,'mark','','data-id="'+q.id+'" data-i="'+i+'" aria-pressed="'+m.includes(i)+'"')).join('')+'</div>'+(m.includes(2)?`<label class="field">疑問メモ<textarea id="memo" data-id="${q.id}">${esc(state.notes[q.id])}</textarea></label>`:''))}
function question(){let s=state.sessions[active];if(!s){view='ホーム';return home()}const exam=active==='exam',q=by.get(s.ids[s.pos]),pick=s.picks[q.id]||[],graded=!!s.graded[q.id];
 let opt=s.orders[q.id].map((id,i)=>{let c=q.choices.find(c=>c.id===id);return btn('ABCD'[i]+'　'+c.text,'pick','option '+(pick.includes(id)?'selected ':'')+(graded?(q.answer.includes(id)?'correct':pick.includes(id)?'wrong':''):''),'data-id="'+id+'" aria-pressed="'+pick.includes(id)+'" '+(graded?'disabled':''))}).join('');
 put('<h1>'+(exam?'第'+s.exam+'回 模擬試験':'問題演習')+'</h1>'+panel(`<div class="row">${tag(q.id)}${tag('第'+q.chapter+'章')}${exam?'<b id="clock"></b>':''}</div><p>${s.pos+1} / ${s.ids.length}問 · 残り${s.ids.length-s.pos-1}問</p><progress max="${s.ids.length}" value="${s.pos+1}"></progress><p class="stem">${esc(q.question)}</p><small>${q.answer.length}つ選択</small>`+opt+
 (exam?'<div class="row">'+btn('前へ','prev')+btn('次へ・スキップ','next','primary')+btn(s.flags.includes(q.id)?'見直し中':'見直しマーク','flag')+'</div>':graded?'<h2>'+(matches(q,pick)?'正解':'不正解')+'</h2>'+btn(s.pos===s.ids.length-1?'結果を見る':'次の問題','next','primary wide'):btn('回答する','grade','primary wide',pick.length===q.answer.length?'':'disabled')))+
 (graded?explain(q)+schedule(q):'')+(exam?panel('<details><summary>回答状況一覧（回答済 ●・見直し ★）</summary><div class="nums">'+s.ids.map((id,i)=>btn(String(i+1)+(s.picks[id]?.length===by.get(id).answer.length?'●':'')+(s.flags.includes(id)?'★':''),'jump','','data-i="'+i+'"')).join('')+'</div></details>'+btn('試験を終了して採点','finish','wide')):bookmarks(q))+btn('中断して戻る','pause','wide'));
 if(exam)tick();
}
function schedule(q){const h=insights().map.get(q.id);return h?panel(`次の復習　${h.due}<br><small>間違い ${h.wrong}回 · 連続正解 ${h.streak}回</small>`):''}
function exams(){put('<h1>模擬試験</h1>'+panel('<b>40問 · 60分 · 26問以上で合格</b><p>採点は試験終了時です。中断中も残り時間は進みます。</p>')+(state.sessions.exam?panel(btn('進行中の試験を再開','resumeExam','primary')):'')+Array.from({length:5},(_,i)=>{let list=state.exams.filter(x=>x.exam===i+1);return panel(`<h2>第${i+1}回</h2><p>${list.length?'受験 '+list.length+'回 · 初回 '+list[0].score+'/40':'未受験'}</p>`+btn(list.length?'再受験する':'受験する','beginExam','','data-i="'+(i+1)+'" '+(state.sessions.exam?'disabled':'')))}).join('')+panel('<h2>受験履歴</h2>'+([...state.exams].reverse().map((x,i)=>btn(`第${x.exam}回　${x.score}/40　${x.score>=26?'合格':'不合格'}　${x.ordinal===1?'初回':'再受験'}`,'report','wide','data-i="'+(state.exams.length-i-1)+'"')).join('')||'まだ受験していません。')))}
function finishExam(){const s=state.sessions.exam;if(!s)return;const result={at:Date.now(),exam:s.exam,ordinal:1+state.exams.filter(x=>x.exam===s.exam).length,score:0,picks:s.picks,ids:s.ids};
 for(const id of s.ids){let q=by.get(id),p=s.picks[id]||[];if(p.length){if(record(q,p))result.score++}}
 state.exams.push(result);state.sessions.exam=null;reportIndex=state.exams.length-1;view='成績';save();render()}
function tick(){const s=state?.sessions.exam;if(!s)return;let t=Math.ceil((s.end-Date.now())/1000);if(t<=0){finishExam();return}const c=document.getElementById('clock');if(c)c.textContent='残り '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function report(){let x=state.exams[reportIndex];put('<h1>第'+x.exam+'回の結果</h1>'+panel(`<h2>${x.score>=26?'合格':'不合格'}　${x.score} / 40</h2><p>${pct(x.score,40)} · ${x.ordinal===1?'初回受験':x.ordinal+'回目'}</p>`+S.chapters.map(c=>{let ids=x.ids.filter(id=>by.get(id).chapter===c.number);return tag('第'+c.number+'章 '+pct(ids.filter(id=>matches(by.get(id),x.picks[id]||[])).length,ids.length))}).join(''),'hero')+x.ids.map((id,i)=>{let q=by.get(id),p=x.picks[id]||[];return `<details><summary>${i+1}. ${p.length?(matches(q,p)?'正解':'不正解'):'未回答'}　${id}</summary><p class="stem">${esc(q.question)}</p><p>選んだ回答：${esc(q.choices.filter(c=>p.includes(c.id)).map(c=>c.text).join('・')||'未回答')}</p>${explain(q)}${bookmarks(q)}</details>`}).join(''))}
const comparisons=[['エラー','欠陥','故障','根本原因'],['確認テスト','リグレッションテスト'],['検証','妥当性確認'],['テスト分析','テスト設計','テスト実装'],['静的テスト','動的テスト'],['ステートメントカバレッジ','ブランチカバレッジ'],['プロジェクトリスク','プロダクトリスク'],['開始基準','終了基準'],['テストモニタリング','テストコントロール'],['コンポーネント統合テスト','システム統合テスト']];
function cards(){const list=T.filter(t=>(!termChapter||t.chapters.includes(+termChapter))&&(!termWeak||state.cards[t.id]!==2)&&(t.term+t.definition+t.example).includes(termFilter));
 if(cardPos>=list.length)cardPos=0;const t=list[cardPos];
 put('<h1>暗記カード</h1>'+panel('<label>用語検索<input id="search" type="search" value="'+esc(termFilter)+'"></label><label class="field">章<select id="cardchapter">'+options([['','すべて'],...chapters(S)])+'</select></label><div class="row">'+btn('意味から思い出す','reverse','','aria-pressed="'+termReverse+'"')+btn('未習得のみ','weakCards','','aria-pressed="'+termWeak+'"')+'</div>')+
 (t?panel(`<p>${cardPos+1} / ${list.length}語 · ${mastery[state.cards[t.id]]||'未確認'}</p>`+btn(cardOpen?(termReverse?t.term:t.definition):(termReverse?t.definition:t.term),'flip','cardface wide')+(cardOpen?'<p>例　'+esc(t.example)+'</p>':'<small>タップして答えを表示</small>')+'<div class="row">'+mastery.map((v,i)=>btn(v,'master','','data-id="'+t.id+'" data-i="'+i+'"')).join('')+btn('次のカード','cardNext','','data-size="'+list.length+'"')+'</div>'):'<p>該当する用語はありません。</p>')+
 '<details><summary>類似用語を比較</summary>'+comparisons.map(group=>'<h3>'+group.join('・')+'</h3>'+group.map(name=>'<p><b>'+name+'</b>　'+esc(T.find(t=>t.term===name).definition)+'</p>').join('')).join('')+'</details>');
 document.getElementById('cardchapter').value=termChapter;
}
function render(){if(view==='ホーム')home();else if(view==='演習'||view==='復習')setup(view==='復習');else if(view==='模試')exams();else if(view==='暗記')cards();else if(view==='成績')report();else question()}
function move(delta){let s=state.sessions[active];if(s.pos+delta>=s.ids.length&&active==='practice'){
 let score=Object.values(s.graded).filter(v=>v==='ok').length,total=s.ids.length;state.sessions.practice=null;view='演習';save();message='今回の結果　'+score+' / '+total+'問正解';render();
 }else{s.pos=Math.max(0,Math.min(s.ids.length-1,s.pos+delta));save();render()}scrollTo(0,0)}
function valid(data){
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const picks=(id,a)=>by.has(id)&&Array.isArray(a)&&a.length<=by.get(id).answer.length&&new Set(a).size===a.length&&a.every(k=>['A','B','C','D'].includes(k));
 const time=v=>Number.isSafeInteger(v)&&v>0;
 const dictionary=(v,f)=>obj(v)&&Object.entries(v).every(([k,a])=>by.has(k)&&f(k,a));
 const ids=(a)=>Array.isArray(a)&&a.length>0&&a.length<=600&&new Set(a).size===a.length&&a.every(id=>by.has(id));
 if(!obj(data)||data.version!==1||!obj(data.settings)||typeof data.settings.order!=='boolean'||!obj(data.sessions))return false;
 if(!Array.isArray(data.attempts)||!data.attempts.every(a=>obj(a)&&picks(a.id,a.pick)&&a.pick.length>0&&a.ok===matches(by.get(a.id),a.pick)&&time(a.at)&&typeof a.due==='string'&&/^\d{4}-\d\d-\d\d$/.test(a.due)))return false;
 if(!dictionary(data.marks,(_,v)=>Array.isArray(v)&&v.every(i=>[0,1,2].includes(i)))||!dictionary(data.notes,(_,v)=>typeof v==='string')||!obj(data.cards)||!Object.entries(data.cards).every(([k,v])=>term.has(k)&&[0,1,2].includes(v)))return false;
 if(!Array.isArray(data.exams)||!data.exams.every(x=>obj(x)&&time(x.at)&&Number.isInteger(x.ordinal)&&x.ordinal>0&&ids(x.ids)&&x.ids.length===40&&x.ids.every(id=>by.get(id).exam===x.exam)&&x.exam>=1&&x.exam<=5&&dictionary(x.picks,(id,a)=>x.ids.includes(id)&&picks(id,a))&&x.score===x.ids.filter(id=>matches(by.get(id),x.picks[id]||[])).length))return false;
 for(const kind of ['practice','exam']){let s=data.sessions[kind];if(s===null)continue;
 if(!obj(s)||!ids(s.ids)||!Number.isInteger(s.pos)||s.pos<0||s.pos>=s.ids.length||!Array.isArray(s.flags)||!s.flags.every(id=>s.ids.includes(id))||!dictionary(s.picks,(id,p)=>s.ids.includes(id)&&picks(id,p))||!dictionary(s.graded,(id,v)=>s.ids.includes(id)&&['ok','no'].includes(v))||!obj(s.orders)||!s.ids.every(id=>Array.isArray(s.orders[id])&&[...s.orders[id]].sort().join('')==='ABCD'))return false;
 if(kind==='exam'&&(!time(s.end)||s.ids.length!==40||!s.exam||!s.ids.every(id=>by.get(id).exam===s.exam)||Object.keys(s.graded).length))return false;
 if(kind==='practice'&&s.ids.some(id=>by.get(id).exam&&!data.exams.some(x=>x.exam===by.get(id).exam)))return false;
 }return true;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,id=b.dataset.id,i=+b.dataset.i;
 if(state.sessions.exam&&state.sessions.exam.end<=Date.now()){finishExam();return}
 let s=state.sessions[active],q=s?by.get(s.ids[s.pos]):null;
 if(a==='tab'){view=b.dataset.to;render();scrollTo(0,0)}
 else if(a==='start'){state.settings.order=document.getElementById('order').checked;start(document.getElementById('mode').value,+document.getElementById('limit').value,[...document.querySelectorAll('.chapter:checked')].map(c=>+c.value),document.getElementById('section').value)}
 else if(a==='due'){view='復習';start('due',600,[1,2,3,4,5,6],'')}
 else if(a==='resumePractice'||a==='resumeExam'){active=a==='resumeExam'?'exam':'practice';view='回答';render()}
 else if(a==='beginExam'){if(!state.sessions.exam&&confirm('第'+i+'回を開始しますか？ 制限時間は60分です。'))session('exam',Q.filter(q=>q.exam===i),i)}
 else if(a==='pick'&&!s.graded[q.id]){let p=s.picks[q.id]||[];s.picks[q.id]=q.answer.length===1?[id]:p.includes(id)?p.filter(k=>k!==id):p.length<q.answer.length?[...p,id]:p;save();render()}
 else if(a==='grade'&&active==='practice'&&!s.graded[q.id]&&s.picks[q.id]?.length===q.answer.length){s.graded[q.id]=record(q,s.picks[q.id])?'ok':'no';save();render()}
 else if(a==='next'||a==='prev')move(a==='next'?1:-1);
 else if(a==='flag'){s.flags=s.flags.includes(q.id)?s.flags.filter(k=>k!==q.id):[...s.flags,q.id];save();render()}
 else if(a==='jump'){s.pos=i;save();render();scrollTo(0,0)}
 else if(a==='pause'){view=active==='exam'?'模試':'演習';render()}
 else if(a==='finish'){let left=s.ids.filter(id=>s.picks[id]?.length!==by.get(id).answer.length).length;if(confirm('未回答・選択不足 '+left+'問。終了して採点しますか？'))finishExam()}
 else if(a==='report'){reportIndex=i;view='成績';render()}
 else if(a==='mark'){let m=state.marks[id]||[];state.marks[id]=m.includes(i)?m.filter(x=>x!==i):[...m,i];save();if(view==='成績'){let d=b.closest('details');b.setAttribute('aria-pressed',state.marks[id].includes(i));if(i===2){let opens=[...host.querySelectorAll('details')].map(x=>x.open);render();host.querySelectorAll('details').forEach((x,j)=>x.open=opens[j])}}else render()}
 else if(a==='copy'){let q=by.get(id),str=[id,q.question,...q.choices.map(c=>c.id+' '+c.text+'：'+c.reason),'正解 '+q.answer.join('・'),q.explanation,q.calculation,state.notes[id]].filter(Boolean).join('\n');try{await navigator.clipboard.writeText(str);b.textContent='コピーしました'}catch{prompt('内容を選択してコピー',str)}}
 else if(a==='reverse'||a==='weakCards'){if(a==='reverse')termReverse=!termReverse;else termWeak=!termWeak;cardOpen=false;cardPos=0;render()}
 else if(a==='cardNext'){cardPos=(cardPos+1)%Number(b.dataset.size);cardOpen=false;render()}
 else if(a==='flip'){cardOpen=!cardOpen;render()}
 else if(a==='master'){state.cards[id]=i;cardOpen=false;if(!(termWeak&&i===2))cardPos++;save();render()}
 else if(a==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='JSTQB-record-'+dateDay()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
});
host.addEventListener('input',e=>{if(e.target.id==='memo'){state.notes[e.target.dataset.id]=e.target.value;save()}else if(e.target.id==='search'){termFilter=e.target.value;cardPos=0;cardOpen=false;render();document.getElementById('search').focus()}});
host.addEventListener('change',async e=>{if(e.target.id==='cardchapter'){termChapter=e.target.value;cardPos=0;cardOpen=false;render()}else if(e.target.id==='import'&&e.target.files[0]){try{let f=e.target.files[0];if(f.size>25e6)throw Error();let data=JSON.parse(await f.text());if(!valid(data))throw Error();if(!confirm('このファイルの学習記録に置き換えますか？'))return;localStorage.setItem(key,JSON.stringify(data));state=data;message='記録を読み込みました。'}catch{message='読み込めないファイルです。現在の記録を保持しました。'}render()}});
try{
 [Q,T,S]=await Promise.all(['questions','flashcards','syllabus'].map(async name=>{let r=await fetch('./data/'+name+'.json');if(!r.ok)throw Error();return r.json()}));
 by=new Map(Q.map(q=>[q.id,q]));term=new Map(T.map(t=>[t.id,t]));let raw=localStorage.getItem(key);
 state=raw?JSON.parse(raw):fresh();if(!valid(state))throw Error('保存記録を読み込めません。');
 render();tick();setInterval(tick,1000);if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}catch(e){host.textContent=e.message==='保存記録を読み込めません。'?e.message:'教材の読み込みに失敗しました。通信を確認して再読み込みしてください。'}
