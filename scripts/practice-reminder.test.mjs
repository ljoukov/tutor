import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { generateVAPIDKeys, generateRequestDetails } from 'web-push';
import { eligibleDelivery, validSubscription } from '../src/lib/focus/push-policy.ts';
import { createReminderStore, isReminderOrigin, reminderDestination } from '../src/lib/server/reminder-store.ts';

const minute = 60_000;
function subscription() {
	const { x, y } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey.export({format: 'jwk'});
	return {
		endpoint: 'https://fcm.googleapis.com/fcm/send/' + randomUUID(),
		keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url'), auth: randomBytes(16).toString('base64url') }
	};
}

test('subscription validation and encrypted request use a trusted Web Push endpoint', () => {
	const sub = subscription();
	assert.deepEqual(validSubscription(sub), sub);
	for (const endpoint of ['http://fcm.googleapis.com/abc', 'https://fcm.googleapis.com.example.com/a', 'https://user@web.push.apple.com/a', 'https://localhost/a', 'https://fcm.googleapis.com:8443/a']) {
		assert.equal(validSubscription({...sub, endpoint}), null);
	}
	assert.equal(validSubscription({...sub, keys:{...sub.keys, auth:'a'}}), null);
	const details = generateRequestDetails(sub, 'practice', {vapidDetails:{...generateVAPIDKeys(), subject:'https://example.org'}, TTL: 420});
	assert.equal(details.headers['Content-Encoding'], 'aes128gcm');
	assert.ok(details.body.length > 80);
	assert.ok(!details.body.includes(Buffer.from('practice')));
});

function fixture(fail) {
	const rows = new Map();
	function doc(path) {
		return {path, async get() { return {data:() => rows.get(path)}; }};
	}
	const db = {
		collection: name => ({doc:id=>doc(name+'/'+id)}),
		runTransaction: task => task({
			get: ref=>ref.get(),
			set: (ref, data, options) => rows.set(ref.path, {...(options?.merge && rows.get(ref.path)), ...data}),
			update: (ref,data)=>rows.set(ref.path,{...rows.get(ref.path),...data}),
			delete: ref=>rows.delete(ref.path)
		})
	};
	let now = Date.UTC(2026, 1, 1, 12);
	const sends = [];
	const store = createReminderStore(() => db, async (_, notice, ttl) => {
		sends.push({notice,ttl});
		if (fail) await fail();
	}, () => now);
	return { store, sends, rows, get now() { return now; }, advance: n => now += n };
}

test('durable job coalesces switches, waits three minutes after the last departure, and expires', async () => {
	const f = fixture(), s = f.store;
	const key = await s.registerReminder('alice', subscription());
	const first = await s.scheduleReminder(key,'alice',randomUUID(),f.now,0);
	await s.finishReminderAdmission(key,first.start,true);
	f.advance(minute);
	await s.cancelReminder(key,'alice',f.now,false);
	assert.equal((await s.scheduleReminder(key,'alice',randomUUID(),f.now-1,0)).start, undefined);
	f.advance(1);
	const id = randomUUID();
	const second = await s.scheduleReminder(key,'alice',id,f.now,0,'/practice/next-ticket');
	assert.equal(second.start, null);
	f.advance(2 * minute);
	assert.equal(await s.deliverReminder(key,first.start),second.due);
	assert.equal(f.sends.length, 0);
	f.advance(minute);
	await s.deliverReminder(key,first.start);
	assert.deepEqual(f.sends,[{notice:{id,expiresAt:f.now+7*minute,path:'/practice/next-ticket',origin:'https://andrew.eviworld.com'}, ttl:30}]);
	await s.deliverReminder(key,first.start);
	assert.equal(f.sends.length,1);
	assert.equal(await s.currentReminder(key,'alice',id), true);
	assert.equal(await s.currentReminder(key,'bob',id), false);
	f.advance(7*minute);
	assert.equal(await s.currentReminder(key,'alice',id),false);
});

test('notifications use their registered site, and older registrations retain Andrew', async () => {
	const andrew = 'https://andrew.eviworld.com';
	const bio = 'https://bio.eviworld.com';
	for (const [origin, other] of [[andrew, bio], [bio, andrew]]) {
		const f = fixture(), s = f.store, sub = subscription();
		const key = await s.registerReminder('alice', sub, origin);
		if (origin === andrew) delete f.rows.get('bioPushDevices/' + key).origin;
		await assert.rejects(s.registerReminder('alice', sub, other), /belongs to another site/);
		const id = randomUUID(), path = '/practice/next-ticket';
		assert.equal((await s.scheduleReminder(key, 'alice', id, f.now, 0, path, other)).supported, false);
		const job = await s.scheduleReminder(key, 'alice', id, f.now, 0, path, origin);
		await s.finishReminderAdmission(key, job.start, true);
		assert.equal(await s.currentReminder(key, 'alice', id, other), false);
		assert.equal(await s.currentReminder(key, 'alice', id, origin), true);
		await s.cancelReminder(key, 'alice', f.now, true, other);
		f.advance(3 * minute);
		await s.deliverReminder(key, job.start);
		assert.equal(f.sends.length, 1);
		const notice = f.sends[0].notice;
		assert.equal(reminderDestination(notice.origin, notice.path), origin + path);
	}
});

test('reminder destinations cannot go to another site', () => {
	const bio = 'https://bio.eviworld.com';
	assert.equal(isReminderOrigin(bio), true);
	for (const origin of [undefined, 'http://bio.eviworld.com', 'https://bio.eviworld.com.evil.test', 'https://andrew-supervisor.eviworld.com']) {
		assert.equal(isReminderOrigin(origin), false);
		assert.equal(reminderDestination(origin, '/text/example'), 'https://andrew.eviworld.com/text/example');
	}
	for (const path of ['https://andrew.eviworld.com/practice/example', '//evil.test', '/practice/..', '/\\evil.test']) {
		assert.equal(reminderDestination(bio, path), bio + '/');
	}
});

test('return, opt-out, account change and long breaks cancel a sleeping job', async () => {
	for (const action of ['return','disable','account','expired']) {
		const f=fixture(), s=f.store, sub=subscription(), key=await s.registerReminder('alice',sub);
		const id=randomUUID(), job=await s.scheduleReminder(key,'alice',id,f.now,0);
		f.advance(minute);
		if (action==='account') await s.registerReminder('bob',sub);
		else if (action!=='expired') await s.cancelReminder(key,'alice',f.now,action==='disable');
		f.advance((action==='expired'?10:3)*minute);
		await s.deliverReminder(key,job.start);
		assert.equal(f.sends.length,0,action);
		assert.equal(Boolean(await s.currentReminder(key,'alice',id)),false,action);
	}
});

test('provider retries retain the same delivery ID and revoked subscriptions are dropped', async () => {
	let remaining = 1;
	const f=fixture(() => { if (remaining-- > 0) throw Object.assign(new Error(),{statusCode:503}); });
	const key=await f.store.registerReminder('alice', subscription()), id=randomUUID();
	const job=await f.store.scheduleReminder(key,'alice',id,f.now,0);
	f.advance(3*minute);
	assert.equal(await f.store.deliverReminder(key,job.start),f.now+30_000);
	f.advance(30_000);
	assert.equal(await f.store.deliverReminder(key,job.start),null);
	assert.deepEqual(f.sends.map(s=>s.notice.id),[id,id]);
	const revoked=fixture(()=> { throw Object.assign(new Error(), {statusCode:410}); });
	const gone=await revoked.store.registerReminder('alice',subscription());
	const task=await revoked.store.scheduleReminder(gone,'alice',randomUUID(),revoked.now,0);
	revoked.advance(3*minute);
	await revoked.store.deliverReminder(gone,task.start);
	assert.equal((await revoked.store.scheduleReminder(gone,'alice',randomUUID(),revoked.now,0)).supported,false);
});

test('cooldown and local-day cap are shared by all devices on an account', async () => {
	const f=fixture(), s=f.store;
	const devices=await Promise.all([s.registerReminder('alice',subscription()),s.registerReminder('alice',subscription())]);
	for (const [index,delay] of [0,5,30,60].entries()) {
		f.advance(delay*minute);
		const job=await s.scheduleReminder(devices[index%2],'alice',randomUUID(),f.now,0);
		f.advance(3*minute);
		await s.deliverReminder(devices[index%2],job.start);
	}
	assert.equal(f.sends.length,2);
	const midnight=Date.UTC(2026,1,1,23);
	assert.equal(eligibleDelivery({id:'id',leftAt:midnight-3*minute,offset:60},[midnight-45*minute,midnight-90*minute],midnight),true);
});

test('remote deliveries are visible immediately, suppress local duplicates, and reopen only the current account’s problem', async () => {
	const script=await readFile(new URL('../src/routes/bio-reminder-worker.js/worker.js',import.meta.url),'utf8');
	const handlers={}, notices=[], opened=[], records=new Map();
	const tab={ id:'tab', type:'window', url:'https://example.org/practice/next-ticket', focused:false, visibilityState:'hidden' };
	let allowed=true, clientExists=true;
	const now=Date.now(), id=randomUUID();
	const globals={
		URL, Response, Date, Promise, fetch:async()=>Response.json({active:allowed}),
		location:new URL('https://example.org/'),
		caches:{open:async()=>({match:async key=>records.get(key)?.clone(),put:async(key,value)=>records.set(key,value)})},
		registration:{showNotification:async(_,opts)=>notices.push(opts)},
		clients:{matchAll:async()=>clientExists?[tab]:[],get:async()=>clientExists?tab:undefined,openWindow:async path=>opened.push(path)},
		addEventListener:(name,fn)=>handlers[name]=fn
	};
	runInNewContext(script,globals);
	records.set('/.bio-current-departure',Response.json({id,path:'/practice/next-ticket'}));
	async function event(kind,fields) {
		let result;
		handlers[kind]({...fields,waitUntil: promise=>result=promise});
		await result;
	}
	const push=()=>event('push',{data:{json:()=>({web_push:8030,id,expiresAt:now+30_000})}});
	const fallback=()=>event('message',{source:tab,ports:[],data:{id,type:'bio:practice-reminder',requestedAt:now}});
	await push(); assert.equal(notices.length,1);
	await fallback(); assert.equal(notices.length,1);
	clientExists=false;
	await event('notificationclick',{notification:{...notices[0],close(){}}});
	assert.deepEqual(opened,['/practice/next-ticket']);
	allowed=false;
	await event('notificationclick',{notification:{...notices[0],close(){}}});
	assert.deepEqual(opened,['/practice/next-ticket','/']);
	// Even without a network connection every accepted push presents a tagged notification.
	globals.fetch=async()=>{throw new Error('offline');};
	await push();
	assert.equal(notices.length,2);
	assert.equal(notices[0].tag,notices[1].tag);
	assert.equal(notices[1].renotify,false);
});

test('Firestore serialises redelivery, account limits and a late return across devices', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.',
	timeout: 60_000
}, async (t) => {
	assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	const { Firestore } = await import('@google-cloud/firestore');
	const db = new Firestore({projectId:'demo-bio-threads',databaseId:'tutor'});
	t.after(() => db.terminate());
	let now = Date.now();
	const sends = [];
	const s = createReminderStore(()=>db, async (_,payload)=>sends.push(payload), ()=>now);
	const account = 'reminder-' + randomUUID();
	const sites = ['https://andrew.eviworld.com', 'https://bio.eviworld.com'];
	const keys = await Promise.all(sites.map(origin=>s.registerReminder(account,subscription(),origin)));
	const ids = keys.map(()=>randomUUID());
	const jobs = await Promise.all(keys.map((key,i)=>s.scheduleReminder(key,account,ids[i],now,0,'/',sites[i])));
	await Promise.all(jobs.map((job,i)=>s.finishReminderAdmission(keys[i],job.start,true)));
	now += 3*minute;
	await Promise.all(jobs.map((job,i)=>s.deliverReminder(keys[i],job.start)));
	assert.equal(sends.length,1);
	const i = ids.indexOf(sends[0].id);
	assert.equal(sends[0].origin,sites[i]);
	assert.equal(await s.currentReminder(keys[i],account,ids[i],sites[i]),true);
	assert.equal(await s.currentReminder(keys[i],account,ids[i],sites[1-i]),false);
	await s.cancelReminder(keys[i],account,now,false,sites[i]);
	assert.equal(await s.currentReminder(keys[i],account,ids[i],sites[i]),false);
	now += minute;
	const delayed = await s.scheduleReminder(keys[i],account,randomUUID(),now-2*minute,0,'/',sites[i]);
	assert.equal(delayed.start,undefined);
});

test('the Enable tap starts PushManager.subscribe before yielding user activation', async t => {
	const { prepareReminders, requestReminders, connectReminders } = await import('../src/lib/focus/notifications.ts');
	let calls=0;
	let permissionState = 'granted';
	const subscribed={toJSON:()=>subscription()};
	const manager={subscribe:async()=>{
		calls++;
		if (permissionState !== 'granted') throw new DOMException('Permission choice dismissed or blocked', 'NotAllowedError');
		return subscribed;
	},getSubscription:async()=>subscribed};
	const worker={active:{},pushManager:manager};
	const replacements={
		window:{isSecureContext:true,matchMedia:()=>({matches:true})},
		document:{querySelector:()=>({})},
		Notification:{get permission(){return permissionState;},requestPermission:()=>{throw new Error('duplicate prompt');}},
		ServiceWorkerRegistration:class {showNotification(){}},
		navigator:{userAgent:'iPhone OS 17_1',serviceWorker:{register:async()=>worker}},
		fetch:async(_url,options)=>Response.json(options?.method==='POST'?{supported:true}:{publicKey:generateVAPIDKeys().publicKey})
	};
	for (const [name,value] of Object.entries(replacements)) {
		const descriptor=Object.getOwnPropertyDescriptor(globalThis,name);
		Object.defineProperty(globalThis,name,{value,configurable:true});
		t.after(()=>descriptor?Object.defineProperty(globalThis,name,descriptor):delete globalThis[name]);
	}
	await prepareReminders();
	assert.equal(calls,0);
	const permission=requestReminders();
	assert.equal(calls,1);
	assert.equal(await permission,'granted');
	assert.equal(await connectReminders('account',()=>true),true);
	assert.equal(calls,1);
	permissionState = 'denied';
	assert.equal(await requestReminders(),'denied');
	permissionState = 'default';
	assert.equal(await requestReminders(),'default');
});

test('a delayed disable leaves the shared browser subscription alone after the setting changes', async (t) => {
	const { disconnectReminders } = await import('../src/lib/focus/notifications.ts');
	const pending = Promise.withResolvers();
	const received = [];
	let unsubscribed = 0;
	let disabled = true;
	const worker = { pushManager: { getSubscription: async () => ({ unsubscribe: async () => { unsubscribed++; } }) } };
	const replacements = {
		location: { pathname: '/progress' },
		navigator: { serviceWorker: { getRegistration: async () => worker } },
		fetch: async (_url, options) => {
			received.push([options.headers['x-bio-account'], JSON.parse(options.body).action]);
			await pending.promise;
			return Response.json({ supported: true });
		}
	};
	for (const [name, value] of Object.entries(replacements)) {
		const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
		Object.defineProperty(globalThis, name, { value, configurable: true });
		t.after(() => descriptor ? Object.defineProperty(globalThis, name, descriptor) : delete globalThis[name]);
	}
	const first = disconnectReminders('previous-account', () => disabled);
	disabled = false;
	pending.resolve();
	await first;
	assert.deepEqual(received, [['previous-account', 'disable']]);
	assert.equal(unsubscribed, 0);
	await disconnectReminders('current-account', () => true);
	assert.equal(unsubscribed, 1);
});
