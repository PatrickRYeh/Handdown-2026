// Phase 5 acceptance verification against the live project:
//  - one conversation per (listing, buyer, seller) — duplicate insert rejected
//  - participants can message; forging sender_uid is blocked (RLS)
//  - recipient can mark read; sender cannot mark their own read (RLS)
//  - REALTIME: a message inserted by one user reaches the other user's live
//    subscription without any refresh
// Cleans up via the admin client. Usage: node scripts/test-chats.mjs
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

// A listing of jamie's for sam to inquire about.
const { data: listing } = await sam
  .from('listings')
  .select('id')
  .eq('offering_uid', jamieUid)
  .eq('status', 'active')
  .limit(1)
  .single();

// 1) Create conversation (sam = buyer).
const { data: convo, error: convoErr } = await sam
  .from('conversations')
  .insert({ listing_id: listing.id, buyer_uid: samUid, seller_uid: jamieUid })
  .select('id')
  .single();
check('buyer can create conversation', !convoErr, convoErr?.message);
const convoId = convo.id;

// 2) Idempotency backstop: duplicate insert is rejected by the unique index.
const { error: dupErr } = await sam
  .from('conversations')
  .insert({ listing_id: listing.id, buyer_uid: samUid, seller_uid: jamieUid });
check('duplicate conversation rejected (unique index)', !!dupErr, dupErr ? 'unique violation as expected' : 'DUPLICATE CREATED');

// 3) Sam sends; jamie can read.
const { data: msg1, error: sendErr } = await sam
  .from('messages')
  .insert({ conversation_id: convoId, sender_uid: samUid, content: 'Still selling? I’m interested :)' })
  .select('*')
  .single();
check('participant can send message', !sendErr, sendErr?.message);
const { data: jamieSees } = await jamie.from('messages').select('id').eq('conversation_id', convoId);
check('other participant can read messages', (jamieSees ?? []).length === 1);

// 4) RLS: jamie cannot forge a message as sam.
const { error: forgeErr } = await jamie
  .from('messages')
  .insert({ conversation_id: convoId, sender_uid: samUid, content: 'forged' });
check('RLS blocks forging sender_uid', !!forgeErr);

// 5) Recipient (jamie) marks read; sender (sam) cannot mark own message read.
const { data: samSelfRead } = await sam
  .from('messages')
  .update({ read_at: new Date().toISOString() })
  .eq('id', msg1.id)
  .select('id');
check('sender cannot mark own message read', (samSelfRead ?? []).length === 0);
const { data: jamieRead, error: readErr } = await jamie
  .from('messages')
  .update({ read_at: new Date().toISOString() })
  .eq('conversation_id', convoId)
  .neq('sender_uid', jamieUid)
  .is('read_at', null)
  .select('id');
check('recipient can mark messages read', !readErr && (jamieRead ?? []).length === 1, readErr?.message);

// 6) Unread-count query shape used by the conversations list.
const { data: unread } = await jamie
  .from('messages')
  .select('conversation_id')
  .is('read_at', null)
  .neq('sender_uid', jamieUid);
check('unread-count query works (now zero)', (unread ?? []).filter((m) => m.conversation_id === convoId).length === 0);

// 7) REALTIME round-trip: jamie subscribes, sam sends, event must arrive.
// Same pattern as the app (lib/supabase/client.ts createRealtimeClient): the
// socket must carry the user JWT or RLS silently drops every event.
//
// Two separate budgets on purpose. A cold websocket handshake can take tens of
// seconds on a slow link, and folding that into the delivery budget produced a
// flaky failure that looked like broken Realtime when the subscription simply
// had not finished connecting yet. So: wait generously for SUBSCRIBED, then
// hold delivery to a tight budget, and report which of the two actually failed.
const CONNECT_BUDGET_MS = 60_000;
const DELIVERY_BUDGET_MS = 10_000;

await jamie.realtime.setAuth((await jamie.auth.getSession()).data.session.access_token);

let connected = false;
let deliveryTimer = null;
const outcome = await new Promise((resolve) => {
  const connectTimer = setTimeout(
    () => resolve({ ok: false, why: `never subscribed within ${CONNECT_BUDGET_MS / 1000}s` }),
    CONNECT_BUDGET_MS,
  );

  jamie
    .channel(`test-messages-${convoId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convoId}` },
      (payload) => resolve({ ok: true, message: payload.new }),
    )
    .subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') {
        connected = true;
        clearTimeout(connectTimer);
        deliveryTimer = setTimeout(
          () => resolve({ ok: false, why: `subscribed, but no event in ${DELIVERY_BUDGET_MS / 1000}s` }),
          DELIVERY_BUDGET_MS,
        );
        const { error } = await sam.from('messages').insert({
          conversation_id: convoId,
          sender_uid: samUid,
          content: 'realtime ping',
        });
        if (error) resolve({ ok: false, why: `insert failed: ${error.message}` });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(connectTimer);
        resolve({ ok: false, why: `${status}${err ? `: ${err.message}` : ''}` });
      }
    });
});
if (deliveryTimer) clearTimeout(deliveryTimer);

check(
  'REALTIME: message delivered live to the other participant',
  outcome.ok && outcome.message?.content === 'realtime ping',
  outcome.ok
    ? 'received over websocket'
    : `${outcome.why}${connected ? '' : ' (connection problem, not RLS)'}`,
);

// Cleanup (messages cascade with the conversation).
await admin.from('conversations').delete().eq('id', convoId);
await jamie.removeAllChannels();
console.log('\n(cleaned up test conversation)');

console.log(failures === 0 ? '🎉 Chats verified end to end, including Realtime.' : `⚠️ ${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
