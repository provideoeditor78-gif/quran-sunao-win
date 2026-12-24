const {app,BrowserWindow,session,dialog}=require("electron");
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..","dist"),PORT=47831;
const types={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".woff2":"font/woff2"};
const server=http.createServer((q,r)=>{
  // qari audio app ke andar se mangwate hain, taake browser ki CORS rok na lage
  const q3=/^\/husary\/(\d{6}\.mp3)$/.exec(q.url);
  if(q3){
    // exe ke saath wale "qari" folder mein file ho to internet ki zaroorat nahi
    const local=path.join(process.env.PORTABLE_EXECUTABLE_DIR||path.dirname(process.execPath),"qari",q3[1]);
    if(fs.existsSync(local)){r.writeHead(200,{"Content-Type":"audio/mpeg"});fs.createReadStream(local).pipe(r);return;}
    require("electron").net.fetch("https://everyayah.com/data/Husary_64kbps/"+q3[1],{signal:AbortSignal.timeout(30000)})
      .then(async x=>{const d=Buffer.from(await x.arrayBuffer());r.writeHead(x.status,{"Content-Type":"audio/mpeg"});r.end(d);})
      .catch(()=>{r.writeHead(502);r.end();});
    return;
  }
  const f=path.join(root,decodeURIComponent(q.url.split("?")[0]).replace(/\/$/,"/index.html"));
  if(!f.startsWith(root+path.sep)){r.writeHead(403);return r.end();}
  fs.readFile(f,(e,d)=>{
    if(e){r.writeHead(404);return r.end();}
    r.writeHead(200,{"Content-Type":types[path.extname(f)]||"application/octet-stream","Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"credentialless"});
    r.end(d);
  });
});
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(()=>{
  const s=session.defaultSession,own="http://localhost:"+PORT;
  s.setPermissionRequestHandler((w,p,cb)=>cb(w.getURL().startsWith(own)&&["media","screen-wake-lock"].includes(p)));
  server.on("error",e=>{dialog.showErrorBox("Quran Sunao",e.message);app.quit();});
  server.listen(PORT,"127.0.0.1",()=>{
    const w=new BrowserWindow({width:1000,height:900,autoHideMenuBar:true,backgroundColor:"#0f3b32"});
    w.loadURL(own);
  });
});
app.on("window-all-closed",()=>app.quit());
