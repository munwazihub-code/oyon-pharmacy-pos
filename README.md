# Oyon Pharmacy

Mobile-friendly online pharmacy inventory and sales dashboard built with React, Vite and Supabase.

## Setup
1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Create the first user in Supabase Authentication → Users. The database trigger creates a staff profile.
4. Promote the first account to owner in SQL Editor:
   `update public.profiles set role='owner', full_name='Shop Owner' where email='OWNER_EMAIL';`
5. Add Netlify environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the Supabase Project URL and anon/publishable key. Never use the service_role key in the browser.
6. Connect this GitHub repository to Netlify. Build command: `npm run build`; publish directory: `dist`. Redeploy after setting variables.

## Staff accounts
Owner can create staff users in Supabase Dashboard → Authentication → Users → Add user. The trigger creates their profile as staff. Add full name with:
`update public.profiles set full_name='Staff Name' where email='STAFF_EMAIL';`

## Included
Medicine catalogue, stock display, low-stock dashboard, sales cart, sales history and role-aware screens.

## Before real shop use
This is an initial starter, not yet a production-certified pharmacy system. Checkout currently records a sale and then updates stock from the browser; implement and test a single atomic database transaction/RPC, invoice printing, returns, audit logs, backup/restore and regulatory/accounting requirements before relying on real transactions.
