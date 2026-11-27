import json
from functools import lru_cache
from pathlib import Path
from rest_framework.exceptions import ValidationError

@lru_cache(maxsize=1)
def question_banks():
    return json.loads(Path(__file__).with_name('quiz_questions.json').read_text(encoding='utf-8'))

def score_quiz(track, answers):
    questions = question_banks().get(track)
    if questions is None or not isinstance(answers, dict) or set(answers) != {str(i) for i in range(len(questions))}:
        raise ValidationError('Complete every question in a valid quiz track.')
    scores = dict.fromkeys('RIASEC', 0)
    crosswalk = {'TECH':['I','C'], 'PEOPLE':['S'], 'CREATIVE':['A'], 'BUSINESS':['E','C'], 'PRACTICAL':['R','I']}
    for i, q in enumerate(questions):
        index = answers[str(i)]
        if type(index) is not int or not 0 <= index < len(q['options']):
            raise ValidationError('Invalid answer option.')
        option=q['options'][index]
        for kind in [option['riasec']] if option.get('riasec') else crosswalk[option['trait']]:
            scores[kind]+=1
    ranked = sorted(scores, key=lambda k: (-scores[k], list(scores).index(k)))
    trait={'R':'PRACTICAL','I':'TECH','A':'CREATIVE','S':'PEOPLE','E':'BUSINESS','C':'BUSINESS'}[ranked[0]]
    return {'code': ''.join(ranked[:3]), 'rankedTypes': ranked, 'scores': scores, 'top_trait':trait}
