import copy
from contextlib import closing
import json
import multiprocessing as mp
import sqlite3
import tempfile
import unittest
from pathlib import Path
from zero_store import Blocked, append, bootstrap, read

CTX = mp.get_context("spawn")
FIXTURE = Path(__file__).with_name('engine-output.synthetic.json')


def writer(path, anchor, payload, queue):
    try:
        queue.put(append(path, anchor, payload)['state'])
    except Blocked as e:
        queue.put(str(e))


def fault(path, anchor, payload, point):
    append(path, anchor, payload, _test_fault=point)


class Persistence(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'state.db'
        self.genesis = bootstrap(self.path)
        self.payload = json.loads(FIXTURE.read_text())

    def commit(self):
        return append(self.path, self.genesis, self.payload)['anchor']

    def backup(self, name):
        dest = Path(self.tmp.name) / name
        with closing(sqlite3.connect(self.path)) as a, closing(sqlite3.connect(dest)) as b:
            a.backup(b)
        return dest

    def test_exact_engine_payload_reopened(self):
        head = self.commit()
        self.assertEqual(read(self.path, head)['payload'], self.payload)

    def test_repeat_idempotent(self):
        head = self.commit()
        self.assertEqual(append(self.path, head, self.payload)['state'], 'UNCHANGED')

    def test_stale_writer_rejected(self):
        self.commit()
        with self.assertRaisesRegex(Blocked, 'ANCHOR_MISMATCH'):
            append(self.path, self.genesis, self.payload)

    def test_missing_anchor_rejected(self):
        with self.assertRaisesRegex(Blocked, 'ANCHOR_MISMATCH'):
            read(self.path, None)

    def test_missing_store_not_recreated(self):
        p = self.path.with_name('absent.db')
        with self.assertRaisesRegex(Blocked, 'MISSING_STORE'):
            read(p, self.genesis)
        self.assertFalse(p.exists())

    def test_no_rebootstrap(self):
        with self.assertRaises(FileExistsError):
            bootstrap(self.path)

    def test_production_blocked(self):
        self.payload['scope'] = 'PRODUCTION'
        with self.assertRaisesRegex(Blocked, 'SCOPE'):
            append(self.path, self.genesis, self.payload)

    def test_flag_cannot_skip(self):
        self.payload['active_turns']['DOTJAV']['maySkip'] = True
        with self.assertRaisesRegex(Blocked, 'FLAG_AUTHORITY'):
            append(self.path, self.genesis, self.payload)

    def test_dispatch_blocked(self):
        self.payload['dispatch'] = True
        with self.assertRaisesRegex(Blocked, 'SIDE_EFFECT'):
            append(self.path, self.genesis, self.payload)

    def test_tampering(self):
        head = self.commit()
        with closing(sqlite3.connect(self.path)) as c:
            c.execute('UPDATE journal SET head=?', ('0'*64,))
            c.commit()
        with self.assertRaisesRegex(Blocked, 'INTEGRITY'):
            read(self.path, head)

    def test_old_backup_rejected_with_current_anchor(self):
        old = self.backup('old.db')
        head = self.commit()
        with self.assertRaisesRegex(Blocked, 'ANCHOR_MISMATCH'):
            read(old, head)

    def test_old_backup_plus_old_anchor_is_known_limit(self):
        old = self.backup('old.db')
        self.commit()
        self.assertIsNone(read(old, self.genesis)['payload'])

    def test_two_independent_processes(self):
        q = CTX.Queue()
        workers = [CTX.Process(target=writer, args=(self.path, self.genesis, self.payload, q)) for _ in range(2)]
        for p in workers:
            p.start()
        for p in workers:
            p.join(8)
            self.assertEqual(p.exitcode, 0)
        self.assertCountEqual([q.get(timeout=2), q.get(timeout=2)], ['COMMITTED_AWAITING_EXTERNAL_ANCHOR', 'ANCHOR_MISMATCH'])
        q.close(); q.join_thread()

    def test_crash_before_commit(self):
        p = CTX.Process(target=fault, args=(self.path, self.genesis, self.payload, 'before_commit'))
        p.start(); p.join(8)
        self.assertEqual(p.exitcode, 73)
        self.assertIsNone(read(self.path, self.genesis)['payload'])

    def test_crash_after_commit_before_anchor(self):
        p = CTX.Process(target=fault, args=(self.path, self.genesis, self.payload, 'after_commit'))
        p.start(); p.join(8)
        self.assertEqual(p.exitcode, 74)
        with self.assertRaisesRegex(Blocked, 'ANCHOR_MISMATCH'):
            read(self.path, self.genesis)

    def test_new_revision_chain(self):
        head = self.commit()
        changed = copy.deepcopy(self.payload)
        changed['reason'] = 'SYNTHETIC_SECOND_REVISION'
        new = append(self.path, head, changed)['anchor']
        self.assertEqual(new['rev'], 2)
        self.assertEqual(read(self.path, new)['payload'], changed)
        with self.assertRaisesRegex(Blocked, 'ANCHOR_MISMATCH'):
            read(self.path, head)


if __name__ == '__main__':
    unittest.main(verbosity=2)
