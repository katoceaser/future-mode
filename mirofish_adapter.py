"""Verified upstream HTTP contract. Never enabled by the workstation automatically.

Only connects to a separately approved loopback MiroFish service. The caller must
have created a graph-backed project using upstream's ontology/build workflow.
This adapter does not imply a successful live simulation or license clearance.
"""
import json
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

UPSTREAM_COMMIT='7657031ac01184afe2cb220f5ee3545573b5e843'


class MiroFish:
    def __init__(self,base_url,*,approved=False):
        p=urlsplit(base_url)
        if not approved: raise ValueError('An approved service configuration is required')
        if p.scheme!='http' or p.hostname not in ('127.0.0.1','localhost') or p.username or p.password or p.path not in ('','/') or p.query or p.fragment:
            raise ValueError('Use a loopback MiroFish service URL')
        self.base=base_url.rstrip('/')

    def request(self,path,data=None):
        req=Request(self.base+path,data=json.dumps(data).encode() if data is not None else None,
                    headers={'Content-Type':'application/json'})
        with urlopen(req,timeout=30) as response: result=json.load(response)
        if not result.get('success'): raise ValueError(result.get('error','MiroFish rejected request'))
        return result['data']

    def create(self,project_id):
        return self.request('/api/simulation/create',{'project_id':project_id,'enable_twitter':False,'enable_reddit':True})

    def prepare(self,simulation_id):
        return self.request('/api/simulation/prepare',{'simulation_id':simulation_id,'parallel_profile_count':1,'force_regenerate':False})

    def preparation_status(self,task_id):
        # Actual route decorator is POST, despite a GET example in its docstring.
        return self.request('/api/simulation/prepare/status',{'task_id':task_id})

    def start(self,simulation_id,max_rounds=3):
        if not isinstance(max_rounds,int) or not 1<=max_rounds<=5: raise ValueError('Proof runs are capped at five rounds')
        return self.request('/api/simulation/start',{'simulation_id':simulation_id,'platform':'reddit',
            'max_rounds':max_rounds,'enable_graph_memory_update':False,'force':False})

    def status(self,simulation_id):
        if not simulation_id.replace('_','').isalnum(): raise ValueError('Invalid simulation ID')
        return self.request('/api/simulation/'+simulation_id+'/run-status')
