import os, enum
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import create_engine, String, Integer, Text, ForeignKey, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session
from pydantic import BaseModel, Field
import jwt
from pwdlib import PasswordHash
from fastapi.middleware.cors import CORSMiddleware

engine=create_engine(os.getenv('DATABASE_URL','sqlite:///./flowpilot.db'))
secret=os.environ['JWT_SECRET']
passwords=PasswordHash.recommended()
class Base(DeclarativeBase): pass
class User(Base):
    __tablename__='users'
    id: Mapped[int]=mapped_column(primary_key=True)
    username: Mapped[str]=mapped_column(String(100),unique=True)
    password: Mapped[str]=mapped_column(String(255))
    role: Mapped[str]=mapped_column(String(20),default='employee')
class Request(Base):
    __tablename__='requests'
    id: Mapped[int]=mapped_column(primary_key=True)
    owner: Mapped[int]=mapped_column(ForeignKey('users.id'))
    title: Mapped[str]=mapped_column(String(200))
    description: Mapped[str]=mapped_column(Text)
    category: Mapped[str]=mapped_column(String(30))
    status: Mapped[str]=mapped_column(String(30),default='pending')
class Audit(Base):
    __tablename__='audit'
    id: Mapped[int]=mapped_column(primary_key=True)
    request_id: Mapped[int]=mapped_column(ForeignKey('requests.id'))
    actor: Mapped[int]=mapped_column(ForeignKey('users.id'))
    action: Mapped[str]=mapped_column(String(50))
    timestamp: Mapped[str]=mapped_column(String(50))
Base.metadata.create_all(engine)
app=FastAPI(title='FlowPilot AI')
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173'],allow_methods=['*'],allow_headers=['*'])
def db():
    with Session(engine) as s: yield s
scheme=OAuth2PasswordBearer(tokenUrl='/token')
def current(token:str=Depends(scheme),s:Session=Depends(db)):
    try: u=s.get(User,int(jwt.decode(token,secret,algorithms=['HS256'])['sub']))
    except (jwt.InvalidTokenError,ValueError,KeyError): raise HTTPException(401,'Invalid token')
    if not u: raise HTTPException(401,'Unknown user')
    return u
class Register(BaseModel):
    username:str=Field(min_length=3,max_length=100)
    password:str=Field(min_length=12,max_length=128)
class Submission(BaseModel):
    title:str=Field(min_length=1,max_length=200)
    description:str=Field(min_length=1,max_length=5000)
class Decision(BaseModel):
    approve:bool

def classify(text):
    text=text.lower()
    if any(x in text for x in ['expense','invoice','payment']): return 'finance'
    if any(x in text for x in ['access','password','computer']): return 'it'
    return 'general'
def log(s,r,u,action): s.add(Audit(request_id=r.id,actor=u.id,action=action,timestamp=datetime.now(timezone.utc).isoformat()))
@app.post('/register',status_code=201)
def register(data:Register,s:Session=Depends(db)):
    if s.scalar(select(User).where(User.username==data.username)): raise HTTPException(409,'Username exists')
    s.add(User(username=data.username,password=passwords.hash(data.password)));s.commit();return {'registered':True}
@app.post('/token')
def token(form:OAuth2PasswordRequestForm=Depends(),s:Session=Depends(db)):
    u=s.scalar(select(User).where(User.username==form.username))
    if not u or not passwords.verify(form.password,u.password): raise HTTPException(401,'Invalid credentials')
    return {'access_token':jwt.encode({'sub':str(u.id),'exp':datetime.now(timezone.utc)+timedelta(hours=1)},secret,algorithm='HS256'),'token_type':'bearer'}
@app.get('/me')
def me(u:User=Depends(current)): return {'username':u.username,'role':u.role}
@app.post('/requests',status_code=201)
def submit(data:Submission,u:User=Depends(current),s:Session=Depends(db)):
    r=Request(owner=u.id,title=data.title,description=data.description,category=classify(data.title+' '+data.description));s.add(r);s.flush();log(s,r,u,'submitted');s.commit();s.refresh(r);return r
@app.get('/requests')
def listing(u:User=Depends(current),s:Session=Depends(db)):
    q=select(Request).order_by(Request.id.desc())
    if u.role=='employee': q=q.where(Request.owner==u.id)
    return list(s.scalars(q))
@app.post('/requests/{rid}/decision')
def decide(rid:int,data:Decision,u:User=Depends(current),s:Session=Depends(db)):
    if u.role not in ('manager','admin'): raise HTTPException(403,'Approver required')
    r=s.get(Request,rid)
    if not r: raise HTTPException(404,'Not found')
    if r.owner==u.id: raise HTTPException(403,'Cannot approve own request')
    if r.status not in ('pending','manager_approved'): raise HTTPException(409,'Already decided')
    if (r.status=='pending' and u.role!='manager') or (r.status=='manager_approved' and u.role!='admin'): raise HTTPException(403,'Wrong approval stage')
    r.status=('manager_approved' if u.role=='manager' else 'approved') if data.approve else 'rejected';log(s,r,u,r.status);s.commit();return {'status':r.status}
@app.get('/requests/{rid}/audit')
def audit(rid:int,u:User=Depends(current),s:Session=Depends(db)):
    r=s.get(Request,rid)
    if not r or (u.role=='employee' and r.owner!=u.id): raise HTTPException(404,'Not found')
    return list(s.scalars(select(Audit).where(Audit.request_id==rid).order_by(Audit.id)))
