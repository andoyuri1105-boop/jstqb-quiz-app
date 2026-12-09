"""Run against the local or published page in an isolated Chromium profile."""
import json,sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8811/site/'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog', lambda dialog: dialog.accept())
 p.goto(url);p.get_by_role('heading',name='学習ホーム').wait_for()
 data=p.evaluate("async()=>await (await fetch('./data/questions.json')).json()")
 lookup={q['id']:q for q in data}
 assert len(data)==600
 act=lambda a:p.locator('[data-act="'+a+'"]').first.click()
 tab=lambda name:p.locator('nav').get_by_role('button',name=name,exact=True).click()
 state=lambda:p.evaluate("JSON.parse(localStorage.getItem('jstqb-tore-v1'))")
 tab('演習');p.locator('#section').select_option('1.1.1')
 act('start');s=state()['sessions']['practice'];assert all(lookup[id]['section']=='1.1.1' and not lookup[id]['exam'] for id in s['ids'])
 q=lookup[s['ids'][0]];wrong=next(c['id'] for c in q['choices'] if c['id'] not in q['answer'])
 p.locator('[data-act=pick][data-id='+wrong+']').click();act('grade');p.get_by_role('heading',name='不正解').wait_for()
 assert len(state()['attempts'])==1 and not state()['attempts'][0]['ok']
 p.locator('[data-act=mark][data-i="2"]').click();p.locator('#memo').fill('境界を再確認')
 act('next');act('pause');p.reload();act('resumePractice');assert state()['sessions']['practice']['pos']==1
 tab('復習');p.locator('#mode').select_option('mark2');act('start');assert state()['sessions']['practice']['ids']==[q['id']]
 p.locator('[data-act=mark][data-i="0"]').click();p.locator('[data-act=mark][data-i="2"]').click()
 assert state()['marks'][q['id']]==[0] and state()['notes'][q['id']]=='境界を再確認'
 tab('演習');p.locator('#mode').select_option('new');p.locator('#limit').select_option('600');act('start')
 assert q['id'] not in state()['sessions']['practice']['ids']
 multi=next(x for x in data if x['format']=='multiple')
 tab('演習');p.locator('#section').select_option(multi['section']);act('start')
 for _ in range(20):
  sess=state()['sessions']['practice'];item=lookup[sess['ids'][sess['pos']]]
  for k in item['answer']:p.locator('[data-act=pick][data-id='+k+']').click()
  act('grade');assert state()['attempts'][-1]['ok']
  if item['format']=='multiple':break
  act('next')
 else:raise AssertionError('multiple')
 tab('模試');act('beginExam');p.locator('#clock').wait_for();assert p.get_by_role('heading',name='解説').count()==0
 act('flag');act('next');act('prev');assert state()['sessions']['exam']['pos']==0
 # Answer exactly 26 items and retain 14 blanks.
 for index in range(26):
  sess=state()['sessions']['exam'];item=lookup[sess['ids'][index]]
  for k in item['answer']:p.locator('[data-act=pick][data-id='+k+']').click()
  act('next')
 act('finish');assert state()['exams'][-1]['score']==26
 p.get_by_role('heading',name='合格　26 / 40').wait_for()
 tab('模試');act('beginExam')
 p.evaluate("let s=JSON.parse(localStorage.getItem('jstqb-tore-v1'));s.sessions.exam.end=Date.now()-1000;localStorage.setItem('jstqb-tore-v1',JSON.stringify(s))")
 p.reload();p.get_by_role('heading',name='不合格　0 / 40').wait_for()
 assert state()['exams'][-1]['ordinal']==2
 tab('暗記');act('flip');act('master');assert state()['cards']
 tab('ホーム');before=state()
 with p.expect_download() as dl:act('export')
 export=Path(dl.value.path());assert json.loads(export.read_text())==before
 p.locator('#import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"version":1}'})
 p.get_by_text('読み込めないファイルです。現在の記録を保持しました。').wait_for();assert state()==before
 p.locator('#import').set_input_files({'name':'record.json','mimeType':'application/json','buffer':export.read_bytes()})
 p.get_by_text('記録を読み込みました。').wait_for();assert state()==before
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.evaluate('navigator.serviceWorker.ready')
 p.wait_for_function('!!navigator.serviceWorker.controller')
 ctx.set_offline(True);p.reload();p.get_by_role('heading',name='学習ホーム').wait_for()
 tab('暗記');act('flip');assert not errors,errors
 print('PASS: 600 rows, scoped practice, shuffled grading, multiple choice, saved mistakes, marks, memo, resume, new-only, exam navigation, 26/40 pass, expiry/retry, cards, JSON transfer, mobile width, offline, no page errors.')
 browser.close()
