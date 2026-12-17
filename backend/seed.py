import getpass
from main import User,engine,passwords
from sqlalchemy.orm import Session
from sqlalchemy import select
with Session(engine) as s:
    for role in ('manager','admin'):
        if not s.scalar(select(User).where(User.username==role)):
            p=getpass.getpass(f'Password for {role} (12+ characters): ')
            if len(p)<12: raise ValueError('Password too short')
            s.add(User(username=role,password=passwords.hash(p),role=role))
    s.commit()
