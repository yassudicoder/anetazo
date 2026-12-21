# Admin console: customers, payments and access

The admin console (`/admin`) is for the person who runs AutoSEO. It is only visible to **platform admins**.
Customers take no part in it, and a customer who opens `/admin` is told they have no permission.

## 1. Make yourself the platform admin

Run once, on the machine that has the production `apps/api/.env`:

```
cd apps/api
python -m autoseo.cli migrate        # creates the payments table (safe to run again)
python -m autoseo.cli create-admin --email rjdhav67@gmail.com --password '<a strong password>' --platform-admin
```

If the account already exists use `python -m autoseo.cli promote --email rjdhav67@gmail.com`.
The first account created on a fresh instance is a platform admin automatically.
Nobody else can become one by registering, and a user's email is never enough on its own.

## 2. What you can do

| Tab | Use it to |
| --- | --- |
| Overview | See users, sign-ups, active users, cash collected and subscriptions ending within 14 days. |
| Users | **Add customer**, **Record payment**, **Reset password**, **Make or remove admin**, **Disable or enable**, **Delete**. |
| Subscriptions | See every workspace's plan, when access ends and days left. **Record payment** or **Manage** (free access, full access, custom limits). |
| Payments | The ledger of every payment you recorded, with totals for all time, this month and by method. |

## 3. A customer pays you in cash, UPI or bank transfer

1. **New customer:** Users, then **Add customer**. Fill in name, email and company. Leave the password empty and a
   one-time password is generated. Tick "They already paid me", choose the plan, months and amount, and add the UPI
   reference if you have one. Copy the sign-in details from the dialog and send them to the customer. The password is shown once.
2. **Existing customer:** Users or Subscriptions, then **Record payment**.
3. Their plan switches on at once and "Access until" is shown on their Usage page.
4. Paying again before access ends **adds** months to the end date, so nobody loses days.
5. When the end date passes, the workspace falls back to the Free plan on its own. Nothing is deleted.

An amount of `0` is a free grant (complimentary) and is not counted as money.

## 4. Other actions

- **Reset password** gives a new one-time password and signs the user out everywhere.
- **Disable** blocks sign-in and signs the user out. **Enable** restores it.
- **Delete** removes the account. Tick "also delete their workspace" to remove its data too (only when nobody else is
  in it). The payment history is kept. You cannot delete or demote yourself, or the last platform admin.
- Every action is written to the audit log.

## API

All under `/api/v1/admin/*`, platform admins only: `GET /overview`, `GET|PATCH /users`, `POST /users`,
`POST /users/{id}/reset-password`, `DELETE /users/{id}`, `GET /subscriptions`, `PUT /subscriptions/{slug}`,
`GET|POST /payments`. Tests: `apps/api/tests/api/test_admin_console.py`.
