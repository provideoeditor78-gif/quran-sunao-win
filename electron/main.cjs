const {app,BrowserWindow,session,dialog}=require("electron");
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..","dist"),PORT=47831;
const types={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".woff2":"font/woff2"};
const server=http.createServer((q,r)=>{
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
  s.webRequest.onHeadersReceived({urls:["https://everyayah.com/*"]},(d,cb)=>cb({responseHeaders:{...d.responseHeaders,"Access-Control-Allow-Origin":[own]}}));
  server.on("error",e=>{dialog.showErrorBox("Quran Sunao",e.message);app.quit();});
  server.listen(PORT,"127.0.0.1",()=>{
    const w=new BrowserWindow({width:1000,height:900,autoHideMenuBar:true,backgroundColor:"#0f3b32"});
    w.loadURL(own);
  });
});
app.on("window-all-closed",()=>app.quit());
