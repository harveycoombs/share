"use client";
import { useState } from "react";

import PremiumLogo from "@/app/components/common/PremiumLogo";
import Panel from "@/app/components/common/Panel";
import Button from "@/app/components/common/Button";
import Notice from "@/app/components/common/Notice";

export default function PlusPage() {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    async function createCheckout() {
        setLoading(true);
        setError("");

        const response = await fetch("/api/checkout", { method: "POST" });
        const { url, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            setError(error);
            return;
        }

        window.location.href = url;
    }

    return (
        <main className="min-page-height flex flex-col items-center justify-center">
            <section className="max-w-full pb-15 text-center max-lg:px-5">
                <PremiumLogo height={50} width={389} className="block max-w-full h-auto mx-auto" />
                <h1 className="block mx-auto mt-10 text-5xl text-gray-800 font-semibold dark:text-white max-lg:text-4xl max-sm:text-3xl">Get the most out of Share, with <span className="text-amber-400 text-shadow-lg text-shadow-amber-200 dark:text-shadow-amber-200/15">Plus</span></h1>

                <p className="text-lg font-medium mt-5">Upgrade your experience with larger upload limits, longer expiration times &amp; more</p>
            </section>

            {error.length > 0 && <Notice color="red">{error}</Notice>}

            <section className="w-208 grid grid-cols-2 gap-6 mx-auto max-w-full max-lg:px-5 max-md:grid-cols-1">
                <Panel>
                    <div className="flex justify-between items-center border-b border-gray-300 pb-3 mb-3">
                        <h2 className="block text-xl font-semibold text-gray-800 dark:text-white">Free</h2>
                        
                        <div className="flex items-center gap-1">
                            <div className="leading-none text-sm px-1.5 py-1 border border-gray-300 rounded-full bg-gray-100 text-gray-500 font-semibold dark:border-neutral-700 dark:text-neutral-500">£0.00</div>
                            <div className="font-medium text-xs">/ month</div>
                        </div>
                    </div>

                    <ul className="font-medium list-disc pl-4.5 marker:text-gray-800 text-gray-500 dark:marker:text-white dark:text-neutral-500">
                        <li>Max individual upload size of 1GB</li>
                        <li>Max monthly total upload size of 2GB</li>
                        <li>Uploads expire in 24 hours</li>
                    </ul>
                </Panel>

                <Panel>
                    <div className="flex justify-between items-center border-b border-gray-300 pb-3 mb-3">
                        <h2 className="block text-xl font-semibold text-gray-800 dark:text-white">Plus</h2>
                        
                        <div className="flex items-center gap-1">
                            <div className="leading-none text-sm px-1.5 py-1 border border-gray-300 rounded-full bg-gray-100 text-gray-500 font-semibold dark:border-neutral-700 dark:text-neutral-500">£1.00</div>
                            <div className="font-medium text-xs">/ month</div>
                        </div>
                    </div>

                    <ul className="font-medium list-disc pl-4.5 marker:text-gray-800 text-gray-500 pb-3 dark:marker:text-white dark:text-neutral-500">
                        <li>Max individual upload size of 10GB</li>
                        <li>Max monthly total upload size of 20GB</li>
                        <li>Maximum upload expiration of 1 month</li>
                        <li>Custom upload expirations</li>
                        <li>Password protection for uploads</li>
                    </ul>

                    <Button variant="plus" classes="block w-full" loading={loading} onClick={createCheckout}>Subscribe</Button>
                </Panel>
            </section>
        </main>
    );
}