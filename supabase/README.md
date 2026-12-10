# Supabase Setup — Live Reviews + Gallery Admin (5 minutes)

Reviews ab Supabase par chalte hain (Google Sheets wala tareeqa hata diya).
Neeche ke steps **ek baar** karne hain — uske baad har review site par live.

## Step 1 — Supabase project banao (free)
1. [supabase.com](https://supabase.com) par sign up (GitHub/Google se)
2. **New Project** → koi bhi naam (e.g. `rabat-hall`), region `South Asia (Mumbai)`
   (ya jo sab qareeb ho), ek strong password bana lein
3. Project banne mein ~2 minute lagte hain

## Step 2 — Database schema run karein
Dashboard mein: **SQL Editor ▸ New query**
- `supabase/schema.sql` ka poora content paste karein
- **Run** karein (upar `Success` aana chahiye)

Yeh 3 cheezein bana deta hai:
- `reviews` table (public submit → pending → approved)
- `gallery_images` table + `gallery` storage bucket (future admin panel ke liye ready)

## Step 3 — Keys copy karein
**Settings ▸ API** par:
- **Project URL** → `https://xxxx.supabase.co`
- **anon public key** → `eyJ...` (yeh site ke liye safe hai, RLS protect karta hai)

## Step 4 — Vercel mein env vars dalein
Vercel dashboard ▸ Project ▸ **Settings ▸ Environment Variables**:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon public key |

Phir **Redeploy** (env var build ke time inject hoti hain).

Local dev ke liye repo mein `.env.local`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## Step 5 — Review approve karna (roz ka kaam)
1. Dashboard ▸ **Table Editor** ▸ `reviews` table kholein
2. Har nayi row `pending` status se aati hai
3. `status` cell mein `pending` ki jagah **`approved`** likhein → site par live
4. Reject = row delete kar dein

## Step 6 (Phase 2) — Gallery admin panel
Schema + storage bucket ready hain. Agla step (bolo to bana doon):
- `/admin` route + Supabase Auth login (sirf aapke liye)
- Image upload → `gallery` bucket → gallery page par live
- Image delete/hide, category + title, drag se order

---

## Security notes
- Site par **sirf anon key** hoti hai — RLS ke baghair koi kuch nahi kar sakta
- Visitor sirf `approved` reviews parh sakta hai, aur naya review sirf `pending`
  mein daal sakta hai (khud ko approve nahi kar sakta)
- Admin likhai/delete sirf **logged-in admin** kar sakta hai (Phase 2 login)
- Service role key site par **kabhi mat dalein** (dashboard ke andar rehti hai)
