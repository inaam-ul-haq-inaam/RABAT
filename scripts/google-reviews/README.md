# Live Reviews — Google Sheets Setup (5 minutes)

Site par sab ko dikhne wale reviews ab Google Sheet mein store honge.
Neeche ke 6 steps ek baar karne hain — uske baad koi bhi visitor review
likhega to woh aapki Sheet mein aayega aur approve karne par site par live.

## Step 1 — Nayi Google Sheet banao
1. [sheets.new](https://sheets.new) par nayi Sheet kholein
2. Naam kuch bhi ho sakta hai (e.g. **Rabat Reviews**)

## Step 2 — Apps Script kholein
Sheet ke andar: **Extensions ▸ Apps Script**

## Step 3 — Code paste karein
- `Code.gs` ka poora content (isi folder mein `Code.gs`) paste karke **Save** karein
- Sheet ka "Reviews" tab headers ke saath khud ban jayega

## Step 4 — Web App deploy karein
Apps Script editor mein:
1. **Deploy ▸ New deployment**
2. ⚙️ icon ▸ **Web app**
3. Settings:
   - **Execute as: Me** (zaroori — tabhi Sheet mein likhne ka access hoga)
   - **Who has access: Anyone**
4. **Deploy** ▸ Google account permission dena ▸ **Authorize access**
5. **Web app URL** copy karein — yeh `.../exec` se end hota hai

> ⚠️ URL `/exec` par hona chahiye, `/dev` par nahi.

## Step 5 — Site ko URL do
**Vercel dashboard** mein:
1. Project ▸ **Settings ▸ Environment Variables**
2. Name: `VITE_REVIEWS_API_URL`
3. Value: woh `/exec` URL
4. **Redeploy** (env var build ke time inject hota hai)

Local dev ke liye: repo mein `.env.local` banayein:
```
VITE_REVIEWS_API_URL=https://script.google.com/macros/s/XXXX/exec
```

## Step 6 — Review approve karna (roz ka kaam)
Sheet mein har nayi row **pending** status se aati hai:

| Status | Site par |
|---|---|
| `pending` | ❌ nahi dikhta |
| `approved` | ✅ sab ko dikhta (next page load par) |
| row delete | ❌ reject |

Sirf `Status` cell mein `pending` ki jagah `approved` type karein — bas.

---

## Features
- ✅ Koi server cost nahi (Google free)
- ✅ Client khud Sheet mein reviews padh sakta hai / delete kar sakta hai
- ✅ Spam protection: honeypot field + sab reviews moderation se guzarte hain
- ✅ Offline fallback: API fail ho to site static testimonials ke saath chalti hai
- ✅ Rating badge average reviews se calculate hota hai
