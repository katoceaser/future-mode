import json
import tempfile
import time
import threading
import unittest
from datetime import datetime
from pathlib import Path
from temporal import tether
from world import World
from mirofish_adapter import MiroFish


class CalendarTests(unittest.TestCase):
    def test_calendar_not_days(self):
        c=tether(datetime.fromisoformat('2026-11-11T12:00:00-05:00'))
        self.assertEqual(c['future'],'2028-11-11T12:00:00-05:00')

    def test_leap_day(self):
        c=tether(datetime.fromisoformat('2028-02-29T12:34:56-05:00'))
        self.assertEqual(c['future'],'2030-02-28T12:34:56-05:00')
        self.assertIn('Leap day',c['adjustments'][0])

    def test_dst_gap(self):
        c=tether(datetime.fromisoformat('2025-03-14T02:30:00-04:00'))
        self.assertEqual(c['future'],'2027-03-14T03:30:00-04:00')
        self.assertIn('Nonexistent',c['adjustments'][0])

    def test_dst_fold(self):
        c=tether(datetime.fromisoformat('2025-11-07T01:30:00-05:00'))
        self.assertEqual(c['future'],'2027-11-07T01:30:00-04:00')
        self.assertIn('Ambiguous',c['adjustments'][0])

    def test_other_zone_and_naive(self):
        c=tether(datetime.fromisoformat('2026-11-11T12:00:00+00:00'),'Asia/Kolkata')
        self.assertEqual(c['future'],'2028-11-11T17:30:00+05:30')
        with self.assertRaises(ValueError): tether(datetime(2026,1,1))


class WorldTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/'world.db'
        self.w=World(self.path)

    def tearDown(self):
        self.w.close();self.temp.cleanup()

    def wait(self,jid):
        for _ in range(200):
            job=next(j for j in self.w.state()['jobs'] if j['id']==jid)
            if job['status'] not in ('queued','running'): return job
            time.sleep(.005)
        self.fail('Job timed out')

    def test_restart_and_cross_site_identity(self):
        before=self.w.page('google.com')['claims']
        self.w.close();self.w=World(self.path)
        for address in ('google.com','wikipedia.org','github.com','technology.local','markets.local'):
            self.assertEqual(before,self.w.page(address)['claims'])

    def test_cache_and_revision_invalidation(self):
        self.assertFalse(self.w.page('google.com')['cached'])
        self.assertTrue(self.w.page('google.com')['cached'])
        result=self.wait(self.w.queue('baseline','fast')['id'])
        self.assertEqual(result['status'],'completed')
        page=self.w.page('google.com')
        self.assertFalse(page['cached'])
        self.assertEqual(page['scenario']['revision'],2)
        self.assertIn('broad demand',next(c['text'] for c in page['claims'] if c['entity_id']=='integration'))

    def test_evidence_contradiction_and_selective_update(self):
        result=self.wait(self.w.add_note('baseline','playwright','https://example.com/research','A contradictory maintenance finding.','contradicts')['id'])
        self.assertEqual(result['status'],'completed')
        detail=self.w.inspect('playwright-trajectory','baseline')
        self.assertTrue(detail['claim']['conflict'])
        self.assertEqual(detail['evidence'][-1]['classification'],'Unknown')
        self.assertEqual(len(detail['history']),2)
        self.assertEqual(self.w.inspect('mirofish-trajectory','baseline')['claim']['revision'],1)
        self.assertEqual(self.w.inspect('integration-trajectory','baseline')['claim']['revision'],2)

    def test_saved_snapshot_and_bring_back(self):
        saved=self.w.save('stagehand-trajectory','baseline')
        self.wait(self.w.queue('baseline','slow')['id'])
        self.assertEqual(self.w.state()['discoveries'][0]['claim']['revision'],1)
        self.assertEqual(saved['claim']['revision'],1)
        plan=self.w.bring_back('stagehand-trajectory','baseline')
        for field in ('discovery','assumptions','evidence','speculative','today','tests','plan'): self.assertTrue(plan[field])
        self.assertIn('No mission',plan['execution'])
        self.w.close();self.w=World(self.path)
        self.assertEqual(len(self.w.state()['plans']),1)

    def test_scenario_isolation(self):
        before=self.w.page('google.com')['claims']
        sid=self.w.branch('Accelerated','fast')['id']
        self.assertEqual(before,self.w.page('google.com')['claims'])
        self.assertEqual(self.w.page('google.com',sid)['scenario']['adoption'],'fast')

    def test_unsupported_and_search(self):
        p=self.w.page('amazon.com')
        self.assertEqual(p['classification'],'Unknown');self.assertEqual(p['claims'],[])
        self.assertEqual(len(self.w.page('google.com',query='Stagehand')['claims']),1)
        self.assertEqual(len(self.w.page('github.com/microsoft/playwright')['claims']),1)
        with self.assertRaises(ValueError): self.w.page('javascript:alert(1)')

    def test_invalid_inputs_and_mirofish_gate(self):
        with self.assertRaises(ValueError): self.w.branch('','fast')
        with self.assertRaises(ValueError): self.w.queue('baseline','unlimited')
        with self.assertRaises(ValueError): self.w.add_note('baseline','playwright','file:///secrets','text','context')
        with self.assertRaises(ValueError): MiroFish('http://127.0.0.1:5001')
        with self.assertRaises(ValueError): MiroFish('https://remote.example',approved=True)

    def test_failed_job_preserves_world(self):
        before=self.w.page('google.com')['claims']
        original=self.w.calculate
        self.w.calculate=lambda *args: (_ for _ in ()).throw(RuntimeError('Injected test failure'))
        result=self.wait(self.w.queue('baseline')['id'])
        self.w.calculate=original
        self.assertEqual(result['status'],'failed')
        self.assertEqual(before,self.w.page('google.com')['claims'])

    def test_restart_marks_interrupted(self):
        with self.w.db() as c: c.execute('INSERT INTO jobs VALUES (?,?,?,?)',('interrupted-test','baseline','running','{}'))
        self.w.close();self.w=World(self.path)
        self.assertEqual(self.w.state()['jobs'][0]['status'],'interrupted')

    def test_stale_job_cannot_overwrite_new_revision(self):
        entered=threading.Event();release=threading.Event()
        original=self.w.calculate
        def paused(*args):
            entered.set()
            release.wait(2)
            return original(*args)
        self.w.calculate=paused
        first=self.w.queue('baseline','fast')['id']
        self.assertTrue(entered.wait(2))
        second=self.w.queue('baseline','slow')['id']
        release.set()
        self.assertEqual(self.wait(first)['status'],'completed')
        self.assertEqual(self.wait(second)['status'],'conflict')
        self.assertEqual(self.w.page('google.com')['scenario']['adoption'],'fast')

if __name__=='__main__': unittest.main(verbosity=2)
