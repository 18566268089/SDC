// Optional local-only PostgreSQL check: supply @electric-sql/pglite via NODE_PATH.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
try{
 await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values('00000000-0000-0000-0000-000000000001');
 create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;`);
 for(const f of ['202612280001_sdc_beta_saves','202612280002_sdc_beta_economy','202612280002_sdc_beta_economy'])
  await db.exec(readFileSync('supabase/migrations/'+f+'.sql','utf8'));
 await db.exec('set role authenticated');
 const data={game:'ember-watch',channel:'beta',hero:{bag:[]},vault:{items:[]}};
 const legacy={...data,version:29},oldRun={...data,version:30,economyVersion:0},modern={...oldRun,economyVersion:1};
 const put=async (versioned,rev,id,body)=>(await db.query('select revision from public.sdc_beta_commit'+(versioned===31?'_v31':versioned?'_v30':'')+'($1,$2,$3)',[rev,'10000000-0000-0000-0000-'+String(id).padStart(12,'0'),JSON.stringify(body)])).rows.map(r=>Number(r.revision));
 assert.deepEqual(await put(false,0,1,legacy),[1]);
 assert.deepEqual(await put(true,1,2,oldRun),[2]);
 assert.deepEqual(await put(true,2,3,modern),[3]);
 assert.deepEqual(await put(true,2,3,modern),[3]);
 assert.deepEqual(await put(false,2,4,legacy),[]);
 for(const bad of [legacy,oldRun])await assert.rejects(put(false,3,5,bad),/downgrade/);
 for(const bad of [null,'1',2,undefined])await assert.rejects(put(true,3,6,{...modern,economyVersion:bad}),/invalid economy/);
 await assert.rejects(put(true,3,7,{...modern,channel:'stable'}),/format/);
 assert.deepEqual(await put(true,3,8,modern),[4]);
 console.log('PostgreSQL beta migration, idempotent retry, stale revision, channel and old-client downgrade guard passed');
 // Install over an existing v30 balance. Keep the old RPCs and their rows.
 const held={...modern,version:31,exProfile:{priest:[{tripId:2,item:{id:22},fee:17228}]}};
 await assert.rejects(put(31,4,9,held),/does not exist/);
 await db.exec('reset role');
 const migration=readFileSync('supabase/migrations/202612290001_sdc_beta_recovery.sql','utf8');
 await db.exec(migration);
 await db.exec(migration);
 await db.exec('set role anon');
 await assert.rejects(put(31,4,9,held),/permission denied/);
 await db.exec('set role authenticated');
 assert.deepEqual(await put(31,3,9,held),[]);
 for(const bad of [legacy,modern])await assert.rejects(put(31,4,9,bad),/invalid beta version/);
 for(const patch of [{economyVersion:0},{economyVersion:'1'},{exProfile:{}},{exProfile:{priest:null}}]){
  await assert.rejects(put(31,4,9,{...held,...patch}),/invalid beta recovery/);
 }
 await assert.rejects(put(31,4,9,{...held,channel:'stable'}),/format/);
 assert.deepEqual(await put(31,4,9,held),[5]);
 assert.deepEqual(await put(31,4,9,held),[5]);
 assert.deepEqual(await put(true,4,10,modern),[]);
 for(const bad of [legacy,oldRun,modern])await assert.rejects(put(false,5,10,bad),/beta save downgrade/);
 for(const bad of [oldRun,modern])await assert.rejects(put(true,5,10,bad),/beta save downgrade/);
 await assert.rejects(put(false,5,10,{...held,version:32}),/unsupported economy version/);
 const row=(await db.query('select revision,payload from public.sdc_beta_saves')).rows[0];
 assert.equal(Number(row.revision),5);
 assert.equal(row.payload,JSON.stringify(held));
 assert.deepEqual(await put(31,5,11,{...held,exProfile:{priest:[]}}),[6]);
 console.log('PostgreSQL v31: migration replay, missing RPC, anon, malformed, stale and downgrade cases passed. Held item #22 preserved at revision 5 and redeemed at 6.');
}finally{await db.close()}
