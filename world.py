"""Durable illustrative world. No remote inference or arbitrary URL retrieval."""
import hashlib
import json
import sqlite3
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from temporal import tether
from vendor.mirofish.file_parser import split_text_into_chunks

ROOT = Path(__file__).parent


def stamp():
    return datetime.now(timezone.utc).isoformat()


def uid():
    return uuid.uuid4().hex


def encode(value):
    return json.dumps(value, ensure_ascii=False)


def safe_url(value):
    p = urlsplit(value)
    if p.scheme != 'https' or not p.hostname or p.username or p.password:
        raise ValueError('Use an HTTPS source URL without credentials')
    return value


class World:
    def __init__(self, path):
        self.path = str(path)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.pool = ThreadPoolExecutor(max_workers=1)
        self.lock = threading.Lock()
        with self.db() as c:
            c.executescript('''
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS scenarios(id TEXT PRIMARY KEY,name TEXT,adoption TEXT,revision INTEGER);
                CREATE TABLE IF NOT EXISTS entities(id TEXT PRIMARY KEY,name TEXT,url TEXT,kind TEXT);
                CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY,body TEXT);
                CREATE TABLE IF NOT EXISTS claims(scenario TEXT,id TEXT,revision INTEGER,body TEXT,PRIMARY KEY(scenario,id));
                CREATE TABLE IF NOT EXISTS revisions(id INTEGER PRIMARY KEY AUTOINCREMENT,scenario TEXT,claim_id TEXT,body TEXT,reason TEXT,created TEXT);
                CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,scenario TEXT,entity TEXT,evidence_id TEXT,stance TEXT);
                CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,scenario TEXT,status TEXT,body TEXT);
                CREATE TABLE IF NOT EXISTS discoveries(id TEXT PRIMARY KEY,body TEXT);
                CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY,body TEXT);
                CREATE TABLE IF NOT EXISTS pages(key TEXT PRIMARY KEY,body TEXT);
            ''')
            c.execute("UPDATE jobs SET status='interrupted' WHERE status IN ('queued','running')")
            if not c.execute('SELECT 1 FROM scenarios LIMIT 1').fetchone():
                self.seed(c)

    @contextmanager
    def db(self):
        c = sqlite3.connect(self.path, timeout=15)
        c.row_factory = sqlite3.Row
        try:
            with c:
                yield c
        finally:
            c.close()

    def close(self):
        self.pool.shutdown(wait=True)

    def seed(self, c):
        c.execute('INSERT INTO scenarios VALUES (?,?,?,?)', ('baseline','Baseline','steady',1))
        entities = [('playwright','Playwright','https://github.com/microsoft/playwright','repository'),
                    ('stagehand','Stagehand','https://github.com/browserbase/stagehand','repository'),
                    ('mirofish','MiroFish','https://github.com/666ghj/MiroFish','repository'),
                    ('integration','Browser integration tooling','https://github.com/microsoft/playwright','technology')]
        c.executemany('INSERT INTO entities VALUES (?,?,?,?)', entities)
        records = json.loads((ROOT/'docs/research/repositories.json').read_text(encoding='utf-8'))
        for entity in entities[:3]:
            repo = next(r for r in records if r['url'].lower() == entity[2].lower())
            content = f"Public repository {repo['full_name']} was retrieved at commit {repo['commit']}. Root license: {repo['license']['spdx_id']}. This observation does not establish future adoption or commercial success."
            ev = dict(id=entity[0],title=entity[1]+' upstream snapshot',url=repo['url']+'/tree/'+repo['commit'],
                      content=content,classification='Observed',retrieved_at=stamp(),
                      sha256=hashlib.sha256(content.encode()).hexdigest(),chunks=split_text_into_chunks(content))
            c.execute('INSERT INTO evidence VALUES (?,?)', (ev['id'],encode(ev)))
        for claim in self.calculate(c,'baseline','steady',1):
            self.write_claim(c,claim,'Initial illustrative scenario')

    def calculate(self,c,scenario,adoption,revision):
        paths = {'slow':('limited','Narrow pilots remain the dominant use case.'),
                 'steady':('selective','Teams expand browser automation where reliability can be measured.'),
                 'fast':('broad','More teams test agent-assisted workflows, increasing demand for verification.')}
        level, description = paths[adoption]
        notes = c.execute('SELECT * FROM notes WHERE scenario=?',(scenario,)).fetchall()
        result = []
        for entity in c.execute('SELECT * FROM entities ORDER BY id'):
            evidence_ids = [entity['id']] if entity['id'] != 'integration' else ['playwright','stagehand']
            related = [n for n in notes if n['entity'] == entity['id'] or entity['id']=='integration']
            evidence_ids += [n['evidence_id'] for n in related]
            disputed = any(n['stance']=='contradicts' for n in related)
            if entity['id']=='integration':
                text = f"Under {adoption} adoption, there may be {level} demand for tools that test and maintain browser integrations."
            elif entity['id']=='mirofish':
                text = 'MiroFish could support bounded scenario research if its outputs prove useful against simpler baselines.'
            else:
                text = f"{entity['name']} could remain relevant to browser tooling under {adoption} adoption. {description}"
            result.append(dict(id=entity['id']+'-trajectory',entity_id=entity['id'],entity_name=entity['name'],
                scenario=scenario,revision=revision,classification='Simulated',text=text,
                assumptions=[f'Adoption pace is {adoption}; this is a user-selected assumption.',
                    'Current projects continue to be maintained; this has not been forecast or guaranteed.'],
                evidence_ids=evidence_ids,uncertainty='Disputed — contradictory evidence needs review' if disputed else 'Uncalibrated — illustrative conditional outcome',
                dependencies=['playwright-trajectory','stagehand-trajectory'] if entity['id']=='integration' else [],
                engine='Local illustrative rules; not a MiroFish agent simulation',
                projected_at=tether()['future'],created_at=stamp(),conflict=disputed,
                change_note='User evidence retained for review; no automatic factual inference.' if related else 'No new user evidence.'))
        return result

    def write_claim(self,c,claim,reason):
        c.execute('INSERT OR REPLACE INTO claims VALUES (?,?,?,?)',
                  (claim['scenario'],claim['id'],claim['revision'],encode(claim)))
        c.execute('INSERT INTO revisions(scenario,claim_id,body,reason,created) VALUES (?,?,?,?,?)',
                  (claim['scenario'],claim['id'],encode(claim),reason,stamp()))

    def state(self):
        with self.db() as c:
            return dict(scenarios=[dict(r) for r in c.execute('SELECT * FROM scenarios')],
                entities=[dict(r) for r in c.execute('SELECT * FROM entities')],
                discoveries=[json.loads(r[0]) for r in c.execute('SELECT body FROM discoveries ORDER BY rowid DESC')],
                plans=[json.loads(r[0]) for r in c.execute('SELECT body FROM plans ORDER BY rowid DESC')],
                jobs=[dict(r) | {'body':json.loads(r['body'])} for r in c.execute('SELECT * FROM jobs ORDER BY rowid DESC LIMIT 10')],
                engine={'mode':'offline','mirofish':'Not connected','reused':'MiroFish evidence parser',
                        'reason':'Agent simulation requires approved model and Zep configuration.'})

    def page(self,address,scenario='baseline',query='',zone='America/New_York'):
        clock = tether(zone=zone)
        parsed = urlsplit(address if '://' in address else 'https://'+address)
        if parsed.scheme != 'https' or parsed.username or parsed.password:
            raise ValueError('Enter an HTTPS destination or a domain')
        try:
            parsed.port
        except ValueError:
            raise ValueError('Invalid destination port or URL scheme') from None
        if not parsed.hostname or any(ch.isspace() for ch in address):
            raise ValueError('Enter a valid destination without spaces')
        host = (parsed.hostname or '').lower().removeprefix('www.')
        categories = {'google.com':('Search','Search the projected world'),
            'wikipedia.org':('Research','Browser automation, two years ahead'),
            'github.com':('Repositories','Possible repository trajectories'),
            'technology.local':('Technology','The browser tooling ecosystem'),
            'markets.local':('Markets','A conditional market view')}
        kind,title = categories.get(host,('Unknown','This destination has no projection yet'))
        with self.db() as c:
            s = c.execute('SELECT * FROM scenarios WHERE id=?',(scenario,)).fetchone()
            if not s: raise ValueError('Scenario not found')
            key = encode([host,parsed.path,query,scenario,s['revision'],clock['future'][:10]])
            row = c.execute('SELECT body FROM pages WHERE key=?',(key,)).fetchone()
            if row: return json.loads(row[0]) | {'cached':True,'clock':clock}
            claims = [json.loads(r[0]) for r in c.execute('SELECT body FROM claims WHERE scenario=?',(scenario,))]
            claims = [claim for claim in claims if not claim.get('generated')]
            if kind=='Unknown': claims=[]
            if host=='github.com' and parsed.path.strip('/'):
                slug=parsed.path.rstrip('/').split('/')[-1].lower()
                claims=[x for x in claims if x['entity_id']==slug]
            if query:
                terms=query.lower().split()
                claims=[x for x in claims if any(t in (x['text']+' '+x['entity_name']).lower() for t in terms)]
            p=dict(address=address,kind=kind,title=title,claims=claims,scenario=dict(s),cached=False,
                classification='Unknown' if kind=='Unknown' else 'Simulated',
                notice='Independent simulation. Not an authentic future website or publication.',
                clock=clock)
            c.execute('INSERT OR REPLACE INTO pages VALUES (?,?)',(key,encode(p)))
            return p

    def inspect(self,claim_id,scenario):
        with self.db() as c:
            row=c.execute('SELECT body FROM claims WHERE id=? AND scenario=?',(claim_id,scenario)).fetchone()
            if not row: raise ValueError('Claim not found')
            claim=json.loads(row[0])
            evidence=[json.loads(c.execute('SELECT body FROM evidence WHERE id=?',(x,)).fetchone()[0]) for x in claim['evidence_ids']]
            history=[dict(r) | {'body':json.loads(r['body'])} for r in c.execute(
                'SELECT body,reason,created FROM revisions WHERE claim_id=? AND scenario=? ORDER BY id DESC',(claim_id,scenario))]
            return dict(claim=claim,evidence=evidence,history=history)

    def branch(self,name,adoption):
        if adoption not in ('slow','steady','fast'): raise ValueError('Unknown adoption assumption')
        name=name.strip()
        if not name or len(name)>80: raise ValueError('Scenario name must contain 1–80 characters')
        sid=uid()
        with self.db() as c:
            c.execute('INSERT INTO scenarios VALUES (?,?,?,?)',(sid,name,adoption,1))
            for claim in self.calculate(c,sid,adoption,1): self.write_claim(c,claim,'Created scenario at the same two-year horizon')
        return {'id':sid}

    def add_note(self,scenario,entity,url,content,stance):
        safe_url(url)
        if not content.strip() or len(content)>20000: raise ValueError('Evidence text must contain 1–20,000 characters')
        if stance not in ('supports','contradicts','context'): raise ValueError('Unknown evidence relationship')
        eid=uid()
        ev=dict(id=eid,title='User research note',url=url,content=content,classification='Unknown',
                retrieved_at=None,submitted_at=stamp(),sha256=hashlib.sha256(content.encode()).hexdigest(),
                chunks=split_text_into_chunks(content,500,50),verification='User supplied; source content not independently retrieved or verified')
        with self.db() as c:
            if not c.execute('SELECT 1 FROM entities WHERE id=?',(entity,)).fetchone(): raise ValueError('Unknown entity')
            if not c.execute('SELECT 1 FROM scenarios WHERE id=?',(scenario,)).fetchone(): raise ValueError('Unknown scenario')
            c.execute('INSERT INTO evidence VALUES (?,?)',(eid,encode(ev)))
            c.execute('INSERT INTO notes VALUES (?,?,?,?,?)',(uid(),scenario,entity,eid,stance))
        return self.queue(scenario,reason='Evidence added: '+stance,affected=[entity+'-trajectory','integration-trajectory'])

    def queue(self,scenario,adoption=None,reason='Assumptions reviewed',affected=None):
        if adoption is not None and adoption not in ('slow','steady','fast'): raise ValueError('Unknown adoption assumption')
        jid=uid()
        with self.db() as c:
            s=c.execute('SELECT * FROM scenarios WHERE id=?',(scenario,)).fetchone()
            if not s: raise ValueError('Unknown scenario')
            body=dict(start_revision=s['revision'],adoption=adoption or s['adoption'],reason=reason,
                      affected=affected,created_at=stamp(),engine='offline illustrative rules')
            c.execute('INSERT INTO jobs VALUES (?,?,?,?)',(jid,scenario,'queued',encode(body)))
        self.pool.submit(self.run_job,jid)
        return {'id':jid,'status':'queued'}

    def run_job(self,jid):
        start=time.perf_counter()
        try:
            with self.db() as c:
                job=c.execute('SELECT * FROM jobs WHERE id=?',(jid,)).fetchone()
                body=json.loads(job['body'])
                c.execute("UPDATE jobs SET status='running' WHERE id=?",(jid,))
            with self.db() as c:
                claims=self.calculate(c,job['scenario'],body['adoption'],body['start_revision']+1)
            with self.lock, self.db() as c:
                c.execute('BEGIN IMMEDIATE')
                current=c.execute('SELECT revision FROM scenarios WHERE id=?',(job['scenario'],)).fetchone()[0]
                if current != body['start_revision']:
                    body['error']='Inputs changed during processing. Run again against the current revision.'
                    c.execute("UPDATE jobs SET status='conflict',body=? WHERE id=?",(encode(body),jid))
                    return
                changed=[]
                for claim in claims:
                    if body['affected'] and claim['id'] not in body['affected']: continue
                    self.write_claim(c,claim,body['reason'])
                    changed.append(claim['id'])
                c.execute('UPDATE scenarios SET adoption=?,revision=revision+1 WHERE id=?',(body['adoption'],job['scenario']))
                c.execute('DELETE FROM pages')
                body.update(duration_ms=round((time.perf_counter()-start)*1000,3),changed=changed,completed_at=stamp())
                c.execute("UPDATE jobs SET status='completed',body=? WHERE id=?",(encode(body),jid))
        except Exception as exc:
            with self.db() as c:
                c.execute("UPDATE jobs SET status='failed',body=? WHERE id=?",(encode({'error':str(exc)}),jid))

    def save(self,claim_id,scenario):
        snapshot=self.inspect(claim_id,scenario)
        did=uid()
        discovery=dict(id=did,saved_at=stamp(),**snapshot)
        with self.db() as c: c.execute('INSERT INTO discoveries VALUES (?,?)',(did,encode(discovery)))
        return discovery

    def bring_back(self,claim_id,scenario):
        snapshot=self.inspect(claim_id,scenario)
        claim=snapshot['claim']
        plan=dict(id=uid(),created_at=stamp(),claim_id=claim_id,scenario=scenario,revision=claim['revision'],
            title='Research plan: '+claim['entity_name'],
            discovery=claim['text'],assumptions=claim['assumptions'],
            evidence=snapshot['evidence'],speculative='Future adoption, maintenance, customer demand and commercial viability are unverified. '+claim['uncertainty'],
            today='Inspect the current upstream documentation and reproduce one browser workflow using the current released software.',
            tests=['Interview three potential users about an existing workflow and its failure cost.',
                   'Compare a small scripted baseline with agent-assisted operation on the same tasks.',
                   'Measure reliability, review effort and operating cost before committing resources.'],
            plan=['Day 1: verify current capabilities and licensing from the linked sources.',
                  'Days 2–3: build a disposable workflow test with public or synthetic data.',
                  'Days 4–5: review failures with potential users; proceed only if the measured benefit justifies further work.'],
            execution='Draft only. No mission submitted or real-world action authorized.')
        with self.db() as c: c.execute('INSERT INTO plans VALUES (?,?)',(plan['id'],encode(plan)))
        return plan
