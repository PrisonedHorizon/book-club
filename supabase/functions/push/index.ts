// Bookmeet phone alerts. Called by a database trigger when something happens; sends Web Push to the right people.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails("mailto:romanpedersen@gmail.com", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
const SITE = "https://prisonedhorizon.github.io/book-club/";

type Msg = { to: string[]; title: string; body: string; url: string; tag: string; kind?: string };

async function getDoc(path: string) {
  const { data } = await sb.from("docs").select("data").eq("path", path).maybeSingle();
  return (data?.data ?? null) as Record<string, any> | null;
}
async function members(club: string) {
  const { data } = await sb.from("docs").select("id,data").eq("parent", `clubs/${club}/members`);
  return (data ?? []).filter((m: any) => m.data?.status === "member").map((m: any) => m.id as string);
}
async function names(ids: string[]) {
  const out: Record<string, string> = {};
  if (!ids.length) return out;
  const { data } = await sb.from("profiles").select("id,name").in("id", ids);
  for (const p of data ?? []) out[p.id] = p.name;
  return out;
}
async function blockersOf(uid: string) {
  const { data } = await sb.from("docs").select("parent").eq("id", uid).like("parent", "data/blocks/%");
  return new Set((data ?? []).map((r: any) => String(r.parent).split("/")[2]));
}
async function admins() {
  const { data } = await sb.from("admins").select("user_id");
  return (data ?? []).map((r: any) => r.user_id as string);
}
const first = (n?: string) => (n || "").trim().split(/\s+/)[0] || "";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const when = (t: number) =>
  new Date(t).toLocaleString("en-CA", { timeZone: "America/Edmonton", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function buildMessages(type: string, path: string, d: any, od: any): Promise<Msg[]> {
  const seg = path.split("/");
  const msgs: Msg[] = [];
  if (seg[0] === "clubs") {
    const cid = seg[1];
    const club = await getDoc(`clubs/${cid}`);
    const cname = club?.name || "your club";
    if (seg.length === 4 && seg[2] === "chat" && type === "INSERT") {
      const by = d.by;
      const blockers = await blockersOf(by);
      const ms = (await members(cid)).filter((x) => x !== by && !blockers.has(x));
      const nm = await names([by, ...ms]);
      const text = String(d.text || "");
      const mentioned = ms.filter((m) => {
        const f = first(nm[m]);
        return f && new RegExp("@" + esc(f) + "(?![a-z])", "i").test(text);
      });
      const who = nm[by] || "Someone";
      if (mentioned.length) msgs.push({ to: mentioned, title: `${who} mentioned you`, body: text.slice(0, 160), url: "?go=chat", tag: "chat-" + cid, kind: "mention" });
      const rest = ms.filter((m) => !mentioned.includes(m));
      if (rest.length) msgs.push({ to: rest, title: `${who} in ${cname}`, body: text.slice(0, 160), url: "?go=chat", tag: "chat-" + cid, kind: "chat" });
    } else if (seg.length === 4 && seg[2] === "prompts" && type === "INSERT") {
      const ms = (await members(cid)).filter((x) => x !== d.by);
      if (ms.length) msgs.push({ to: ms, title: `New prompt in ${cname}`, body: String(d.text || "").slice(0, 160), url: "?go=prompts", tag: "prompt-" + seg[3], kind: "prompts" });
    } else if (seg.length === 4 && seg[2] === "members") {
      const uid = seg[3];
      const host = club?.hostId;
      const nm = await names([uid]);
      if (d.status === "pending" && od?.status !== "pending" && host && host !== uid)
        msgs.push({ to: [host], title: "Someone wants to join", body: `${nm[uid] || "Someone"} asked to join ${cname}. Tap to let them in.`, url: "?go=club", tag: "join-" + uid, kind: "requests" });
      else if (d.status === "member" && od?.status === "pending")
        msgs.push({ to: [uid], title: "You're in!", body: `Welcome to ${cname}.`, url: "?go=club", tag: "in-" + cid, kind: "club" });
      else if (d.status === "member" && type === "INSERT" && host && host !== uid)
        msgs.push({ to: [host], title: "New member", body: `${nm[uid] || "Someone"} joined ${cname}.`, url: "?go=club", tag: "join-" + uid, kind: "requests" });
    } else if (seg.length === 2 && type === "UPDATE") {
      const ms = await members(cid);
      const others = ms.filter((x) => x !== d.hostId);
      const autoClosed = !!od?.voteEnds && !d.voteEnds;
      if (d.book?.title && d.book.title !== od?.book?.title)
        msgs.push({ to: autoClosed ? ms : others, title: `New book: ${d.book.title}`, body: `${cname} is reading ${d.book.title}${d.book.author ? " by " + d.book.author : ""}. Happy reading!`, url: "?go=club", tag: "book-" + cid, kind: "club" });
      if (d.meetup?.id && d.meetup.id !== od?.meetup?.id)
        msgs.push({ to: others, title: "Meetup planned", body: [d.meetup.when, d.meetup.place].filter(Boolean).join(" at ") || "Check the club page for details.", url: "?go=club", tag: "meet-" + cid, kind: "club" });
      if (d.voteEnds && d.voteEnds !== od?.voteEnds)
        msgs.push({ to: others, title: "Vote on the next book", body: `Voting in ${cname} closes ${when(+d.voteEnds)}.`, url: "?go=vote", tag: "vote-" + cid, kind: "club" });
    }
  } else if (seg[0] === "reports" && type === "INSERT") {
    const nm = await names([d.by, d.user].filter(Boolean));
    if (d.reason === "Contact") msgs.push({ to: await admins(), title: `Message from ${nm[d.by] || "a member"}`, body: String(d.text || "").slice(0, 160), url: "?go=reports", tag: "contact-" + seg[1] });
    else msgs.push({ to: await admins(), title: "New report", body: `${nm[d.by] || "Someone"} reported ${d.user ? (nm[d.user] || "a member") + "’s" : "a"} post (${d.reason || "no reason"}). Tap to review.`, url: "?go=reports", tag: "report-" + seg[1] });
  } else if (seg[0] === "shares" && type === "INSERT") {
    const nm = await names([d.from]);
    msgs.push({ to: [d.to], title: `${nm[d.from] || "Someone"} shared a book`, body: `${d.title}${d.note ? ": “" + d.note + "”" : ""}`, url: "?go=friends", tag: "share-" + seg[1], kind: "friends" });
  } else if (seg[0] === "loans") {
    const nm = await names([d.owner, d.borrower]);
    if (type === "INSERT" && d.status === "asked")
      msgs.push({ to: [d.owner], title: "Borrow request", body: `${nm[d.borrower] || "Someone"} would like to borrow ${d.title}.`, url: "?go=shelves", tag: "loan-" + seg[1], kind: "friends" });
    else if (d.status === "lent" && od?.status !== "lent")
      msgs.push({ to: [d.borrower], title: "Book on its way", body: `${nm[d.owner] || "Someone"} is lending you ${d.title}.`, url: "?go=shelves", tag: "loan-" + seg[1], kind: "friends" });
  }
  return msgs;
}

// Each person's alert choices (Settings → Phone alerts), stored privately at data/users/<id>/prefs/alerts.
async function prefsOf(ids: string[]) {
  const out: Record<string, any> = {};
  if (!ids.length) return out;
  const { data, error } = await sb.from("docs").select("path,data").in("path", ids.map((id) => `data/users/${id}/prefs/alerts`));
  if (error) console.error("prefs lookup failed", error.message);
  for (const r of data ?? []) out[String(r.path).split("/")[2]] = r.data || {};
  return out;
}
function wants(p: any, kind?: string) {
  if (!kind || !p) return true;
  if (kind === "chat") return (p.chat ?? "all") === "all";
  if (kind === "mention") return (p.chat ?? "all") !== "off";
  if (["prompts", "club", "requests", "friends"].includes(kind)) return p[kind] !== false;
  return true;
}

async function send(msgs: Msg[]) {
  let sent = 0, failed = 0, muted = 0;
  const prefs = await prefsOf([...new Set(msgs.flatMap((m) => m.to))].filter(Boolean));
  for (const m of msgs) {
    const all = [...new Set(m.to)].filter(Boolean);
    const to = all.filter((id) => wants(prefs[id], m.kind));
    muted += all.length - to.length;
    if (!to.length) continue;
    const { data: subs } = await sb.from("push_subs").select("endpoint,sub").in("user_id", to);
    await Promise.all((subs ?? []).map(async (s: any) => {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ title: m.title, body: m.body, url: SITE + m.url, tag: m.tag }), { TTL: 86400 });
        sent++;
      } catch (e: any) {
        failed++;
        if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
        else console.error("push failed", e?.statusCode, e?.body || String(e));
      }
    }));
  }
  return { sent, failed, muted };
}

Deno.serve(async (req) => {
  if (req.headers.get("x-push-secret") !== Deno.env.get("PUSH_SECRET")) return new Response("forbidden", { status: 403 });
  const body = await req.json();
  if (body.test) {
    // Self-test: send a test alert to one person, or try a fake subscription to check signing/encryption.
    if (body.fakeSub) {
      try { await webpush.sendNotification(body.fakeSub, "{}", { TTL: 60 }); return Response.json({ ok: true, note: "accepted" }); }
      catch (e: any) { return Response.json({ ok: false, statusCode: e?.statusCode ?? null, message: String(e?.message || e).slice(0, 300) }); }
    }
    const r = await send([{ to: [body.to], title: "Bookmeet alerts are on", body: "This is what an alert looks like.", url: "?go=club", tag: "test" }]);
    return Response.json(r);
  }
  const { type, record, old_record } = body;
  if (!record?.path) return Response.json({ skipped: true });
  const msgs = await buildMessages(type, record.path, record.data || {}, old_record?.data || null);
  const r = await send(msgs);
  return Response.json({ messages: msgs.length, ...r });
});
