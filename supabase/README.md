# Supabase Setup — Live Reviews + Admin Panel (/admin)

Reviews Supabase par chalte hain. Naye reviews **auto-approve** hote hain, yani
submit hote hi site par live. Admin panel `/admin` par hai — wahan se aap saare
reviews dekh sakte hain aur delete kar sakte hain.

Neeche ke steps **ek baar** karne hain.

## Step 1 — Supabase project banao (free)
1. [supabase.com](https://supabase.com) par sign up (GitHub/Google se)
2. **New Project** → koi bhi naam (e.g. `rabat-hall`), region `South Asia (Mumbai)`
   (ya jo sab qareeb ho), ek strong password bana lein
3. Project banne mein ~2 minute lagte hain

## Step 2 — Database schema run karein
Dashboard mein: **SQL Editor ▸ New query**
- `supabase/schema.sql` ka poora content paste karein
- **Run** karein (upar `Success` aana chahiye)

Yeh 5 cheezein bana deta hai:
- `reviews` table (submit → seedha **approved**)
- `gallery_images` table + `gallery` storage bucket (future gallery panel ke liye)
- table **grants** (`anon` / `authenticated`) — in ke baghair har request
  `401 permission denied for table reviews` deti hai
- **admin policies** — sirf logged-in user saare reviews parh/delete kar sakta hai
- auto-approve default (`alter column status set default 'approved'`)

Agar schema pehle hi run kar chuke hain to `supabase/schema.sql` phir se
poori chala dein — kuch kharab nahi hota (sab `if not exists` /
`drop policy if exists` / `alter` hai).

## Step 3 — Keys copy karein
**Settings ▸ API** par:
- **Project URL** → `https://xxxx.supabase.co`
- **anon public key** → `eyJ...` (yeh site ke liye safe hai, RLS protect karta hai)

## Step 4 — Admin account banao (ek baar)
Dashboard ▸ **Authentication ▸ Users ▸ Add user ▸ Create new user**:
- apna **email** aur ek strong **password** dalein
- **Auto Confirm User** ka option on rakhein (warna login nahi hoga)

Yahi email + password `/admin` par chalega. Naya admin add karna ho to yahin se
doosra user bana dein.

**Zaroori:** Dashboard ▸ Authentication ▸ **Providers ▸ Email** mein
*"Allow new users to sign up"* **off** kar dein. Warna koi bhi anon key se
account bana kar reviews delete kar sakta hai.

## Step 5 — Host par env vars dalein
Site Netlify par ja rahi hai (`netlify.toml` already repo mein hai).
Netlify dashboard ▸ Site ▸ **Site configuration ▸ Environment variables**:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon public key |

Phir **Deploys ▸ Trigger deploy ▸ Clear cache and deploy** (env var build ke
time inject hoti hain, is liye redeploy zaroori hai).

Agar Vercel use karein to: Project ▸ **Settings ▸ Environment Variables** ▸
wahi do naam ▸ **Redeploy**.

Local dev ke liye repo mein `.env.local`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Local admin panel: `http://127.0.0.1:5173/#/admin`

## Step 6 — Admin panel chalana (roz ka kaam)
1. Site par `/#/admin` kholein (live site par `https://aapkadomain.com/#/admin`)
2. Admin email + password se login karein
3. Saare reviews list mein aa jayenge (naam, stars, event, date, text)
4. **Delete** → confirm → review site se hat jayegi
5. **Log out** se session band

Naya review aate hi live ho jata hai — approve karne ki zaroorat nahi. Sirf
galat/spam review delete karna hota hai.

## Step 6b — Host + domain (live)

1. **Host (free)** — [netlify.com](https://netlify.com) par sign up →
   **Add new site ▸ Import an existing project** → GitHub repo chunein
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Environment variables: Step 5 wale dono
   - Pehla deploy `xxxx.netlify.app` par aa jayega
2. **Domain khareedein** — koi bhi registrar (Netlify se bhi seedha khareed
   sakte hain, ya Namecheap/Cloudflare se).
3. **DNS jorein** — agar domain kisi doosre registrar se hai to:
   - Netlify ▸ **Domain management ▸ Add a domain** → apna domain dalein
   - Registrar ke DNS mein Netlify ka bataya hua record dalein
     (apex/`@` → **A record** Netlify ka IP, `www` → **CNAME** `xxxx.netlify.app`)
   - Ya poora nameserver Netlify ke nameservers par shift kar dein (aasan)
4. **HTTPS** — Netlify khud free SSL certificate laga deta hai (kuch minute).
5. **Check karein** — site kholein, ek review submit karein, woh turant
   testimonials mein aaye; `/#/admin` par woh review list mein ho aur delete ho sake.

## Step 7 (Phase 2) — Gallery admin panel
Schema + storage bucket ready hain. Agla step (bolo to bana doon):
- `/admin` mein gallery tab: image upload → `gallery` bucket → gallery page live
- Image delete/hide, category + title, order

---

## Security notes
- Site par **sirf anon key** hoti hai — RLS ke baghair koi kuch nahi kar sakta
- Visitor saare `approved` reviews parh sakta hai, aur naya review bhej sakta hai;
  woh khud ko chhupa ya badal nahi sakta (koi public UPDATE/DELETE policy nahi)
- Delete/read-all sirf **logged-in admin** kar sakta hai
- Signups off rakhein, warna koi account bana kar admin ban sakta hai
- Service role key site par **kabhi mat dalein** (dashboard ke andar rehti hai)
