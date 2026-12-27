"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch, faPlus } from "@fortawesome/free-solid-svg-icons";

import Panel from "@/app/components/common/Panel";
import Button from "@/app/components/common/Button";
import Switch from "@/app/components/common/Switch";
import Divider from "@/app/components/common/Divider";
import Pill from "@/app/components/common/Pill";
import FieldContainer from "@/app/components/common/FieldContainer";
import { formatStripeDate, formatMoney } from "@/lib/utils";

export default function SubscriptionSection({ onClose, onError, onWarning, onSuccess }: any) {
    const [loading, setLoading] = useState<boolean>(true);

    const [subscription, setSubscription] = useState<any>();
    const [invoices, setInvoices] = useState<any[]>([]);

    const [autoRenew, setAutoRenew] = useState<boolean>(true);
    const [updating, setUpdating] = useState<boolean>(false);
    const [cancelling, setCancelling] = useState<boolean>(false);

    async function getSubscription() {
        setSubscription(null);
        setInvoices([]);
        setLoading(true);

        const response = await fetch("/api/user/subscription");
        const { subscription, invoices, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        setSubscription(subscription);
        setAutoRenew(!subscription?.cancel_at_period_end);
        setInvoices(invoices);
    }

    async function updateSubscription() {
        setUpdating(true);

        const response = await fetch("/api/user/subscription", {
            method: "PATCH",
            body: JSON.stringify({ autoRenew })
        });
        const { error }: any = await response.json();

        setUpdating(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        onSuccess("Subscription updated successfully.");
        getSubscription();
    }

    async function cancelSubscription() {
        setCancelling(true);

        const response = await fetch("/api/user/subscription", { method: "DELETE" });
        const { error }: any = await response.json();

        setCancelling(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        onSuccess("Subscription cancelled successfully. We are sorry to see you go.");
        getSubscription();
    }

    useEffect(() => {
        getSubscription();
    }, []);
    
    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Subscription &amp; Billing</strong>

                {loading ? (
                    <p className="text-sm font-medium">
                        <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                        Loading your subscription data...
                    </p>
                ) : (
                    <Panel classes="flex justify-between items-center gap-3 max-sm:flex-col max-sm:items-start">
                        <div>
                            <strong className={`block font-semibold ${subscription ? "text-amber-400 text-shadow-lg text-shadow-amber-200 dark:text-shadow-amber-200/15" : "text-gray-800 dark:text-white"}`}>{subscription ? "Plus" : "Free"}</strong>

                            <p className="block text-sm font-medium">
                                {subscription ? `Subscribed on ${formatStripeDate(subscription.created)} · ${subscription.cancel_at_period_end ? `Ends on ${formatStripeDate(subscription.cancel_at)}` : `Renews at ${formatMoney(subscription.items.data[0].plan.amount / 100, undefined, subscription.items.data[0].plan.currency)}/month`}` : "No active subscription"}
                            </p>
                        </div>

                        {!subscription && (
                            <Button padding="px-3.25 py-2.5" classes="shrink-0 max-sm:w-full" variant="plus" url="/plus">
                                Get Plus
                                <FontAwesomeIcon icon={faPlus} className="ml-0.75" />
                            </Button>
                        )}
                    </Panel>
                )}

                {subscription && (
                    <FieldContainer label="Auto-Renew">
                        <Switch on={autoRenew} onChange={(checked: boolean) => setAutoRenew(checked)} classes="ml-auto mr-0" />
                    </FieldContainer>
                )}

                <Divider />

                <strong className="block font-semibold text-gray-800 dark:text-white">Invoices</strong>

                <div className="flex flex-col gap-1.5">
                    {loading ? (
                        <p className="text-sm font-medium">
                            <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                            Loading your invoice history...
                        </p>
                    ) : invoices.length ? invoices.map((invoice: any, index: number) => (
                        <Invoice 
                            key={index} 
                            url={invoice.invoice_pdf}
                            amount={invoice.amount_paid} 
                            currency={invoice.currency} 
                            created={invoice.created} 
                            status={invoice.status} 
                        />
                    )) : <p className="text-sm font-medium">No invoices</p>}
                </div>
            </div>

            <div className="w-full flex gap-3">
                <Button classes={subscription ? "w-1/3 max-sm:w-1/2" : "w-1/2"} loading={updating} disabled={!subscription} onClick={updateSubscription}>Save<span className="max-sm:hidden"> Changes</span></Button>
                <Button variant="secondary" classes={subscription ? "w-1/3 max-sm:w-1/2" : "w-1/2"} onClick={onClose}>Close</Button>
                {subscription && <Button variant="destructive" classes="w-1/3 max-sm:hidden" loading={cancelling} onClick={cancelSubscription}>Cancel Subscription</Button>}
            </div>

            {subscription && <Button variant="destructive" classes="block w-full mt-3 sm:hidden" loading={cancelling} onClick={cancelSubscription}>Cancel Subscription</Button>}
        </div>
    );
}

function Invoice({ url, amount, created, currency, status }: any) {
    const details = (
        <Panel classes="flex justify-between items-center duration-150 group-hover:bg-gray-50 group-active:bg-gray-100 group-active:scale-97 dark:group-hover:bg-gray-800 dark:group-active:bg-gray-700">
            <div>
                <strong className="block text-gray-800 font-semibold dark:text-white">{formatMoney(amount / 100, undefined, currency)}</strong>
                <p className="block text-sm font-medium">{formatStripeDate(created)}</p>
            </div>

            <Pill text={status} color={(status === "paid") ? "green" : "gray"} />
        </Panel>
    );

    return url?.length ? <Link href={url} target="_blank" rel="noopener noreferrer" className="block w-full group">{details}</Link> : details;
}