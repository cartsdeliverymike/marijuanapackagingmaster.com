# Backend, Resend Email & Supabase CMS Setup Guide

`marijuanapackagingmaster.com` runs out of the box in **Local Mode** (local JSON persistence + `public/uploads/` media + email preview) and switches automatically to **Supabase + Resend Cloud Mode** once `.env` keys are added.

---

## 1. Local Quick Start (Zero External Keys Needed)

```bash
npm install
npm run build
npm run start        # Serves production build + /api on http://127.0.0.1:3001
```

Or run Vite + API concurrently during development:
```bash
npm run dev:all      # Frontend http://127.0.0.1:5173 + API http://127.0.0.1:3001
```

- **Admin Dashboard**: `http://127.0.0.1:3001/admin`
- **Default Local Admin Credentials** (when `.env` is not set):
  - Email: `admin@marijuanapackagingmaster.com`
  - Password: `mpm-factory-admin`

---

## 2. Enable Real Resend Email Notifications (邮件实时通知)

1. Sign up at [resend.com](https://resend.com) and create an API key.
2. Copy `.env.example` to `.env`:
   ```env
   RESEND_API_KEY=re_your_api_key
   RESEND_FROM_EMAIL=MPM Engineering Desk <inquiries@yourdomain.com>
   INQUIRY_NOTIFY_EMAIL=your-business-email@company.com
   ```
   > Note: Without a verified custom domain, Resend's `onboarding@resend.dev` sender can only deliver to your Resend account email. Verify your domain in Resend DNS settings to send to any sales mailbox.

---

## 3. Enable Supabase Database, Auth & Media Storage (云端数据库与图床)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run the entire [`supabase/schema.sql`](supabase/schema.sql) file.
   - This creates `public.products`, `public.inquiries`, `public.blog_posts`, RLS policies, and the public `media` storage bucket.
3. Open **Authentication → Users → Add User** in Supabase Dashboard and create your Admin account (email + password).
4. Add your Supabase keys to `.env`:
   ```env
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```
5. Rebuild the frontend (`npm run build`) so `VITE_SUPABASE_*` variables are bundled for Supabase Auth in `/admin`, then restart `npm run start`.
6. On first boot, the backend automatically seeds the 6 packaging SKUs and 3 SEO articles into Supabase if the tables are empty.
