// Verification for migration 0002 (hardening) and 0003 (campus gate).
// Every check here is an ATTEMPT to do the thing the migration is supposed to
// prevent — a policy you have not tried to break is a policy you have not
// tested. Run AFTER pasting both migrations into the Supabase SQL Editor.
//
//   node scripts/test-hardening.mjs
import { adminClient, JAMIE, loadEnv, SAM, signInAs } from './_shared.mjs';

const env = loadEnv();
const admin = adminClient(env);
const { client: jamie, uid: jamieUid } = await signInAs(env, JAMIE);
const { client: sam, uid: samUid } = await signInAs(env, SAM);

let failures = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

// ── S2: profiles.email is unreadable ────────────────────────────────────────
console.log('\nS2 — profile email privacy');

const { error: starErr } = await jamie.from('profiles').select('*').limit(1);
check(
  "select('*') on profiles is rejected",
  !!starErr,
  starErr ? starErr.message.slice(0, 60) : 'STILL ALLOWED — migration 0002 not applied?',
);

const { error: emailErr } = await jamie.from('profiles').select('email').limit(1);
check(
  'reading another user’s email is rejected',
  !!emailErr,
  emailErr ? 'permission denied' : 'STILL ALLOWED',
);

const { data: allowed, error: allowedErr } = await jamie
  .from('profiles')
  .select('uid, full_name, avatar_url, rating')
  .limit(1);
check(
  'the app’s own profile columns still read fine',
  !allowedErr && (allowed ?? []).length > 0,
  allowedErr?.message,
);

const { data: emailWrite } = await jamie
  .from('profiles')
  .update({ email: 'hijack@example.com' })
  .eq('uid', jamieUid)
  .select('uid');
check(
  'writing to your own email column is rejected',
  !emailWrite?.length,
  emailWrite?.length ? 'STILL ALLOWED' : 'blocked',
);

// ── S1: storage writes are scoped to the owner's path ───────────────────────
console.log('\nS1 — storage path ownership');

const ownPath = `${jamieUid}/${crypto.randomUUID()}/0.png`;
const { error: ownErr } = await jamie.storage
  .from('listing-images')
  .upload(ownPath, png, { contentType: 'image/png' });
check('uploading into your own folder works', !ownErr, ownErr?.message);

const { error: intruderErr } = await sam.storage
  .from('listing-images')
  .upload(`${jamieUid}/${crypto.randomUUID()}/0.png`, png, {
    contentType: 'image/png',
  });
check(
  'uploading into someone else’s folder is blocked',
  !!intruderErr,
  intruderErr ? 'denied' : 'STILL ALLOWED — anyone can write to any folder',
);

const { data: deleted } = await sam.storage.from('listing-images').remove([ownPath]);
check(
  'deleting someone else’s photo is blocked',
  !deleted?.length,
  deleted?.length ? 'STILL ALLOWED — anyone can delete any photo' : 'denied',
);

const { error: ownAvatarErr } = await jamie.storage
  .from('avatars')
  .upload(`${jamieUid}.jpg`, png, { contentType: 'image/png', upsert: true });
check('uploading your own avatar works', !ownAvatarErr, ownAvatarErr?.message);

const { error: avatarHijackErr } = await sam.storage
  .from('avatars')
  .upload(`${jamieUid}.jpg`, png, { contentType: 'image/png', upsert: true });
check(
  'overwriting someone else’s avatar is blocked',
  !!avatarHijackErr,
  avatarHijackErr ? 'denied' : 'STILL ALLOWED — avatars are guessable by uid',
);

// ── C9: grouped unread counts RPC ───────────────────────────────────────────
console.log('\nC9 — unread counts + search index');

const { error: rpcErr } = await jamie.rpc('unread_counts');
check(
  'unread_counts() exists and is callable',
  !rpcErr,
  rpcErr ? `${rpcErr.message} — migration 0002 not applied?` : 'ok',
);

const { error: searchErr } = await jamie
  .from('listings')
  .select('id')
  .ilike('title', '%desk%')
  .limit(5);
check('trigram-backed title search still returns', !searchErr, searchErr?.message);

// ── S3: rate limits ─────────────────────────────────────────────────────────
console.log('\nS3 — message rate limit');

const { data: convo } = await admin
  .from('conversations')
  .select('id, buyer_uid, seller_uid')
  .limit(1)
  .maybeSingle();

if (!convo) {
  console.log('⏭  no conversation to test against — skipping');
} else {
  const sender = convo.buyer_uid === jamieUid ? jamie : sam;
  const senderUid = convo.buyer_uid === jamieUid ? jamieUid : samUid;
  const ids = [];
  let limitHit = false;

  // The trigger allows 30 messages per minute; 35 attempts must trip it.
  for (let i = 0; i < 35; i++) {
    const { data, error } = await sender
      .from('messages')
      .insert({
        conversation_id: convo.id,
        sender_uid: senderUid,
        content: `rate-limit probe ${i}`,
      })
      .select('id')
      .maybeSingle();
    if (error) {
      limitHit = error.message.toLowerCase().includes('rate limit');
      break;
    }
    if (data) ids.push(data.id);
  }
  check(
    'a burst of messages is rate limited',
    limitHit,
    limitHit ? `stopped after ${ids.length}` : 'NO LIMIT — migration 0002 not applied?',
  );
  if (ids.length) await admin.from('messages').delete().in('id', ids);
}

// ── 0003: campus gate ───────────────────────────────────────────────────────
console.log('\n0003 — .edu campus gate');

const gateEmail = `probe-${Date.now()}@gmail.com`;
const { error: gateErr } = await admin.auth.admin.createUser({
  email: gateEmail,
  password: 'handdown-probe-123',
  email_confirm: true,
});
check(
  'signup with a non-.edu address is rejected',
  !!gateErr,
  gateErr ? 'blocked at the database' : 'STILL ALLOWED — migration 0003 not applied?',
);
if (!gateErr) {
  const { data: list } = await admin.auth.admin.listUsers();
  const stray = list?.users?.find((u) => u.email === gateEmail);
  if (stray) await admin.auth.admin.deleteUser(stray.id);
}

// ── Cleanup ─────────────────────────────────────────────────────────────────
await admin.storage.from('listing-images').remove([ownPath]);
await admin.storage.from('avatars').remove([`${jamieUid}.jpg`]);

console.log(
  failures === 0
    ? '\n🎉 Hardening verified — every attempted bypass was refused.'
    : `\n⚠️ ${failures} check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
