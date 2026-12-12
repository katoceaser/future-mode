import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from chunking import split_text


class ChunkingTest(unittest.TestCase):
    def test_empty_and_short(self):
        self.assertEqual(split_text(''), [])
        self.assertEqual(split_text('   \n '), [])
        self.assertEqual(split_text('  One short note. '), ['One short note.'])

    def test_limits_overlap_and_coverage(self):
        text = ' '.join(f'Sentence number {i} says something about the future of the web.' for i in range(60))
        chunks = split_text(text, 500, 50)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(c) <= 500 for c in chunks))
        for before, after in zip(chunks, chunks[1:]):
            self.assertTrue(after.split()[0] in before[-80:], 'consecutive chunks overlap')
        words = set(text.split())
        self.assertEqual(words, set(' '.join(chunks).split()), 'no words lost')

    def test_prefers_sentence_and_paragraph_breaks(self):
        text = ('A' * 300 + '. ' + 'B' * 150 + '\n\n' + 'C' * 300)
        chunks = split_text(text, 500, 0)
        self.assertTrue(chunks[0].endswith('B'), 'broke at the paragraph')
        self.assertEqual(chunks[1], 'C' * 300)

    def test_unbroken_text_still_splits(self):
        chunks = split_text('x' * 1200, 500, 50)
        self.assertEqual([len(c) for c in chunks], [500, 500, 300])

    def test_rejects_bad_overlap(self):
        with self.assertRaises(ValueError):
            split_text('text', 100, 100)


if __name__ == '__main__':
    unittest.main()
