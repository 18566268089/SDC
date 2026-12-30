// Local-only PostgreSQL tests using @electric-sql/pglite via NODE_PATH.
// No remote client, credentials or live migration runner is involved.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite(),owner=randomUUID(),other=randomUUID();
const apply=name=>db.exec(readFileSync(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8'));
const migration='202612290003_sdc_beta_heart';
const act=id=>db.query("select set_config('test.actor',$1,false)",[id]);
const read=async(table='sdc_beta_saves')=>{
 assert.ok(['sdc_beta_saves','sdc_saves'].includes(table));
 return (await db.query('select revision::int,request_id,payload from public.'+table)).rows
};
const send=async(fn,revision,payload,id=randomUUID())=>{
 assert.match(fn,/^sdc_(commit|beta_(commit(_v3[013])?|store))$/);
 const query='select revision::int,updated_at from public.'+fn+'($1,$2,$3)';
 return (await db.query(query,[revision,id,typeof payload==='string'?payload:JSON.stringify(payload)])).rows
};
const rpc='sdc_beta_commit_v33',v31rpc='sdc_beta_commit_v31',v30rpc='sdc_beta_commit_v30',old='sdc_beta_commit';
const base={game:'ember-watch',channel:'beta',version:29,hero:{bag:[]},vault:{items:[]}};
const v30={...base,version:30,economyVersion:1};
const v31={...v30,version:31,exProfile:{priest:[],returned:[]}};
const key='exUltimateCurio',fresh={v:1,legacy:false,firstDay:'2028-02-29',firstZone:0,returnTrips:1,lastTripId:4};
const prior={v:1,legacy:true,firstDay:null,firstZone:null,returnTrips:0,lastTripId:null};
const v33={...v31,version:33,exProfile:{...v31.exProfile,returned:[key],emberHeart:fresh,last:{id:4}}};
const record=patch=>({...v33,exProfile:{...v33.exProfile,emberHeart:{...fresh,...patch}}});
let denied=0;
async function reject(operation,pattern){
 await assert.rejects(operation,pattern);denied++
}
try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values('${owner}'),('${other}');
 create function auth.uid() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;`);
 await act(owner);
 await apply('202612240001_sdc_saves');
 await apply('202612280001_sdc_beta_saves');
 await apply('202612280002_sdc_beta_economy');
 await apply('202612290001_sdc_beta_recovery');
 await db.exec('set role authenticated');
 assert.equal((await send('sdc_commit',0,{...base,channel:'stable'}))[0].revision,1);
 const stable=await read('sdc_saves');
 for(const [index,[fn,payload]] of [[old,base],[v30rpc,v30],[v31rpc,v31]].entries()){
  assert.equal((await send(fn,index,payload))[0].revision,index+1)
 }
 const before=await read();
 await reject(send(old,3,v33),/unsupported economy version/);
 await db.exec('reset role');
 if(process.argv.includes('--gold-first'))await apply('202612290002_sdc_beta_gold');
 await apply(migration);
 await apply(migration);
 await db.exec('set role authenticated');
 assert.deepEqual(await read(),before);
 assert.equal((await send(v31rpc,3,v31))[0].revision,4);
 await reject(send(v30rpc,4,v30),/beta save downgrade/);
 await reject(send(v31rpc,4,{...v31,exProfile:{}}),/invalid beta recovery/);

 const id=randomUUID(),ack=await send(rpc,4,v33,id);
 assert.equal(ack[0].revision,5);
 assert.deepEqual(await send(rpc,4,v33,id),ack);
 assert.deepEqual(await send(rpc,4,record({firstZone:1}),id),[]);
 assert.deepEqual(await send(rpc,4,v33),[]);
 const saved=await read();
 assert.deepEqual(saved,[{revision:5,request_id:id,payload:JSON.stringify(v33)}]);
 for(const [fn,row] of [[old,base],[old,v31],[v30rpc,v30],[v31rpc,v31]]){
  await reject(send(fn,5,row),/beta save downgrade/)
 }
 await reject(send(old,5,v33),/unsupported economy version/);
 await reject(send(old,5,{...v31,version:32}),/unsupported economy version/);
 await reject(send(v31rpc,5,v33),/invalid beta version/);
 await reject(send('sdc_beta_store',5,v33),/permission denied/);
 await reject(db.query('update public.sdc_beta_saves set payload=$1',[JSON.stringify(v31)]),/permission denied/);
 const bad=(row,pattern=/invalid beta heart/)=>reject(send(rpc,5,row),pattern);
 for(const version of [31,32,'33',34])await bad({...v33,version},/invalid beta version/);
 await bad({...v33,channel:'stable'},/invalid save format/);
 await bad({...v33,economyVersion:0});
 await bad({...v33,note:'月'.repeat(1066667)},/invalid beta version/);
 for(const fields of [{priest:null},{returned:null},{returned:[]},{returned:[key,key]},{returned:{[key]:1}},
    {emberHeart:undefined},{emberHeart:null},{last:null},{last:{id:3}},{last:{id:'4'}}]){
  await bad({...v33,exProfile:{...v33.exProfile,...fields}})
 }
 for(const patch of [{v:0},{legacy:0},{firstDay:null},{firstDay:'2026-02-29'},{firstDay:'29-12-2026'},
    {firstZone:'0'},{firstZone:9},{firstZone:1.5},{firstZone:undefined},{firstZone:-1},{returnTrips:0},
    {returnTrips:-1},{returnTrips:1.5},{returnTrips:'1'},{returnTrips:5},{lastTripId:0},{lastTripId:null},
    {lastTripId:1.5},{lastTripId:5},{...prior,lastTripId:1},{...prior,firstZone:0},{...prior,firstDay:fresh.firstDay}]){
  await bad(record(patch))
 }
 await db.exec('set role anon');
 await bad(v33,/permission denied/);
 await db.exec('set role authenticated');
 await act(other);
 assert.deepEqual(await read(),[]);
 assert.deepEqual(await send(rpc,5,v33),[]);
 await reject(send(rpc,0,record({v:2})),/invalid beta heart/);
 const legacy=record(prior);
 delete legacy.exProfile.last;
 const createId=randomUUID(),created=await send(rpc,0,legacy,createId);
 assert.equal(created[0].revision,1);
 assert.deepEqual(await send(rpc,0,legacy,createId),created);
 assert.equal((await send(rpc,1,record({...prior,returnTrips:1,lastTripId:3})))[0].revision,2);
 await act(owner);
 assert.deepEqual(await read(),saved);
 assert.equal((await send(rpc,5,record({firstZone:null,returnTrips:2})))[0].revision,6);
 assert.deepEqual(await read('sdc_saves'),stable);
 console.log('M7 PGlite passed: v29 → v30 → v31 → v33, migration twice, retry/owner/conflict, legacy, stable unchanged, rejected cases:',denied)
}finally{
 await db.close()
}
