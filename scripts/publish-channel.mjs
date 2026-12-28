// After git fetch origin, run on beta (default) or main (--stable).
// --init publishes both branches from beta once. --dry-run only reads Git objects.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const read=(args,input)=>execFileSync('git',args,{cwd,input,maxBuffer:128*1024*1024});
const git=(...args)=>read(args).toString().trimEnd();
function check(ok,message){if(!ok)throw Error(message)}

const flags=process.argv.slice(2);
const init=flags.includes('--init'),stable=flags.includes('--stable'),dry=flags.includes('--dry-run');
check(!(stable&&init)&&flags.every(f=>['--stable','--init','--dry-run'].includes(f)),
 'Usage: node scripts/publish-channel.mjs [--stable | --init] [--dry-run]');
const branch=stable?'main':'beta';
check(git('branch','--show-current')===branch,'Switch to '+branch+' before publishing');
check(!git('status','--porcelain','--','docs'),'Commit the release files in docs before publishing');
const refs=new Map(git('for-each-ref','--format=%(refname) %(objectname)','refs/heads','refs/remotes/origin')
 .split(/\r?\n/).map(line=>line.split(' ')));
const remote=name=>refs.get('refs/remotes/origin/'+name);
const pages=remote('gh-pages');
check(init?!pages:pages,init?'origin/gh-pages already exists':'Fetch origin/gh-pages first, or use --init for first deployment');

// A map value is either Git's mode/type/object header or a map of selected children.
function tree(ref,recursive=false){
 const rows=git('ls-tree','-z',...(recursive?['-r']:[]),ref).split('\0').filter(Boolean);
 return new Map(rows.map(row=>{
  const i=row.indexOf('\t');
  return [row.slice(i+1),row.slice(0,i)]
 }))
}
function writeTree(entries){
 let input='';
 for(const [name,value] of entries){
  const header=value instanceof Map?'040000 tree '+writeTree(value):value;
  input+=header+'\t'+name+'\0';
 }
 return read(['mktree','-z'],input).toString().trim()
}

const targets=[];
function release(name){
 const beta=name==='beta',channel=beta?'beta':'stable';
 const sha=refs.get('refs/heads/'+name);
 check(sha,'Missing local '+name);
 if(remote(name))git('merge-base','--is-ancestor',remote(name),sha);
 const files=tree(sha+':docs',true),out=new Map();
 function include(path){
  const header=files.get(path);
  check(/^100644 blob /.test(header),'Missing or non-regular file in '+name+':docs/'+path);
  const parts=path.split('/'),file=parts.pop();
  let dir=out;
  for(const part of parts){
   if(!dir.has(part))dir.set(part,new Map());
   dir=dir.get(part);
  }
  check(!dir.has(file),'Duplicate release path '+path);
  dir.set(file,header);
  return header.split(' ')[2]
 }
 const content=path=>read(['cat-file','blob',include(path)]);
 const manifest=JSON.parse(content('version.json'));
 include('.nojekyll');
 include('supabase-LICENSE.txt');
 const url='https://18566268089.github.io/SDC/'+(beta?'beta/':'');
 check(manifest.channel===channel&&manifest.baseUrl===url,'Wrong channel or baseUrl for '+name);
 check((beta?/^\d+\.\d+\.\d+-beta\.\d+$/:/^\d+\.\d+\.\d+$/).test(manifest.version),'Wrong version format for '+name);
 check(Number.isSafeInteger(manifest.build)&&manifest.build>0,'Invalid build for '+name);
 const previous=init?remote(name):pages;
 if(previous){
  const path=init?'docs/':beta?'beta/':'';
  const old=JSON.parse(git('show',previous+':'+path+'version.json'));
  check(old.channel===channel||(init&&!beta&&old.channel===undefined),'Wrong previous channel for '+name);
  check(Number.isSafeInteger(old.build)&&manifest.build>old.build,
   name+' build must increase from '+old.build+' (got '+manifest.build+')');
 }
 check(Array.isArray(manifest.files),'Invalid files list');
 for(const {path,sha256,size} of manifest.files){
  check(typeof path==='string'&&/^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/.test(path)&&!/^beta(\/|$)/i.test(path),
   'Unsafe or reserved path '+path);
  const data=content(path);
  check(data.length===size&&createHash('sha256').update(data).digest('hex')===sha256,
   'Size or SHA-256 mismatch in '+name+':docs/'+path);
  if(path==='index.html')check(data.toString().match(/<html\b[^>]*\bdata-channel="([^"]+)"/)?.[1]===channel,'Wrong HTML channel');
  if(path==='platform.js'){
   const js=data.toString();
   check(js.match(/^\s*const CHANNEL = '([^']+)';/m)?.[1]===channel,'Wrong platform channel');
   check(js.includes("const RELEASE = { version: '"+manifest.version+"', build: "+manifest.build+" };"),'Wrong platform release');
  }
 }
 check(['index.html','platform.js','cloud.js','config.json'].every(p=>out.has(p)),'Missing runtime files in manifest');
 targets.push(sha+':refs/heads/'+name);
 console.log(name+' '+sha+' -> '+url+' (build '+manifest.build+', '+manifest.files.length+' files)');
 return out
}

const current=pages&&tree(pages);
if(current)check(current.get('beta')?.startsWith('040000 tree '),'Missing beta subtree in origin/gh-pages');
const root=init||stable?release('main'):current;
root.set('beta',stable?current.get('beta'):release('beta'));
if(dry){
 console.log('Dry run complete. No objects written or refs pushed.');
}else{
 const commit=git('commit-tree',writeTree(root),...(pages?['-p',pages]:[]),'-m',
  'Publish '+(init?'stable and beta':stable?'stable':'beta')+' from '+targets.map(t=>t.split(':')[0]).join(' '));
 targets.push(commit+':refs/heads/gh-pages');
 execFileSync('git',['push','--atomic','origin',...targets],{cwd,stdio:'inherit'});
}
