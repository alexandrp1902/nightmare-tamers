#!/usr/bin/env python3
"""Test accounts, atomic roster linking, and credentials surviving a reboot."""
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile
import time

from profiles import Running

PASSWORD='Demo-only test string 81!'
NAME='Mixed_Account'
FAKE='not the actual password'

def hero(s,key,name,school='light'):
    return s.api('character',201,profileKey=key,name=name,school=school,look={'face':4,'top':5})['character']

def main(path):
    s=Running(path)
    try:
        guest=s.api('profile')['profileKey']
        one=hero(s,guest,'Night Keeper','dark')
        token=s.api('join',profileKey=guest,characterId=one['id'])['token']
        s.fixture('portal',token)
        room=s.step(token,1,action='enter')['room']['id']
        s.fixture('orbs',token)
        time.sleep(.15)
        s.step(token,2,action='exit',room=room)
        s.step(token,3,action='upgrade',spell='shadow',upgrade='power')
        assert s.api('register',409,username=NAME,password=PASSWORD,profileKey=guest)['error']=='profile_active'
        assert s.step(token,4,action='disconnect')['ok']
        persisted=s.api('profile',profileKey=guest)['characters'][0]
        assert persisted['xp']==1 and persisted['level']==2 and persisted['ranks']['shadow']['power']==2
        assert s.api('register',400,username=NAME,password='bad',profileKey=guest)['error']=='password'
        registration=s.api('register',201,username=NAME,password=PASSWORD,profileKey=guest)
        primary=registration['profileKey']
        assert registration==dict(profileKey=primary,username=NAME,characters=[persisted])
        assert primary!=guest and s.api('profile',401,profileKey=guest)['error']=='profile'
        assert s.api('register',409,username=NAME.lower(),password=PASSWORD)['error']=='username_taken'
        assert s.api('login',401,username=NAME,password=FAKE)['error']=='credentials'
        assert s.api('login',401,username='Unknown_Account',password=FAKE)['error']=='credentials'
        secondary=s.api('login',username=NAME.lower(),password=PASSWORD)['profileKey']
        assert secondary!=primary
        again=s.api('join',profileKey=secondary,characterId=persisted['id'])
        assert again['me']['xp']==1 and again['me']['school']=='dark' and 'username' not in again['me']
        assert 'password' not in registration
        # A valid, independent guest key may not be revoked by account logout.
        joining=s.api('profile')['profileKey']
        two=hero(s,joining,'Morning Guide')
        assert s.api('logout',409,profileKey=joining)['error']=='guest_profile'
        assert s.api('profile',profileKey=joining)['characters']==[two]
        merged=s.api('login',username=NAME,password=PASSWORD,profileKey=joining)
        third=merged['profileKey']
        assert merged['characters']==[persisted,two]
        assert s.api('profile',401,profileKey=joining)['error']=='profile'
        # A rejected collision leaves the original guest is still readable.
        collision=s.api('profile')['profileKey']
        copy=hero(s,collision,'Morning Guide')
        assert s.api('login',409,username=NAME,password=PASSWORD,profileKey=collision)['error']=='merge_conflict'
        assert s.api('profile',profileKey=collision)['characters']==[copy]
        assert s.api('logout',profileKey=secondary)=={'ok':True}
        assert s.api('profile',401,profileKey=secondary)['error']=='profile'
        assert s.step(again['token'],1,401)['error']=='expired'
        for device in (primary,third):
            assert s.api('profile',profileKey=device)['characters']==[persisted,two]
    finally:
        s.close()

    with closing(sqlite3.connect(path)) as db:
        rec,=db.execute('SELECT password_record FROM accounts').fetchone()
        assert rec.startswith('pbkdf2-sha256$600000$')
        assert PASSWORD not in rec
        assert all(v not in str(db.execute('SELECT key_hash FROM account_sessions').fetchall()) for v in (primary,secondary,third))

    s=Running(path)
    try:
        assert s.api('profile',profileKey=primary)['username']==NAME
        assert s.api('profile',401,profileKey=secondary)['error']=='profile'
        reboot=s.api('login',username=NAME.upper(),password=PASSWORD)
        assert reboot['characters']==[persisted,two]
        another=s.api('register',201,username='Separate_User',password=PASSWORD)
        assert another['characters']==[] and another['username']=='Separate_User'
        assert s.api('join',404,profileKey=another['profileKey'],characterId=two['id'])['error']=='character'
        assert s.api('register',409,username='Unrelated_User',password=PASSWORD,profileKey=primary)['error']=='profile_linked'
        assert s.api('profile',profileKey=collision)['characters']==[copy]
        token=s.api('join',profileKey=reboot['profileKey'],characterId=persisted['id'])['token']
        assert s.step(token,1,action='disconnect')['ok']
        # The endpoint has a bounded budget; attempts with syntactically
        # invalid input still count, without running password work.
        for _ in range(9):
            assert s.api('login',401,username='',password='')['error']=='credentials'
        assert s.api('login',429,username='',password='')['error']=='rate'
    finally:
        s.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='nightmare-account-test-') as tmp:
        main(str(Path(tmp)/'accounts.sqlite3'))
    print('PASS: account registration, name case-fold, roster linking and merge, logout isolation, login budget, restart')

