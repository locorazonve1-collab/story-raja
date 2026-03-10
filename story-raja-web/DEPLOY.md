# Story Raja - Deployment Guide

This project is fully ready for deployment to **Vercel** with a minimal Next.js configuration.

## 1. How to Deploy to Vercel

The easiest way to correctly deploy to Vercel is via their GitHub integration.

1. Push your `story-raja-web` repository to a GitHub repository.
2. Log in to [Vercel](https://vercel.com/) and click **Add New** -> **Project**.
3. Import your `story-raja-web` GitHub repository.
4. In the **Configure Project** step:
   - **Framework Preset**: Next.js (should be auto-detected)
   - **Root Directory**: Select `.` (or `story-raja-web` if your git repo is higher up).
   - Expand **Environment Variables** and add the required keys listed below.
5. Click **Deploy**.

## 2. Required Environment Variables

You **must** configure these three environment variables in Vercel before the build can completely run and access your Supabase instance:

- `NEXT_PUBLIC_SUPABASE_URL` = (e.g., `https://xxxx.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (Your `sb_publishable_...` key)
- `OPENAI_API_KEY` = (Your secret OpenAI key starting with `sk-...`)

## 3. How to Verify Supabase Connection After Deploy

Once your Vercel URL is live (e.g., `https://story-raja-web.vercel.app`), verify the connection with these steps:

1. Open the deployed application URL in your browser.
2. Press `F12` to open the **Browser Developer Tools** and click the **Console** tab.
3. Look for the `=== SUPABASE INIT DEBUG ===` block.
   - If `URL starts with https://` and `Anon Key exists?` are both `true`, your environment variables are correctly loaded.
4. Try to click **"Create"** to create a new project. 
   - If it successfully redirects you to the new project view, your Supabase connection and Row Level Security (RLS) policies are correctly configured for production.
   - If it fails, check the Console for an exact JSON error describing the issue.

## 4. Public Shared Draft Pages

This project implements MVP-friendly **Draft Sharing**. 
Drafts possess a secure, unique UUID `public_share_token`.

To verify sharing in production:
1. Navigate to a specific Draft Page in your live Vercel deployed app.
2. Click the **"Copy Share Link"** button near the top left next to the version number.
3. Open an **Incognito / Private Window** in your browser.
4. Paste the URL (`/share/[token]`).
5. Verify you can read the treatment text and submit editorial feedback as an anonymous external reviewer without logging in.
