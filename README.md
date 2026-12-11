# Hotzonex Refreshment Centre

Stock, daily sales, profit and customer credit for Hotzonex Refreshment Centre, Juba.
All amounts are in South Sudanese pounds (SSP).

## What it does

- **Overview**: today's till (takings, cash and credit), this month's figures, sales chart, best sellers and who owes you.
- **Daily sales**: record each trading day; cost per piece comes from stock automatically; anyone who drank on credit goes straight into the Credit book.
- **Credit book**: every customer's balance, a ledger with running balance, payments, and rename/merge of a customer's entries.
- **Stock levels**: pieces bought minus pieces sold, with low and out-of-stock warnings.
- **Stock & profit**: each purchase batch with cost, expected sales, margin and take-home profit; print a market shopping plan before buying.
- **Reports**: printable daily sales and cash report, outstanding debts, stock summary, customer statements and purchase plans.
- Roles: admin (everything), manager and staff (add and edit), viewer (read only). Dark and light themes. Installable on a phone.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # business-maths tests
npm run lint
npm run build     # production build in dist/
```

## Database

The app uses the **Refreshment** Supabase project (`tnxwafutidbcutkuplnw`). To set up a new
project, run `supabase/schema.sql` in its SQL editor. It creates the tables (`stock_batches`,
`daily_sales`, `credit_entries`, `app_users`), the sign-in function and the access rules.
To use a different project, copy `.env.example` to `.env.local` and fill in
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key).

**Users.** Passwords are stored as bcrypt hashes, and the app can't read the users table.
To add a user or reset a password, run this in the Supabase SQL editor:

```sql
select public.app_set_user('name@example.com', 'Full Name', 'a-strong-password', 'staff');
-- roles: admin | manager | staff | viewer
-- to disable someone: update public.app_users set active = false where email = 'name@example.com';
```

## Code layout

```
src/
  lib/          calc.js (all business maths), format.js, db.js (one table() factory), auth.js
  hooks/        useTable (load + local updates for any table), useMedia, useTheme, useToast
  styles/       tokens.css (colours, type), base.css, components.css, print.css
  components/
    brand/      Logo and the crown-cork mark (also generates the favicon and app icons)
    ui/         Button, Field, Combobox, Stat, Badge, Modal, DataTable, Chart, Feedback, Icon
    forms/      FormPage (save bar, errors) and LineItemsEditor (every list of line items)
  layout/       AppShell: sidebar, top bar, phone tab bar
  features/     overview, sales, credit, stock, reports, auth; AppData.jsx holds shared state
```

Each piece exists once. Screens are built from the shared components. Edit `styles/tokens.css`
to change colours or type, and run `npm run icons` after changing `components/brand/mark.js`.
