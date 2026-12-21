"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { inr } from "@/components/platform/kit";
import { Button, Checkbox, Dialog, Field, Input, Select, Textarea } from "@/components/ui";
import { get, post } from "@/lib/api";
import { useAction } from "@/lib/hooks";

export type PaidPlan = "starter" | "pro" | "business" | "enterprise";
export type Method = "cash" | "upi" | "bank" | "card" | "other";
export interface PlanInfo {
  key: string;
  name: string;
  price_inr_month: number | null;
}
export interface PaymentRow {
  id: string;
  workspace_slug: string;
  workspace_name: string;
  owner_email: string;
  amount_inr: number;
  method: Method;
  reference: string;
  plan: string;
  months: number;
  period_start: string | null;
  period_end: string | null;
  note: string;
  recorded_by: string;
  created_at: string;
}

export const METHODS: { value: Method; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

const REFRESH = [["admin-subs"], ["admin-overview"], ["admin-users"], ["admin-payments"]];

export function usePlans() {
  const q = useQuery({ queryKey: ["admin-subs"], queryFn: () => get<{ plans: PlanInfo[] }>("/admin/subscriptions") });
  return (q.data?.plans ?? []).filter((p) => p.key !== "free");
}

function PlanSelect({ value, onChange, plans }: { value: string; onChange: (v: string) => void; plans: PlanInfo[] }) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className="h-10">
      {plans.map((p) => (
        <option key={p.key} value={p.key}>
          {p.name}
          {p.price_inr_month ? ` — ${inr(p.price_inr_month)}/month` : ""}
        </option>
      ))}
    </Select>
  );
}

function PaymentFields(props: {
  plans: PlanInfo[];
  plan: string;
  setPlan: (v: string) => void;
  months: string;
  setMonths: (v: string) => void;
  amount: string;
  setAmount: (v: string) => void;
  method: Method;
  setMethod: (v: Method) => void;
  reference: string;
  setReference: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
}) {
  const price = props.plans.find((p) => p.key === props.plan)?.price_inr_month ?? 0;
  const suggested = price * (Number(props.months) || 0);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Plan">
          <PlanSelect value={props.plan} onChange={props.setPlan} plans={props.plans} />
        </Field>
        <Field label="Months of access">
          <Input type="number" min={1} max={60} value={props.months} onChange={(e) => props.setMonths(e.target.value)} className="h-10" />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount received (₹)" hint={suggested ? `List price: ${inr(suggested)}. Enter 0 for a free grant.` : "Enter 0 for a free grant."}>
          <Input type="number" min={0} value={props.amount} onChange={(e) => props.setAmount(e.target.value)} className="h-10" />
        </Field>
        <Field label="Paid by">
          <Select value={props.method} onChange={(e) => props.setMethod(e.target.value as Method)} className="h-10">
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Reference" hint="UPI transaction id, receipt number… (optional)">
        <Input value={props.reference} maxLength={120} onChange={(e) => props.setReference(e.target.value)} className="h-10" />
      </Field>
      <Field label="Note" hint="Private, only platform admins see it">
        <Textarea value={props.note} rows={2} maxLength={500} onChange={(e) => props.setNote(e.target.value)} />
      </Field>
    </>
  );
}

export function RecordPaymentDialog({ slug, name, onClose }: { slug: string; name: string; onClose: () => void }) {
  const plans = usePlans();
  const [plan, setPlan] = useState("");
  const [months, setMonths] = useState("1");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Method>("cash");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const chosen = plan || plans[0]?.key || "";
  const save = useAction(
    () =>
      post<{ subscription: { expires_at: string | null } }>("/admin/payments", {
        slug,
        plan: chosen,
        months: Math.max(1, Number(months) || 1),
        amount_inr: Math.max(0, Math.floor(Number(amount) || 0)),
        method,
        reference,
        note,
      }),
    { success: `Access updated for ${name}`, invalidate: REFRESH, onSuccess: onClose },
  );
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Record payment · ${name}`}
      description="Use this when a customer paid you in cash, UPI or by bank transfer. Their plan switches on straight away. Paying again before it ends adds time to the end date."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={save.isPending} disabled={!chosen} onClick={() => save.mutate()}>
            Give access
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PaymentFields
          plans={plans}
          plan={chosen}
          setPlan={setPlan}
          months={months}
          setMonths={setMonths}
          amount={amount}
          setAmount={setAmount}
          method={method}
          setMethod={setMethod}
          reference={reference}
          setReference={setReference}
          note={note}
          setNote={setNote}
        />
      </div>
    </Dialog>
  );
}

export interface Credentials {
  email: string;
  password: string;
  workspace?: string;
}

export function CredentialDialog({ creds, onClose }: { creds: Credentials; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Email: ${creds.email}\nPassword: ${creds.password}`;
  return (
    <Dialog
      open
      onClose={onClose}
      title="Share these sign-in details"
      description="The password is shown only now. Copy it and send it to the customer; they can change it after signing in."
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="rounded-lg border border-line bg-surface-2 p-3 font-mono text-[13px] leading-6 text-ink">
          <div>Email: {creds.email}</div>
          <div data-testid="temp-password">Password: {creds.password}</div>
          {creds.workspace ? <div>Workspace: {creds.workspace}</div> : null}
        </div>
        <Button
          variant="secondary"
          icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy details"}
        </Button>
      </div>
    </Dialog>
  );
}

export function AddCustomerDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Credentials | null) => void }) {
  const plans = usePlans();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [password, setPassword] = useState("");
  const [grant, setGrant] = useState(true);
  const [plan, setPlan] = useState("");
  const [months, setMonths] = useState("1");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Method>("cash");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const chosen = plan || plans[0]?.key || "starter";
  const valid = /^\S+@\S+\.\S+$/.test(email) && name.trim() && company.trim() && (!password || password.length >= 10);
  const create = useAction(
    () =>
      post<{ password: string | null; workspace: { name: string } }>("/admin/users", {
        email: email.trim(),
        name: name.trim(),
        company: company.trim(),
        website: website.trim() || undefined,
        password: password || undefined,
        ...(grant
          ? { plan: chosen, months: Math.max(1, Number(months) || 1), amount_inr: Math.max(0, Math.floor(Number(amount) || 0)), method, reference, note }
          : { note }),
      }),
    {
      success: "Customer added",
      invalidate: REFRESH,
      onSuccess: (r) => onCreated(r.password ? { email: email.trim().toLowerCase(), password: r.password, workspace: r.workspace.name } : null),
    },
  );
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title="Add a customer"
      description="Creates their account and workspace. They sign in with the email and password below."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={create.isPending} disabled={!valid} onClick={() => create.mutate()}>
            Add customer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name">
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-10" autoFocus />
          </Field>
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
          </Field>
          <Field label="Company / project name">
            <Input value={company} onChange={(e) => setCompany(e.target.value)} className="h-10" />
          </Field>
          <Field label="Website" hint="Optional">
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" className="h-10" />
          </Field>
        </div>
        <Field label="Password" hint="Leave empty to generate a one-time password (at least 10 characters if you set one)">
          <Input type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} className="h-10" />
        </Field>
        <label className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
          <Checkbox checked={grant} onChange={setGrant} label="Give a paid plan now" />
          They already paid me: give a paid plan now
        </label>
        {grant ? (
          <PaymentFields
            plans={plans}
            plan={chosen}
            setPlan={setPlan}
            months={months}
            setMonths={setMonths}
            amount={amount}
            setAmount={setAmount}
            method={method}
            setMethod={setMethod}
            reference={reference}
            setReference={setReference}
            note={note}
            setNote={setNote}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
