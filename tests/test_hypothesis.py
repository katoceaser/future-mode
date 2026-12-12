import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from hypothesis import Hypotheses, resolve_page, validate
from world import World


def result():
    return dict(title='Workflow-aware testing', hypothesis='The repository could guide workflow choice.',
                experience_title='Choose your testing workflow', experience_prompt='Pick the task you want to explore.',
                assumptions=['Maintenance continues.', 'Users want workflow guidance.'],
                countercase='Static docs may remain sufficient.', layout='comparison',
                design_reason='Compare workflow choices.', source_ids=['E1'],
                modules=[dict(title='Plan a test', body='Start with a test plan.', source_ids=['E1'], steps=['Describe the workflow', 'Review the test plan']),
                         dict(title='Repair a test', body='Start with a failed test.', source_ids=['E2'], steps=['Inspect the failure', 'Review a repair'])])


class HypothesisTests(unittest.TestCase):
    def test_routes_do_not_fetch_arbitrary_hosts(self):
        self.assertEqual(resolve_page('github.com/microsoft/playwright', '')[1], 'microsoft/playwright')
        for url in ['http://github.com/a/b', 'github.com:8080/a/b', 'github.com/../..',
                    'localhost/a/b', 'https://evil.example/a/b', 'https://user:pass@github.com/a/b']:
            with self.assertRaises(ValueError):
                resolve_page(url, '')

    def test_validates_all_citations_and_layout(self):
        sources = [{'id':'E1'}, {'id':'E2'}]
        self.assertEqual(validate(result(), sources)['layout'], 'comparison')
        for change in [dict(source_ids=['invented']), dict(layout='execute-javascript'),
                       dict(modules=['not a module']), dict(assumptions=[])]:
            with self.assertRaises(ValueError):
                validate(result() | change, sources)

    def test_retrieval_failure_never_publishes_claim(self):
        with tempfile.TemporaryDirectory() as directory:
            world = World(Path(directory) / 'test.db')
            hypotheses = Hypotheses(world)
            before = world.page('google.com')['claims']
            with patch.object(hypotheses, 'collect', side_effect=ValueError('Source unavailable')):
                job = hypotheses.start('github.com/microsoft/playwright')
                hypotheses.pool.shutdown(wait=True)
                self.assertEqual(hypotheses.get(job['id'])['status'], 'failed')
                self.assertEqual(world.page('google.com')['claims'], before)
            hypotheses.close()
            world.close()

    def test_atomic_persistence_cache_and_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            world = World(Path(directory) / 'test.db')
            hypotheses = Hypotheses(world)
            sources = [dict(id=key, title=key, url='https://github.com/microsoft/playwright',
                            content='Retrieved public source text.', retrieved_at='2026-11-11')
                       for key in ['E1', 'E2']]
            with patch.object(hypotheses, 'collect', return_value=(sources, [])), patch.object(
                    hypotheses, 'generate', return_value=(result(), 'test-model')):
                job = hypotheses.start('github.com/microsoft/playwright')
                hypotheses.pool.shutdown(wait=True)
                completed = hypotheses.get(job['id'])
                self.assertEqual(completed['status'], 'complete')
                self.assertEqual(hypotheses.start('github.com/microsoft/playwright')['id'], job['id'])
                claim = world.inspect(completed['result']['claim_id'], 'baseline')
                self.assertEqual(claim['claim']['text'], result()['hypothesis'])
                self.assertEqual(len(claim['evidence']), 2)
                self.assertNotIn(completed['result']['claim_id'], [c['id'] for c in world.page('google.com')['claims']])
                world.save(completed['result']['claim_id'], 'baseline')
                self.assertEqual(len(world.state()['discoveries']), 1)
                plan = world.bring_back(completed['result']['claim_id'], 'baseline')
                self.assertEqual(plan['discovery'], result()['hypothesis'])
                self.assertEqual(len(plan['evidence']), 2)
            hypotheses.close()
            world.close()


if __name__ == '__main__':
    unittest.main()
