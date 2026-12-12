import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mirofish_adapter import MiroFish


class AdapterContractTests(unittest.TestCase):
    def test_requests_match_inspected_upstream_routes(self):
        requests=[]
        class Fake(BaseHTTPRequestHandler):
            def log_message(self,*args): pass
            def do_POST(self):
                data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                requests.append((self.path,data))
                self.send_response(200);self.end_headers()
                self.wfile.write(b'{"success":true,"data":{"simulation_id":"sim_test","task_id":"task_test"}}')
        server=ThreadingHTTPServer(('127.0.0.1',0),Fake)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            adapter=MiroFish(f'http://127.0.0.1:{server.server_port}',approved=True)
            adapter.create('proj_test');adapter.prepare('sim_test');adapter.preparation_status('task_test');adapter.start('sim_test')
            self.assertEqual([r[0] for r in requests],['/api/simulation/create','/api/simulation/prepare','/api/simulation/prepare/status','/api/simulation/start'])
            self.assertEqual(requests[-1][1]['max_rounds'],3)
            self.assertFalse(requests[-1][1]['force'])
            with self.assertRaises(ValueError): adapter.start('sim_test',50)
        finally:
            server.shutdown();server.server_close();thread.join()

if __name__=='__main__': unittest.main()
