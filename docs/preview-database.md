# Preview database login

Previews of the API should read the live database without being able to change
it. This sets up a separate login for them, `aiwatch_preview`. It reads the
public feed and the collection status. It cannot write anything, and it cannot
read accounts, subscribers or the weekly brief.

It needs doing once, by the owner. The live site is not affected as long as the
Production values stay as they are.

## Set it up
1. In the Supabase SQL editor, run
   [`lib/db/runbooks/preview-read-only-login.sql`](../lib/db/runbooks/preview-read-only-login.sql).
2. Generate a long password of letters and numbers in a password manager. In the
   SQL editor, run this with the password in place of the capitals:

   ```sql
   alter role aiwatch_preview password 'PASSWORD';
   ```

   Then clear the query, so the password is not kept in the editor.
3. In Supabase, open **Connect** and copy the **transaction** pooler string (port
   6543). Change the user from `postgres.<project-ref>` to
   `aiwatch_preview.<project-ref>`, and put in the new password.
4. In Vercel, open the API project's environment variables. There are two
   `DATABASE_POOL_URL` entries. Edit the one marked **Preview** and paste the
   new string.
5. `DATABASE_URL` is one entry shared by Production and Preview. Edit it and
   untick **Preview**, leaving the value alone. If Vercel asks for the value
   again, cancel and leave it. Otherwise add a second `DATABASE_URL`, for
   **Preview** only, with the string from step 3.
6. Redeploy a preview of the API. `/api/v1/updates` and
   `/api/v1/ingestion/status` should answer as normal.

## What stops working in API previews
Saved items, account preferences and anything else that needs a signed-in
person's data. Test those against a local database.

Previews of the website call the live API, so this does not change them.

## Later changes
A new table is hidden from previews until it is added to the list in the
runbook and the runbook is run again.
