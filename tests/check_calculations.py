"""Independently recalculate numerical answers in the current draft."""
from itertools import product
import json
from pathlib import Path

questions = {
    q['id']: q for q in json.loads((Path(__file__).resolve().parent.parent / 'data' / 'questions.json').read_text())
}

def answer(id):
    q = questions[id]
    return [option['text'] for option in q['choices'] if option['id'] in q['answer']][0]

boundaries = {-1, 0, 8, 9, 15, 16}
covered = {-1, 0, 1, 7, 8, 9, 10, 14, 15, 16}
missing = {n + delta for n in boundaries for delta in (-1, 0, 1)} - covered
assert answer('P-0015') == 'と'.join(str(n).replace('-', '−') for n in sorted(missing))

cases = [(True, False), (False, False)]
covered_outcomes = {(i, value) for case in cases for i, value in enumerate(case)}
assert answer('P-0016') == f'{len(covered_outcomes) / 4:.0%}'
assert answer('P-0017') == f'{(5 + 4 * 8 + 17) / 6:.0f}人日'

values = [int(n) for n in answer('P-0018').split('、')]
partitions = [range(-1, 1), range(1, 4), range(4, 10), range(10, 16), range(16, 18)]
assert all(sum(v in partition for v in values) == 1 for partition in partitions)

feasible = [(member, first, gift) for member, first, gift in product([True, False], repeat=3)
            if member or not gift]
assert answer('P-0019') == f'{len(feasible)}件'

transitions = {
    ('貸出可能', '貸出'):'貸出中',
    ('貸出中', '正常返却'):'貸出可能',
    ('貸出中', '故障返却'):'点検中',
    ('点検中', '点検完了'):'貸出可能',
}
state = '貸出可能'
visited = set()
for event in answer('P-0020').split('→'):
    key = (state, event)
    visited.add(key)
    state = transitions[key]
assert visited == set(transitions)

executions = [{1, 2, 5}, {1, 3, 5}]
assert answer('P-0021') == f'{len(set.union(*executions)) / 5:.0%}'

risk = {'A': 2, 'B': 4, 'C': 3, 'D': 1}
completed = []
while len(completed) < len(risk):
    candidates = set(risk) - set(completed)
    if 'A' not in completed:
        candidates.remove('B')
    completed.append(max(candidates, key=risk.get))
assert answer('P-0053') == '→'.join(completed)

risk_levels = [3 * 4, 5 * 2]
assert risk_levels[0] > risk_levels[1]
assert answer('P-0056') == f'Aが{risk_levels[0]}、Bが{risk_levels[1]}でAが高い。'
assert answer('P-0060') == f'実行率{60 / 100:.0%}'
print('計算・分析の独立チェック 10/10')
