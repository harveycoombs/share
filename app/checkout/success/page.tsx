"use client";
import { useState, useEffect, useContext } from "react";
import { useSearchParams } from "next/navigation";

import { UserContext } from "@/app/context/UserContext";
import Button from "@/app/components/common/Button";
import Notice from "@/app/components/common/Notice";
import Divider from "@/app/components/common/Divider";
import Panel from "@/app/components/common/Panel";
import { formatStripeDate, formatMoney } from "@/lib/utils";

export default function CheckoutSuccessPage() {
    const user = useContext(UserContext);

    const searchParams = useSearchParams();
    const sessionid = searchParams.get("session_id");

    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const [customerName, setCustomerName] = useState<string>("");
    const [customerAddress, setCustomerAddress] = useState<string>("");
    const [customerEmail, setCustomerEmail] = useState<string>("");
    const [customerPhone, setCustomerPhone] = useState<string>("");
    const [customerBusiness, setCustomerBusiness] = useState<string>("");

    const [subscriptionStartDate, setSubscriptionStartDate] = useState<number|null>(null);

    const [amount, setAmount] = useState<number>(0);
    const [discount, setDiscount] = useState<number>(0);
    const [currency, setCurrency] = useState<string>("");
    const [description, setDescription] = useState<string>("");

    const [invoiceID, setInvoiceID] = useState<string>("");
    const [invoiceLoading, setInvoiceLoading] = useState<boolean>(false);
    const [invoiceURL, setInvoiceURL] = useState<string>("");

    useEffect(() => {
        if (!sessionid?.length) return;

        (async () => {
            const response = await fetch(`/api/checkout?session_id=${sessionid}`);
            const { session, error }: any = await response.json();

            setLoading(false);

            if (error?.length || !session) {
                setError(error || "Checkout session does not exist.");
                return;
            }

            const { address, name, email, phone, business_name } = session.customer_details;
            const { amount_total, amount_discount, currency, description } = session.line_items.data[0];

            setCustomerName(name);
            setCustomerAddress(buildAddress(address));
            setCustomerEmail(email);
            setCustomerPhone(phone);
            setCustomerBusiness(business_name);

            setSubscriptionStartDate(session?.subscription.start_date);

            setAmount(amount_total);
            setDiscount(amount_discount);
            setCurrency(currency);
            setDescription(description);

            setInvoiceID(session.invoice);
        })();
    }, [sessionid]);

    function buildAddress(originalAddress: any): string {
        let addressParts = [];

        if (originalAddress?.line1?.length) addressParts.push(originalAddress?.line1);
        if (originalAddress?.line2?.length) addressParts.push(originalAddress?.line2);
        if (originalAddress?.city?.length) addressParts.push(originalAddress?.city);
        if (originalAddress?.state?.length) addressParts.push(originalAddress?.state);
        if (originalAddress?.postal_code?.length) addressParts.push(originalAddress?.postal_code);
        if (originalAddress?.country?.length) addressParts.push(originalAddress?.country);

        return addressParts.join("\n");
    }

    async function downloadInvoice() {
        if (invoiceURL.length) {
            window.open(invoiceURL, "_blank");
            return;
        } 

        setInvoiceLoading(true);

        const response = await fetch(`/api/user/invoices/${invoiceID}`);
        const data = await response.arrayBuffer();

        setInvoiceLoading(false);

        if (!response.ok) return;

        const blob = new Blob([data], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);

        setInvoiceURL(url);
        window.open(url, "_blank");
    }

    return (
        <main className="min-page-height flex flex-col justify-center items-center gap-6">
            <section className="w-270 max-w-full max-xl:px-5">
                <h1 className="block text-3xl font-semibold text-gray-800 wrap-anywhere max-sm:text-2xl">Thank you for your order, {user?.name}</h1>
                <p>You are now subscribed to <strong className="font-semibold text-gray-800">Share.surf <span className="text-amber-400 text-shadow-lg text-shadow-amber-200 dark:text-shadow-amber-200/15">Plus</span></strong>, billed at £1.00 each month.</p>
            </section>

            {error.length > 0 && <Notice color="red" classes="block w-full">{error}</Notice>}

            <section className="w-270 max-w-full flex gap-6 max-xl:px-5 max-md:flex-col">
                <Panel classes="w-full space-y-3">
                    <h2 className="block text-lg font-semibold text-gray-800 leading-none">Order Summary</h2>

                    <Divider />

                    <div className="flex justify-between items-center gap-3 max-sm:flex-col max-sm:items-start">
                        <div>
                            <strong className="block text-gray-800 font-semibold">{description} &middot; {formatMoney(amount / 100)}</strong>
                            {!!subscriptionStartDate && <p className="block text-sm font-medium">{formatStripeDate(subscriptionStartDate)} &ndash; {formatStripeDate(subscriptionStartDate + 2592000)}</p>}
                        </div>

                        <Button classes="shrink-0 max-sm:w-full" loading={invoiceLoading} onClick={downloadInvoice}>Download Invoice</Button>
                    </div>
                </Panel>

                <Panel classes="w-85 shrink-0 space-y-3 wrap-anywhere max-md:w-full">
                    <h2 className="block text-lg font-semibold text-gray-800 leading-none">Payment Information</h2>

                    <Divider />

                    <div>
                        <h3 className="block w-full text-gray-800 font-semibold">Name</h3>
                        <p className="text-sm font-medium">{customerName || "-"}</p>
                    </div>

                    <div>
                        <h3 className="block w-full text-gray-800 font-semibold">Organisation</h3>
                        <p className="text-sm font-medium">{customerBusiness || "-"}</p>
                    </div>

                    <div>
                        <h3 className="block w-full text-gray-800 font-semibold">Email Address</h3>
                        <p className="text-sm font-medium">{customerEmail || "-"}</p>
                    </div>

                    <div>
                        <h3 className="block w-full text-gray-800 font-semibold">Phone Number</h3>
                        <p className="text-sm font-medium">{customerPhone || "-"}</p>
                    </div>

                    <div>
                        <h3 className="block w-full text-gray-800 font-semibold">Billing Address</h3>
                        <p className="text-sm font-medium">{customerAddress || "-"}</p>
                    </div>
                </Panel>
            </section>
        </main>
    );
}