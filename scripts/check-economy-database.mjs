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
 create function auth.uid() returns uuid language sql as 'select id from auth.users limit 1';`);
 for(const f of ['202612280001_sdc_beta_saves','202612280002_sdc_beta_economy','202612280002_sdc_beta_economy'])
  await db.exec(readFileSync('supabase/migrations/'+f+'.sql','utf8'));
 await db.exec('set role authenticated');
 const data={game:'ember-watch',channel:'beta',hero:{bag:[]},vault:{items:[]}};
 const legacy={...data,version:29},oldRun={...data,version:30,economyVersion:0},modern={...oldRun,economyVersion:1};
 const put=async (versioned,rev,id,body)=>(await db.query('select revision from public.sdc_beta_commit'+(versioned?'_v30':'')+'($1,$2,$3)',[rev,'10000000-0000-0000-0000-00000000000'+id,JSON.stringify(body)])).rows.map(r=>Number(r.revision));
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
}finally{await db.close()}
