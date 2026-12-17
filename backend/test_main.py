import os,tempfile
os.environ['JWT_SECRET']='test-only-secret-not-for-production'
os.environ['DATABASE_URL']='sqlite:///'+tempfile.mktemp(suffix='.db')
from main import app, classify
from fastapi.testclient import TestClient
c=TestClient(app)
def test_classification():
    assert classify('invoice')=='finance'
    assert classify('computer access')=='it'
def test_workflow():
    assert c.post('/register',json={'username':'employee','password':'long-test-password'}).status_code==201
    t=c.post('/token',data={'username':'employee','password':'long-test-password'}).json()['access_token']
    h={'Authorization':'Bearer '+t}
    r=c.post('/requests',headers=h,json={'title':'Access','description':'Computer access'}).json()
    assert r['status']=='pending'
    assert c.post(f"/requests/{r['id']}/decision",headers=h,json={'approve':True}).status_code==403
    assert len(c.get('/requests',headers=h).json())==1
