"""লোকাল পরীক্ষা: docs/ দেখায় আর GitHub-এর যেটুকু লাগে তার নকল করে (পোর্ট 8124)। চাবি: test-key
/_log দিলে কী কী অনুরোধ এসেছে দেখা যায়, /_reset সব মুছে দেয়।"""
import base64,functools,hashlib,json,pathlib,re
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
ROOT=pathlib.Path(__file__).resolve().parent.parent
START={'state.json':b'{"v":1,"nodes":[],"hist":[]}'}
files=dict(START);blobs={};log=[]
sha=lambda b:hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-store');super().end_headers()
    def out(self,code,d=None,etag=None):
        b=d if isinstance(d,bytes) else json.dumps(d).encode()
        self.send_response(code)
        if etag:self.send_header('ETag',etag)
        self.send_header('Content-Length',str(0 if code==304 else len(b)));self.end_headers()
        if code!=304:self.wfile.write(b)
    def api(self):
        m=re.match(r'/repos/[^/]+/[^/]+(/.*)',self.path);body=json.loads(self.rfile.read(int(self.headers.get('Content-Length') or 0)) or b'null')
        if not m:return False
        p=m[1].split('?')[0];key=self.headers.get('Authorization')
        log.append(f'{self.command} {p}')
        if key and key!='Bearer test-key':self.out(401,{})
        elif self.command!='GET' and not key:self.out(401,{})
        elif self.command=='POST':self.out(201,{'sha':'x'})
        elif self.command=='PUT':
            n=p[len('/contents/'):];new=base64.b64decode(body['content'])
            if n in files and 'sha' not in body:self.out(422,{})
            elif n in files and body['sha']!=sha(files[n]):self.out(409,{})
            else:files[n]=new;blobs[sha(new)]=new;self.out(200,{'content':{'sha':sha(new)}})
        elif p=='/contents/':
            e='"%s"'%sha(b''.join(files[k] for k in sorted(files)))
            if self.headers.get('If-None-Match')==e:self.out(304,b'')
            else:self.out(200,[{'name':k,'sha':sha(v)} for k,v in files.items() if '/' not in k],e)
        elif p.startswith('/contents/'):
            v=files.get(p[len('/contents/'):]);self.out(200 if v else 404,v or {})
        elif p.startswith('/git/blobs/'):
            v={sha(x):x for x in files.values()}.get(p[11:]) or blobs.get(p[11:]);self.out(200 if v else 404,v or {})
        return True
    def do_GET(self):
        if self.path=='/_log':return self.out(200,log)
        if self.path=='/_reset':files.clear();files.update(START);log.clear();return self.out(200,{})
        if self.path=='/app-version.json':return self.out(200,(ROOT/'app-version.json').read_bytes())
        if not self.api():super().do_GET()
    def do_POST(self):self.api()
    do_PUT=do_POST
ThreadingHTTPServer(('127.0.0.1',8124),functools.partial(H,directory=str(ROOT/'docs'))).serve_forever()
