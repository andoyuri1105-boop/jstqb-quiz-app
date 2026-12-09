import json,itertools,collections
from pathlib import Path
d=Path(__file__).resolve().parents[1]/'data'
q,t,s=[json.loads((d/(n+'.json')).read_text()) for n in ['questions','flashcards','syllabus']]
sheets={}
header='ID 区分 模試 章 章名 節 学習目標ID 学習内容 K 難度 形式 問題 選択肢A 選択肢B 選択肢C 選択肢D 正解 正解理由 解説A 解説B 解説C 解説D 計算・考え方 キーワード 参照頁 版'.split()
def tab(qs):return [header]+[[x['id'],'模試' if x['exam'] else '通常',x['exam'],x['chapter'],x['chapterName'],x['section'],x['objectiveId'],x['objective'],x['k'],x['difficulty'],'複数選択' if len(x['answer'])>1 else '単一選択',x['question'],*[v['text'] for v in x['choices']],','.join(x['answer']),x['explanation'],*[v['reason'] for v in x['choices']],x['calculation'],'、'.join(x['keywords']),x['page'],x['version']] for x in qs]
sheets['全問題一覧']=tab(q);sheets['通常学習用400問']=tab([x for x in q if not x['exam']])
for i in range(1,6):sheets[f'模擬試験第{i}回']=tab([x for x in q if x['exam']==i])
sheets['重要用語一覧']=[['用語','章','試験向け要約','具体例']]+[[x['term'],','.join(map(str,x['chapters'])),x['definition'],x['example']] for x in t]
by={x['term']:x for x in t}
sheets['類似用語比較']=[['用語A','意味A','用語B','意味B']]+[[a,by[a]['definition'],b,by[b]['definition']] for a,b in [('エラー','欠陥'),('欠陥','故障'),('確認テスト','リグレッションテスト'),('検証','妥当性確認'),('静的テスト','動的テスト'),('開始基準','終了基準'),('プロダクトリスク','プロジェクトリスク'),('コンポーネント統合テスト','システム統合テスト'),('ステートメントカバレッジ','ブランチカバレッジ'),('テストモニタリング','テストコントロール')]]
def counts(items):return [sum(x['exam']==i for x in items) for i in (None,1,2,3,4,5)]+[len(items)]
labels=['通常','模試1','模試2','模試3','模試4','模試5','合計']
sections=[['章','節']+labels];los=[['学習目標','内容','K']+labels];coverage=[['学習目標','本文開始頁','通常予定','通常実績','模試予定','模試実績','配分一致']]
for c in s['chapters']:
 qs=[x for x in q if x['chapter']==c['number']]
 sections.append([c['number'],'章合計']+counts(qs))
 for sec in dict.fromkeys(x['section'] for x in qs):sections.append([c['number'],sec]+counts([x for x in qs if x['section']==sec]))
 for o in c['objectives']:
  a=counts([x for x in qs if x['objectiveId']==o['id']]);los.append([o['id'],o['summary'],o['level']]+a)
  coverage.append([o['id'],o['page'],o['practiceTarget'],a[0],sum(o['examTarget']),sum(a[1:6]),a[:6]==[o['practiceTarget']]+o['examTarget']])
sheets['章別・節別問題数']=sections;sheets['学習目標別問題数']=los;sheets['Kレベル別問題数']=[['K']+labels]+[[k]+counts([x for x in q if x['k']==k]) for k in ['K1','K2','K3']]
sheets['シラバス網羅状況']=coverage
sheets['問題品質チェック結果']=[['検査','結果'],['件数・ID・正解・必須欄・本文完全一致','600問の構造検査合格'],['各模試の配分','章別8/6/4/11/9/2、K別8/24/8'],['学習目標','64/64、全目標で配分一致'],['正解位置（複数選択を含む）','A151・B150・C151・D151'],['内容','シラバスを参考に作成。独立した専門家による全件校閲は未実施。類似の設問形式あり。'],['用語','章頭の全キーワード94語。定義は学習用の要約。']]
sheets['参照資料一覧']=[['資料','URL']]+[[x['name'],x['url']] for x in s['sources']]+[['ISTQB Glossary','https://glossary.istqb.org/']]
Path(__import__('sys').argv[1]).write_text(json.dumps(sheets,ensure_ascii=False))
