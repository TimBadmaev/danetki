"""Optional real-time room API for Danetki.
Not deployed with GitHub Pages. Demo only: use shared TTL storage, rate limiting
and HTTPS before public launch.
"""
from __future__ import annotations
from secrets import choice,token_urlsafe
from string import ascii_uppercase,digits
from threading import RLock
from time import time
from typing import Literal
from fastapi import FastAPI,HTTPException,Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel,Field

app=FastAPI(title='Danetki Rooms API',version='0.1.0')
app.add_middleware(CORSMiddleware,allow_origins=['https://timbadmaev.github.io','http://localhost:5173'],allow_credentials=False,allow_methods=['GET','POST','DELETE'],allow_headers=['Authorization','Content-Type'])
ROOMS={};LOCK=RLock();LIFETIME=3*3600;MAX_ROOMS=300

class Create(BaseModel):
 story_id:int=Field(ge=1,le=999999999)
 title:str=Field(min_length=2,max_length=100)
 story:str=Field(min_length=20,max_length=1200)
 class Config:extra='forbid'
class Join(BaseModel):
 nick:str=Field(min_length=1,max_length=32)
 class Config:extra='forbid'
class Ask(BaseModel):
 player_token:str=Field(min_length=15,max_length=120)
 question:str=Field(min_length=4,max_length=250)
 class Config:extra='forbid'
class Answer(BaseModel):
 question_id:int=Field(ge=1)
 answer:Literal['Да','Нет','Не имеет значения']
 class Config:extra='forbid'
class NewRound(BaseModel):
 story_id:int=Field(ge=1)
 title:str=Field(min_length=2,max_length=100)
 story:str=Field(min_length=20,max_length=1200)
 class Config:extra='forbid'

def clean():
 now=time()
 for code in list(ROOMS):
  if ROOMS[code]['expires']<now:del ROOMS[code]

def get_room(code):
 clean()
 r=ROOMS.get(code.upper())
 if r is None:raise HTTPException(404,'Комната не существует или срок действия истёк')
 return r

def host_auth(r,authorization):
 if authorization!='Bearer '+r['host_token']:raise HTTPException(403,'Только ведущий может изменять ответы')

def public(r):
 return {k:r[k] for k in ('code','story_id','title','story','questions','joined','round')}

@app.post('/rooms',status_code=201)
def create_room(req:Create):
 with LOCK:
  clean()
  if len(ROOMS)>=MAX_ROOMS:raise HTTPException(503,'Комнаты временно недоступны')
  code=''.join(choice(ascii_uppercase+digits) for _ in range(6))
  while code in ROOMS:code=''.join(choice(ascii_uppercase+digits) for _ in range(6))
  token=token_urlsafe(32)
  ROOMS[code]=dict(code=code,host_token=token,expires=time()+LIFETIME,story_id=req.story_id,title=req.title,story=req.story,joined=0,round=1,questions=[],tokens={})
  return {'code':code,'host_token':token,'expires_in_seconds':LIFETIME,'room':public(ROOMS[code])}

@app.get('/rooms/{code}')
def get_room_state(code:str):
 with LOCK:return public(get_room(code))

@app.post('/rooms/{code}/join')
def join(code:str,req:Join):
 with LOCK:
  r=get_room(code)
  if len(r['tokens'])>=40:raise HTTPException(409,'Комната заполнена')
  t=token_urlsafe(24)
  r['tokens'][t]=req.nick.strip();r['joined']=len(r['tokens'])
  return {'player_token':t,'room':public(r)}

@app.post('/rooms/{code}/questions')
def ask(code:str,req:Ask):
 with LOCK:
  r=get_room(code)
  if req.player_token not in r['tokens']:raise HTTPException(403,'Сначала войдите в комнату')
  if len(r['questions'])>=150:raise HTTPException(429,'Лимит вопросов на раунд')
  q=dict(id=len(r['questions'])+1,by=r['tokens'][req.player_token],question=req.question,answer=None)
  r['questions'].append(q)
  return q

@app.post('/rooms/{code}/answers')
def answer(code:str,req:Answer,authorization:str|None=Header(None)):
 with LOCK:
  r=get_room(code);host_auth(r,authorization)
  q=next((x for x in r['questions'] if x['id']==req.question_id),None)
  if not q:raise HTTPException(404,'Вопрос не найден')
  q['answer']=req.answer
  return q

@app.post('/rooms/{code}/round')
def new_round(code:str,req:NewRound,authorization:str|None=Header(None)):
 with LOCK:
  r=get_room(code);host_auth(r,authorization)
  r.update(story_id=req.story_id,title=req.title,story=req.story,round=r['round']+1,questions=[])
  return public(r)

@app.delete('/rooms/{code}')
def end(code:str,authorization:str|None=Header(None)):
 with LOCK:
  r=get_room(code);host_auth(r,authorization);del ROOMS[code]
  return {'closed':True}
