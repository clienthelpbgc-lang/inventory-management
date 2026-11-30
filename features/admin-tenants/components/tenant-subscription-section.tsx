"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { CalendarPlus, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { addDays } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY_PLAN } from "@/features/company/constants/company-plan";
import { SUBSCRIPTION_STATUS_CONFIG } from "@/features/company/constants/subscription-status-config";
import type { CompanySubscriptionDetail } from "@/features/company/service/company-subscription.service";
import { computePaymentPeriod } from "@/features/company/utils/subscription";
import {
  MAX_PAYMENT_MONTHS,
  MAX_TRIAL_EXTENSION_DAYS,
} from "@/features/company/validations/subscription.validation";
import { getApiErrorMessage } from "@/lib/api-error";
import { toAppDate } from "@/lib/time-zone";

import { displayDate } from "../utils/activity-dates";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatDate(iso: string | null) {
  return iso ? displayDate.format(new Date(iso)) : "—";
}

type Props = {
  companyId: string;
  subscription: CompanySubscriptionDetail;
};

export function TenantSubscriptionSection({ companyId, subscription }: Props) {
  const status = SUBSCRIPTION_STATUS_CONFIG[subscription.status];
  const isTrial = subscription.plan === COMPANY_PLAN.TRIAL;
  const hasAccess = subscription.daysLeft > 0;

  return (
    <section className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">Subscription</h2>
            <Badge variant="outline" className={status.className}>
              {status.label}
            </Badge>
          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            {subscription.accessExpiresAt
              ? hasAccess
                ? `Access until ${formatDate(subscription.accessExpiresAt)} · ${subscription.daysLeft} days left`
                : `Access ended ${formatDate(subscription.accessExpiresAt)}`
              : "No end date set: the company can't sign in"}
            {subscription.trialStartedAt &&
              ` · Trial started ${formatDate(subscription.trialStartedAt)}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isTrial && (
            <ExtendTrialDialog
              companyId={companyId}
              accessExpiresAt={subscription.accessExpiresAt}
            />
          )}
          <RecordPaymentDialog
            companyId={companyId}
            accessExpiresAt={subscription.accessExpiresAt}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Paid on</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Months</TableHead>
              <TableHead>Covers</TableHead>
              <TableHead>Note</TableHead>
              <TableHead>Recorded by</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {subscription.payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-20 text-center text-muted-foreground"
                >
                  No payments recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              subscription.payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.paidAt)}</TableCell>
                  <TableCell className="font-medium">
                    {rupees.format(Number(payment.amount))}
                  </TableCell>
                  <TableCell>{payment.months}</TableCell>
                  <TableCell>
                    {formatDate(payment.periodStart)} –{" "}
                    {formatDate(payment.periodEnd)}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {payment.note ?? "—"}
                  </TableCell>
                  <TableCell>{payment.recordedByName ?? "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function RecordPaymentDialog({
  companyId,
  accessExpiresAt,
}: {
  companyId: string;
  accessExpiresAt: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [months, setMonths] = useState("1");
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(() => toAppDate(new Date()));
  const [note, setNote] = useState("");

  const monthsNumber = Number(months);
  const preview =
    Number.isInteger(monthsNumber) &&
    monthsNumber >= 1 &&
    monthsNumber <= MAX_PAYMENT_MONTHS
      ? computePaymentPeriod(accessExpiresAt, monthsNumber)
      : null;

  function reset() {
    setMonths("1");
    setAmount("");
    setPaidOn(toAppDate(new Date()));
    setNote("");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);

    try {
      await axios.post(`/api/admin/companies/${companyId}/payments`, {
        months: monthsNumber,
        amount: Number(amount),
        paidOn,
        note: note.trim() || undefined,
      });
      toast.success("Payment recorded");
      setOpen(false);
      reset();
      router.refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to record payment"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <IndianRupee className="mr-2 h-4 w-4" />
          Record payment
        </Button>
      </DialogTrigger>

      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
            <DialogDescription>
              Moves the company to the paid plan and extends its access.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment-months">Months paid</Label>
              <Input
                id="payment-months"
                type="number"
                min={1}
                max={MAX_PAYMENT_MONTHS}
                step={1}
                required
                value={months}
                onChange={(e) => setMonths(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-amount">Amount (₹)</Label>
              <Input
                id="payment-amount"
                type="number"
                min={0}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-date">Paid on</Label>
              <Input
                id="payment-date"
                type="date"
                required
                max={toAppDate(new Date())}
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-note">Note (optional)</Label>
            <Textarea
              id="payment-note"
              maxLength={500}
              placeholder="e.g. UPI ref 1234, invoice #56"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {preview && (
            <p className="rounded-lg bg-muted/50 p-3 text-sm">
              New access period:{" "}
              <span className="font-medium">
                {displayDate.format(preview.periodStart)} –{" "}
                {displayDate.format(preview.periodEnd)}
              </span>
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExtendTrialDialog({
  companyId,
  accessExpiresAt,
}: {
  companyId: string;
  accessExpiresAt: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [days, setDays] = useState("7");

  const daysNumber = Number(days);
  const now = new Date();
  const current = accessExpiresAt ? new Date(accessExpiresAt) : null;
  const base = current && current > now ? current : now;
  const preview =
    Number.isInteger(daysNumber) &&
    daysNumber >= 1 &&
    daysNumber <= MAX_TRIAL_EXTENSION_DAYS
      ? addDays(base, daysNumber)
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);

    try {
      await axios.post(`/api/admin/companies/${companyId}/extend-trial`, {
        days: daysNumber,
      });
      toast.success("Trial extended");
      setOpen(false);
      setDays("7");
      router.refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to extend trial"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CalendarPlus className="mr-2 h-4 w-4" />
          Extend trial
        </Button>
      </DialogTrigger>

      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Extend trial</DialogTitle>
            <DialogDescription>
              Adds free demo days. If the trial has already ended, the days
              count from today.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="trial-days">Extra days</Label>
            <Input
              id="trial-days"
              type="number"
              min={1}
              max={MAX_TRIAL_EXTENSION_DAYS}
              step={1}
              required
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </div>

          {preview && (
            <p className="rounded-lg bg-muted/50 p-3 text-sm">
              Trial will end on{" "}
              <span className="font-medium">
                {displayDate.format(preview)}
              </span>
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Extend trial"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
