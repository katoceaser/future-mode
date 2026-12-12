"""Loopback-only research prototype. Run: python server.py"""
import argparse
import json
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfoNotFoundError
from temporal import tether
from world import World
from hypothesis import Hypotheses

ROOT = Path(__file__).parent
STATIC = {'/':('index.html','text/html'),'/app.js':('app.js','text/javascript'),'/style.css':('style.css','text/css')}


def handler(world, extension_token=None, hypotheses=None):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass

        def send(self,status,body,mime='application/json'):
            data=json.dumps(body,ensure_ascii=False).encode() if mime=='application/json' else body
            self.send_response(status)
            self.send_header('Content-Type',mime+'; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
            self.end_headers()
            self.wfile.write(data)

        def permitted(self):
            host=self.headers.get('Host','')
            allowed={f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'}
            if host not in allowed:
                self.send(403,{'error':'Loopback Host required'})
                return False
            origin=self.headers.get('Origin')
            fetch_site=self.headers.get('Sec-Fetch-Site')
            extension_origin=bool(origin and origin.startswith('chrome-extension://'))
            # Extension GET fetches can omit Origin. Fetch Metadata must also
            # distinguish them from the same-origin local workstation.
            cross_context=fetch_site in ('cross-site','same-site','none') and self.headers.get('Sec-Fetch-Mode')!='navigate'
            if extension_origin or cross_context:
                extension_id=origin.removeprefix('chrome-extension://') if extension_origin else ''
                valid_id=not origin or (extension_origin and len(extension_id)==32 and all(ch in 'abcdefghijklmnop' for ch in extension_id))
                supplied=self.headers.get('Authorization','').removeprefix('Bearer ')
                if not valid_id or not extension_token or not secrets.compare_digest(supplied,extension_token):
                    self.send(403,{'error':'Pair the extension with this local service in its settings.'})
                    return False
                return True
            if origin and origin not in {'http://'+h for h in allowed}:
                self.send(403,{'error':'Same-origin requests only'})
                return False
            return True

        def do_GET(self):
            if not self.permitted(): return
            p=urlsplit(self.path)
            q={k:v[0] for k,v in parse_qs(p.query).items()}
            try:
                if p.path in STATIC:
                    name,mime=STATIC[p.path]
                    self.send(200,(ROOT/'static'/name).read_bytes(),mime)
                elif p.path=='/api/hypothesis' and hypotheses: self.send(200,hypotheses.get(q.get('id','')))
                elif p.path=='/api/clock': self.send(200,tether(zone=q.get('zone','America/New_York')))
                elif p.path=='/api/state': self.send(200,world.state())
                elif p.path=='/api/extension-pairing':
                    if self.headers.get('Origin','').startswith('chrome-extension://') or self.headers.get('Sec-Fetch-Site') in ('cross-site','same-site') or (self.headers.get('Sec-Fetch-Site')=='none' and self.headers.get('Sec-Fetch-Mode')!='navigate'):
                        self.send(403,{'error':'Open pairing on the local service itself'})
                    else: self.send(200,{'token':extension_token})
                elif p.path=='/extension-setup': self.send(200,(ROOT/'static'/'pairing.html').read_bytes(),'text/html')
                elif p.path=='/pairing.js': self.send(200,(ROOT/'static'/'pairing.js').read_bytes(),'text/javascript')
                elif p.path=='/api/page': self.send(200,world.page(q.get('address','google.com'),q.get('scenario','baseline'),q.get('query',''),q.get('zone','America/New_York')))
                elif p.path=='/api/claim': self.send(200,world.inspect(q.get('id',''),q.get('scenario','baseline')))
                else: self.send(404,{'error':'Not found'})
            except (ValueError,ZoneInfoNotFoundError) as e: self.send(400,{'error':str(e)})

        def do_POST(self):
            if not self.permitted(): return
            try:
                if self.headers.get('Content-Type','').split(';')[0]!='application/json':
                    raise ValueError('JSON content type required')
                size=int(self.headers.get('Content-Length','0'))
                if size<1 or size>65000: raise ValueError('Body must contain 1–65,000 bytes')
                d=json.loads(self.rfile.read(size))
                if not isinstance(d,dict): raise ValueError('JSON object required')
                # Endpoint-specific exact argument signatures reject unexpected fields.
                routes={'/api/scenarios':world.branch,'/api/evidence':world.add_note,
                        '/api/update':lambda scenario,adoption=None: world.queue(scenario,adoption),
                        '/api/save':world.save,'/api/bring-back':world.bring_back}
                if hypotheses: routes['/api/hypothesis']=hypotheses.start
                if self.path not in routes:
                    self.send(404,{'error':'Not found'}); return
                result=routes[self.path](**d)
                self.send(200,result)
            except (ValueError,TypeError,KeyError,AttributeError) as e: self.send(400,{'error':str(e)})

    return Handler


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=4388)
    parser.add_argument('--db',default=str(ROOT/'data/world.sqlite3'))
    args=parser.parse_args()
    world=World(args.db)
    hypotheses=Hypotheses(world)
    token_path=Path(args.db).parent/'extension-token.txt'
    if not token_path.exists(): token_path.write_text(secrets.token_urlsafe(32),encoding='utf-8')
    extension_token=token_path.read_text(encoding='utf-8').strip()
    server=ThreadingHTTPServer(('127.0.0.1',args.port),handler(world,extension_token,hypotheses))
    print(f'Future Mode: http://127.0.0.1:{args.port}',flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        server.server_close()
        hypotheses.close()
        world.close()


if __name__=='__main__': main()
