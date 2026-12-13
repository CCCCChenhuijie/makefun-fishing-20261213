// Local checks only. Node 22.18+. No network or credential access.
import { createHash } from 'node:crypto';
import { readFileSync as read, readdirSync as ls, lstatSync as stat, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const root = resolve(process.argv[2] ?? '.');
const sha = data => createHash('sha256').update(data).digest('hex');
const file = name => read(join(root,name));
for (const [name,key] of Object.entries({
 'vendor/makefun-game.ts':'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129',
 'main.ts':'a49a31dd51632fd11417659de17355afb52473c166ec58c2e3d4ce955aadf14e'
})) assert.equal(sha(file(name)),key,'Local template integrity check: '+name);
function size(b) {
 if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return [b.readUInt32BE(16),b.readUInt32BE(20)];
 assert.equal(b.readUInt16BE(0),0xffd8,'Not JPEG or PNG');
 for(let i=2;i<b.length-8;){
  assert.equal(b[i++],255);
  while(b[i]===255)i++;
  let marker=b[i++];
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
  const n=b.readUInt16BE(i);assert(n>=2);i+=n;
 }
 throw Error('No JPEG dimensions');
}
function tree(base,name,files={}) {
 const p=join(base,name);
 const s=stat(p);
 assert(!s.isSymbolicLink(),name+' is a symlink');
 if(s.isDirectory())for(const child of ls(p).sort()){
  assert(!child.startsWith('.'),'Remove hidden files: '+child);tree(base,join(name,child),files);
 } else {assert(s.isFile());files[name]=sha(read(p));}
 return files;
}
let files=tree(root,'game');tree(root,'screenshots',files);
let shots=ls(join(root,'screenshots')).sort();
assert(shots.length===3||shots.length===4,'Need 3 or 4 real screenshots');
for(const s of shots){
 const b=file(join('screenshots',s));
 assert(/\.(jpe?g|png)$/i.test(s)&&b.length<=262144,s);
 const [w,h]=size(b);
 assert(Math.max(w,h)<=1280&&Math.min(w,h)>=480,s+' screenshot size');
 console.log(s,w,h,b.length,'bytes');
}
assert.equal(new Set(shots.map(s=>sha(file(join('screenshots',s))))).size,shots.length,'Duplicate screenshots');
let previous;
for(let run=0;run<2;run++){
 const out=mkdtempSync(join(tmpdir(),'dossier-'));
 try {
  execFileSync(process.execPath,[join(root,'main.ts')],{cwd:root,env:{MAKEFUN_OUTPUT_DIR:out},stdio:'inherit'});
  const b=read(join(out,'dossier.json')),d=JSON.parse(b);
  assert.equal(d.schema,'makefun/dossier/v1');assert.equal(d.cover,0);assert.equal(d.images.length,shots.length);
  assert(b.length<=1572864&&Buffer.byteLength(d.text)<=163840);
  const built=tree(out,'game');tree(out,'screenshots',built);assert.deepEqual(built,files);
  if(previous)assert.equal(previous,sha(b),'Dossier changed between runs');
  previous=sha(b);
  if(!run)console.log({dossierBytes:b.length,sha256:previous,textBytes:Buffer.byteLength(d.text),sourceTruncated:d.text.includes('[Cut at '),gameBytes:Object.keys(files).filter(n=>n.startsWith('game')).reduce((acc,n)=>acc+stat(join(root,n)).size,0)});
 } finally {rmSync(out,{recursive:true,force:true});}
}
console.log('PASS: two matching local builds. NOT an entry check. No transcript bundle or proof of eligibility. Browser play and screenshot authenticity require manual review.');
