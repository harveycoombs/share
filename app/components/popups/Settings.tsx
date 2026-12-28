"use client";
import { useState, useContext, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch, faChartPie, faReceipt, faBell, faLock, faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import { AnimatePresence } from "motion/react";
import Image from "next/image";

import Popup from "@/app/components/common/Popup";
import Panel from "@/app/components/common/Panel";
import Notice from "@/app/components/common/Notice";
import Pill from "@/app/components/common/Pill";
import { UserContext } from "@/app/context/UserContext";

import AccountSection from "@/app/components/settings/AccountSection";
import UsageSection from "@/app/components/settings/UsageSection";
import SubscriptionSection from "@/app/components/settings/SubscriptionSection";
import NotificationsSection from "@/app/components/settings/NotificationsSection";
import PrivacySection from "@/app/components/settings/PrivacySection";

interface Properties {
    onClose: () => void;
}

export default function Settings({ onClose }: Properties) {
    const router = useRouter();
    const user = useContext(UserContext);

    const [section, setSection] = useState<"account"|"usage"|"subscription"|"notifications"|"privacy">("account");
    const [error, setError] = useState<string>("");
    const [warning, setWarning] = useState<string|React.ReactNode>("");
    const [success, setSuccess] = useState<string>("");
    const [loggingOut, setLoggingOut] = useState<boolean>(false);

    const [closureBlocked, setClosureBlocked] = useState<boolean>(false);
    const [TOTPWarningOpen, setTOTPWarningOpen] = useState<boolean>(false);

    const logout = useCallback(async () => {
        setLoggingOut(true);
        await fetch("/api/user/session", { method: "DELETE" });

        setLoggingOut(false);
        router.refresh();
    }, []);

    return user ? (
        <>
            <Popup title="Settings" classes="w-200 max-md:w-full" onClose={closureBlocked ? () => setTOTPWarningOpen(true) : onClose}>
                {success.length > 0 && <Notice color="green" classes="mt-3">{success}</Notice>}
                {warning && warning != "" && <Notice color="amber" classes="mt-3">{warning}</Notice>}
                {error.length > 0 && <Notice color="red" classes="mt-3">{error}</Notice>}

                <div className="w-full flex gap-3 pt-3">
                    <Panel classes="w-50 h-full shrink-0 flex flex-col justify-between min-h-120 max-sm:w-fit">
                        <div className="w-full">
                            <button
                                className={`p-1.75 w-full flex items-center gap-2 rounded cursor-pointer text-left select-none duration-150 ${section === "account" ? "bg-gray-50 dark:bg-neutral-900" : "hover:bg-gray-50 dark:hover:bg-neutral-900"} active:bg-gray-100 dark:active:bg-neutral-800 active:scale-97`} 
                                onClick={() => setSection("account")}
                            >
                                {user.avatar?.length ? (
                                    <div className="border-2 border-white outline outline-gray-300 rounded grid place-items-center dark:border-neutral-950 dark:outline-neutral-700">
                                        <Image src={user.avatar} alt="Profile picture" width={30} height={30} className="block object-cover aspect-square rounded-xs" />
                                    </div>
                                ) : (
                                    <div className="w-9 h-9 border border-gray-300 rounded grid place-items-center dark:border-neutral-700">
                                        <FontAwesomeIcon icon={faUser} />
                                    </div>
                                )}

                                <div className="max-sm:hidden">
                                    <strong className="block text-sm leading-none font-semibold text-gray-800 dark:text-white">{user.name ?? "Unknown User"}</strong>
                                    <Pill text={user.subscriptionStartDate ? "Plus" : "Free"} color={user.subscriptionStartDate ? "amber" : "gray"} classes="!text-[0.625rem] mt-0.5" />
                                </div>
                            </button>

                            <SidebarItem icon={faChartPie} text="Usage" selected={section === "usage"} onClick={() => setSection("usage")} />
                            <SidebarItem icon={faReceipt} text="Subscription" selected={section === "subscription"} onClick={() => setSection("subscription")} />
                            <SidebarItem icon={faBell} text="Notifications" selected={section === "notifications"} onClick={() => setSection("notifications")} />
                            <SidebarItem icon={faLock} text="Privacy & Security" selected={section === "privacy"} onClick={() => setSection("privacy")} />
                        </div>

                        <button className="block w-full p-1.75 rounded mt-1 text-sm text-red-500 font-medium text-left cursor-pointer select-none duration-150 hover:bg-red-50 active:bg-red-100 active:scale-97 dark:hover:bg-red-500/15 dark:active:bg-red-500/25 max-sm:py-3" onClick={logout}>
                            {loggingOut ? <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25 block max-sm:text-xl max-sm:w-fit max-sm:mx-auto" /> : (
                                <span className="block sm:hidden mr-1.25 w-fit mx-auto">
                                    <FontAwesomeIcon icon={faRightFromBracket} className="text-xl" />
                                </span>
                            )}
                            <span className="max-sm:hidden">Sign{loggingOut && "ing"} out</span>
                        </button>
                    </Panel>

                    <div className="w-full min-w-0 shrink">
                        {section === "account" && <AccountSection onClose={onClose} onError={setError} onWarning={setWarning} onSuccess={setSuccess} />}
                        {section === "usage" && <UsageSection onClose={onClose} onError={setError} />}
                        {section === "subscription" && <SubscriptionSection onClose={onClose} onError={setError} onWarning={setWarning} onSuccess={setSuccess} />}
                        {section === "notifications" && <NotificationsSection onClose={onClose} onError={setError} onSuccess={setSuccess} />}
                        {section === "privacy" && <PrivacySection onClose={onClose} onError={setError} onWarning={setWarning} onSuccess={setSuccess} onBlock={setClosureBlocked} />}
                    </div>
                </div>
            </Popup>

            <AnimatePresence>
                {TOTPWarningOpen && (
                    <Popup title="Unconfirmed MFA Setup" onClose={() => setTOTPWarningOpen(false)}>
                        <div className="w-80 max-w-full">
                            <strong className="block text-center text-lg font-semibold mt-5 text-gray-800 dark:text-white">Confirm your TOTP setup before continuing</strong>

                            <p className="font-medium text-sm text-center text-gray-400 my-1 dark:text-zinc-500">To close settings, you must confirm your TOTP setup by entering the code shown on your device.</p>
                            <p className="font-medium text-sm text-center text-gray-400 dark:text-zinc-500">By exiting, you risk losing access to your account.</p>
                        </div>
                    </Popup>
                )}
            </AnimatePresence>
        </>
    ) : null;
}

function SidebarItem({ text, icon, selected, onClick }: any) {
    return (
        <button 
            className={`block w-full p-1.75 rounded mt-1 text-sm text-gray-500 font-medium text-left cursor-pointer select-none duration-150 dark:text-neutral-500 ${selected ? "bg-gray-50 dark:bg-neutral-900" : "hover:bg-gray-50 dark:hover:bg-neutral-900"} active:bg-gray-100 dark:active:bg-neutral-800 active:scale-97 max-sm:py-3`} 
            onClick={onClick}
        >
            <span className="block sm:hidden w-fit mx-auto">
                <FontAwesomeIcon icon={icon} className="text-xl" />
            </span>

            <span className="max-sm:hidden">{text}</span>
        </button>
    );
}