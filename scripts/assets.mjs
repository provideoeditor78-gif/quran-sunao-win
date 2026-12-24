import {mkdir,writeFile} from "node:fs/promises";
import {dirname} from "node:path";
const base="https://tilawa.dev/v3/";
const m=await (await fetch(base+"manifest.json")).json();
for(const f of m.files.filter(f=>/lite|reference\/ref-v3|runtime\/ort\/1\.30\.0/.test(f.path))){
  const r=await fetch(base+f.path); if(!r.ok) throw new Error(f.path);
  const out="public/tilawa/"+f.path; await mkdir(dirname(out),{recursive:true});
  await writeFile(out,Buffer.from(await r.arrayBuffer()));
}
