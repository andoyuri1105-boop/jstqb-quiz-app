"""Validate the retained dataset. Use --release to enforce completion."""
import argparse
from collections import Counter
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--release', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent / 'data'
syllabus = json.loads((root / 'syllabus.json').read_text())
questions = json.loads((root / 'questions.json').read_text())
objectives = {
    objective['id']: (chapter, objective)
    for chapter in syllabus['chapters'] for objective in chapter['objectives']
}
assert len(objectives) == 64
assert len({q['id'] for q in questions}) == len(questions), '問題ID重複'
normalize = lambda text: ''.join(text.split()).casefold()
assert len({normalize(q['question']) for q in questions}) == len(questions), '問題文重複'
for q in questions:
    chapter, objective = objectives[q['objectiveId']]
    assert q['section'] == objective['section']
    assert q['page'] == objective['page']
    assert q['chapter'] == chapter['number'] and q['chapterName'] == chapter['title']
    assert q['version'] == syllabus['version']
    assert q['k'] == objective['level'] and q['objective'] == objective['summary']
    assert all(q[key] for key in ('id','difficulty','format','question','explanation','keywords'))
    assert q['format'] in {'single','multiple'}
    assert [option['id'] for option in q['choices']] == list('ABCD')
    assert all(option['text'].strip() and option['reason'].strip() for option in q['choices'])
    assert len({normalize(option['text']) for option in q['choices']}) == 4
    assert set(q['answer']) < set('ABCD') and len(set(q['answer'])) == len(q['answer'])
    assert len(q['answer']) == 1 if q['format'] == 'single' else 2 <= len(q['answer']) <= 3
    assert (q['mode'] == 'practice' and q['exam'] is None) or (
        q['mode'] == 'exam' and q['exam'] in range(1,6)
    )
for n in range(5):
    chapter_targets = []
    levels = Counter()
    for chapter in syllabus['chapters']:
        chapter_targets.append(sum(o['examTarget'][n] for o in chapter['objectives']))
        for objective in chapter['objectives']:
            levels[objective['level']] += objective['examTarget'][n]
    assert chapter_targets == [8,6,4,11,9,2]
    assert levels == {'K1':8,'K2':24,'K3':8}
assert sum(o['practiceTarget'] for _,o in objectives.values()) == 400
actual = Counter((q['objectiveId'],q['exam']) for q in questions)
for objective_id, (_, o) in objectives.items():
    targets = {None:o['practiceTarget'], **dict(enumerate(o['examTarget'],1))}
    for exam, target in targets.items():
        count = actual[objective_id,exam]
        assert count <= target
        if args.release:
            assert count == target, f'{objective_id} / {exam}: {count}/{target}'
print('構造チェック合格', len(questions), '問')
print('区分', dict(Counter(q['mode'] for q in questions)))
print('正解位置', dict(sorted(Counter(a for q in questions for a in q['answer']).items())))
print('作成済みの学習目標', len({q['objectiveId'] for q in questions}), '/', len(objectives))
