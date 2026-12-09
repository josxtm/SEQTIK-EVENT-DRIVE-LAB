import copy,json,multiprocessing as mp,sqlite3,tempfile,unittest
from contextlib import closing
from pathlib import Path
from zero_store import Blocked
from zero_recovery import new_store,prepare,reconcile,finalize,progression,checkpoint
ROOT=Path(__file__).parent
A=json.loads((ROOT/'engine-output.synthetic.json').read_text())
B=json.loads((ROOT/'engine-next.synthetic.json').read_text())
CTX=mp.get_context('spawn')
def crash(path,remote,floor,payload,point):prepare(path,remote,floor,payload,point)
def writer(path,remote,floor,payload,q):
    try:q.put(prepare(path,remote,floor,payload)['state'])
    except Blocked as e:q.put(str(e))
class Recovery(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup);self.path=Path(tmp.name)/'state.db';self.g=new_store(self.path);self.r0={'anchor':self.g,'blob':'0'*40}
    def publish(self,p):return {'anchor':p['intent']['target'],'blob':'1'*40}
    def aligned(self):
        p=prepare(self.path,self.r0,self.g,A);r=self.publish(p);finalize(self.path,r,r['anchor']);return r
    def test_exact_engine_checkpoints(self):
        self.assertEqual(len(checkpoint(A)['index']),2);self.assertEqual(len(checkpoint(B)['index']),3);self.assertTrue(progression(A,B))
    def test_reject_old_payload(self):
        with self.assertRaisesRegex(Blocked,'SOURCE_NOT_APPEND_ONLY'):progression(B,A)
    def test_checkpoint_mutation(self):
        p=copy.deepcopy(B);p['checkpoint']['index'][0]['hash']='a'*64
        with self.assertRaisesRegex(Blocked,'CHECKPOINT_DIGEST'):checkpoint(p)
    def test_plan_policy_pin(self):
        p=copy.deepcopy(B);p['policy_hash']='1'*64
        with self.assertRaisesRegex(Blocked,'POLICY_OR_PLAN_CHANGED'):progression(A,p)
    def test_same_payload_no_revision(self):
        r=self.aligned();self.assertEqual(prepare(self.path,r,r['anchor'],A)['state'],'UNCHANGED')
    def test_changed_same_snapshot(self):
        p=copy.deepcopy(A);p['reason']='other'
        with self.assertRaisesRegex(Blocked,'SOURCE_NOT_APPEND_ONLY'):progression(A,p)
    def test_missing_remote(self):
        with self.assertRaisesRegex(Blocked,'REMOTE_UNAVAILABLE'):reconcile(self.path,None,self.g)
    def test_wrong_floor(self):
        with self.assertRaisesRegex(Blocked,'FLOOR_MISMATCH'):prepare(self.path,self.r0,None,A)
    def test_before_commit(self):
        p=CTX.Process(target=crash,args=(self.path,self.r0,self.g,A,'before_commit'));p.start();p.join(8);self.assertEqual(p.exitcode,73);self.assertEqual(reconcile(self.path,self.r0,self.g)['state'],'ALIGNED')
    def test_after_commit(self):
        p=CTX.Process(target=crash,args=(self.path,self.r0,self.g,A,'after_commit'));p.start();p.join(8);self.assertEqual(p.exitcode,74);self.assertEqual(reconcile(self.path,self.r0,self.g)['state'],'CAS_CANDIDATE_REQUIRES_APPROVAL')
    def test_remote_ack_lost(self):
        p=prepare(self.path,self.r0,self.g,A);r=self.publish(p);self.assertEqual(reconcile(self.path,r,self.g)['state'],'NEEDS_INDEPENDENT_FLOOR_ADVANCE')
        with self.assertRaisesRegex(Blocked,'NOT_CONFIRMED'):finalize(self.path,r,self.g)
        self.assertEqual(finalize(self.path,r,r['anchor'])['state'],'FINALIZED');self.assertEqual(reconcile(self.path,r,r['anchor'])['state'],'ALIGNED')
    def test_remote_conflict(self):
        p=prepare(self.path,self.r0,self.g,A);r=self.publish(p);r['anchor']['head']='f'*64
        with self.assertRaisesRegex(Blocked,'UNCERTAIN_OR_DIVERGENT_REMOTE'):reconcile(self.path,r,self.g)
    def test_blob_changed_same_anchor(self):
        prepare(self.path,self.r0,self.g,A);r=dict(self.r0,blob='a'*40)
        with self.assertRaisesRegex(Blocked,'UNCERTAIN_OR_DIVERGENT_REMOTE'):reconcile(self.path,r,self.g)
    def test_pending_blocks_writer(self):
        prepare(self.path,self.r0,self.g,A)
        with self.assertRaisesRegex(Blocked,'UNRESOLVED_INTENT'):prepare(self.path,self.r0,self.g,B)
    def test_tampered_intent(self):
        prepare(self.path,self.r0,self.g,A)
        with closing(sqlite3.connect(self.path)) as c:c.execute("UPDATE pending SET hash='bad'");c.commit()
        with self.assertRaisesRegex(Blocked,'INTENT_INTEGRITY'):reconcile(self.path,self.r0,self.g)
    def test_two_processes(self):
        q=CTX.Queue();ps=[CTX.Process(target=writer,args=(self.path,self.r0,self.g,A,q)) for _ in range(2)]
        for p in ps:p.start()
        for p in ps:p.join(8);self.assertEqual(p.exitcode,0)
        self.assertCountEqual([q.get(timeout=2),q.get(timeout=2)],['PREPARED','UNRESOLVED_INTENT']);q.close();q.join_thread()
    def test_next_exact_engine_revision(self):
        r=self.aligned();p=prepare(self.path,r,r['anchor'],B);n={'anchor':p['intent']['target'],'blob':'2'*40};self.assertEqual(n['anchor']['rev'],2);self.assertEqual(finalize(self.path,n,n['anchor'])['state'],'FINALIZED')
        with self.assertRaisesRegex(Blocked,'SOURCE_NOT_APPEND_ONLY'):prepare(self.path,n,n['anchor'],A)
    def test_old_local_remote_current(self):
        old=self.path.with_name('old.db')
        with closing(sqlite3.connect(self.path)) as s,closing(sqlite3.connect(old)) as d:s.backup(d)
        r=self.aligned()
        with self.assertRaisesRegex(Blocked,'UNALIGNED_WITHOUT_INTENT'):reconcile(old,r,r['anchor'])
        self.assertEqual(reconcile(old,self.r0,self.g)['state'],'ALIGNED') # deliberate joint rollback limitation
    def test_no_model_or_dispatch(self):
        r=prepare(self.path,self.r0,self.g,A);s=reconcile(self.path,self.r0,self.g)
        self.assertTrue(all(x['authority']=='NONE' and not x['dispatch'] and not x['mayInvokeModel'] for x in (r,s)))
if __name__=='__main__':unittest.main(verbosity=2)
