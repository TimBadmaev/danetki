from fastapi.testclient import TestClient
from app import app

c=TestClient(app)
r=c.post('/rooms',json={'story_id':1,'title':'Бармен и ружьё','story':'Посетитель попросил воды, а бармен достал ружьё. Почему?'})
assert r.status_code==201,r.text
s=r.json();code=s['code'];token=s['host_token']
join=c.post(f'/rooms/{code}/join',json={'nick':'Игрок'});assert join.status_code==200
player=join.json()['player_token']
ask=c.post(f'/rooms/{code}/questions',json={'player_token':player,'question':'Бармен хотел его напугать?'})
assert ask.status_code==200
forbidden=c.post(f'/rooms/{code}/answers',json={'question_id':1,'answer':'Да'});assert forbidden.status_code==403
allowed=c.post(f'/rooms/{code}/answers',json={'question_id':1,'answer':'Да'},headers={'Authorization':'Bearer '+token});assert allowed.status_code==200
state=c.get(f'/rooms/{code}').json();assert 'solution' not in state
assert state['questions'][0]['answer']=='Да'
stop=c.delete(f'/rooms/{code}',headers={'Authorization':'Bearer '+token});assert stop.status_code==200
assert c.get(f'/rooms/{code}').status_code==404
print('ROOM SERVER TESTS PASSED')
