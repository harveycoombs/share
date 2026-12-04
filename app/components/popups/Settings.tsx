"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faCheck, faCircleNotch, faExclamationCircle, faWarning, faEllipsis } from "@fortawesome/free-solid-svg-icons";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import Image from "next/image";
import { AnimatePresence } from "motion/react";

import Popup from "@/app/components/common/Popup";
import Panel from "@/app/components/common/Panel";
import Field from "@/app/components/common/Field";
import Label from "@/app/components/common/Label";
import Button from "@/app/components/common/Button";
import Notice from "@/app/components/common/Notice";
import Switch from "@/app/components/common/Switch";
import QRCodeViewer from "@/app/components/popups/QRCodeViewer";

interface Properties {
    onClose: () => void;
}

export default function Settings({ onClose }: Properties) {
    const [section, setSection] = useState<"account"|"general"|"subscription"|"notifications"|"privacy">("account");

    const [name, setName] = useState<string>("");
    const [emailAddress, setEmailAddress] = useState<string>("");
    const [avatar, setAvatar] = useState<string>("");
    const [subscriptionStartDate, setSubscriptionStartDate] = useState<Date|null>(null);
    const [hasPassword, setHasPassword] = useState<boolean>(false);
    const [hasTOTP, setHasTOTP] = useState<boolean>(false);

    const [loading, setLoading] = useState<boolean>(true);

    const [autoRenew, setAutoRenew] = useState<boolean>(true);

    const [QRCode, setQRCode] = useState<string>("");
    const [QRCodePopupIsVisible, setQRCodePopupVisibility] = useState<boolean>(false);

    const [oldPassword, setOldPassword] = useState<string>("");
    const [newPassword, setNewPassword] = useState<string>("");

    const [error, setError] = useState<string>("");
    const [warning, setWarning] = useState<string>("");
    const [success, setSuccess] = useState<string>("");

    const [deletionIntent, setDeletionIntent] = useState<boolean>(false);

    const [updating, setUpdating] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);
    const [updatingTOTP, setUpdatingTOTP] = useState<boolean>(false);

    const [dataRequestLoading, setDataRequestLoading] = useState<boolean>(false);

    const [subscription, setSubscription] = useState<any>();
    const [invoices, setInvoices] = useState<any[]>([]);
    const [subscriptionLoading, setSubscriptionLoading] = useState<boolean>(false);

    const avatarUploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (updating || deleting || updatingTOTP) return;

        getAccount();
        getSubscription();
    }, [updating, deleting, updatingTOTP]);

    async function getAccount() {
        setLoading(true);

        const response = await fetch("/api/user");
        const { name, email_address, avatar, subscription_start_date, has_password, has_totp, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            setError(error);
            return;
        }

        setName(name);
        setEmailAddress(email_address);
        setAvatar(avatar);
        setSubscriptionStartDate(subscription_start_date?.length ? new Date(subscription_start_date) : null);
        setHasPassword(has_password);
        setHasTOTP(has_totp);
    }

    async function getSubscription() {
        setSubscription(null);
        setInvoices([]);
        setSubscriptionLoading(true);

        const response = await fetch("/api/user/subscription");
        const { subscription, invoices, error }: any = await response.json();

        setSubscriptionLoading(false);

        if (!response.ok) {
            setError(error);
            return;
        }

        setSubscription(subscription);
        setInvoices(invoices);
    }

    const updateDetails = useCallback(async () => {
        setUpdating(true);
        setError("");
        setWarning("");
        setSuccess("");

        const response = await fetch("/api/user", {
            method: "PATCH",
            body: JSON.stringify({ name, emailAddress, oldPassword, newPassword })
        });

        const json: any = await response.json();

        setUpdating(false);

        if (!response.ok) {
            (response.status === 400 || response.status === 401 || response.status === 409 ? setWarning : setError)(json.error ?? "Something went wrong");
            return;
        }

        if (json.updated) {
            setSuccess(newPassword.length ? (hasPassword ? "Password changed successfully" : "Password set successfully") : "Details updated successfully");
            setOldPassword("");
            setNewPassword("");
        } else {
            setError("Something went wrong");
        }
    }, [name, emailAddress, oldPassword, newPassword, setUpdating, setError, setWarning, setSuccess]);

    const deleteAccount = useCallback(async () => {
        if (!deletionIntent) {
            setDeletionIntent(true);
            return;
        }

        const response = await fetch("/api/user", {
            method: "DELETE"
        });

        const json: any = await response.json();

        setDeleting(false);

        if (!json.deleted) {
            setError("Something went wrong");
            return;
        }
        
        window.location.href = "/";
    }, [setDeleting, setError]);

    const handleAvatarUpload = useCallback(async (e: any) => {
        const file = e.target.files[0];

        if (!file) return;

        const data = new FormData();
        data.append("files", file);

        const response = await fetch("/api/user/avatar", {
            method: "PUT",
            body: data
        });

        const json: any = await response.json();

        if (!json.uploaded) {
            setError("Something went wrong");
            return;
        }

        setAvatar(avatar);
    }, [setError, avatar, setAvatar]);

    const enableTOTP = useCallback(async () => {
        setUpdatingTOTP(true);

        const response = await fetch("/api/totp", {
            method: "POST",
            body: JSON.stringify({ email: emailAddress })
        });
        const json: any = await response.json();

        setUpdatingTOTP(false);

        setQRCode(json.qr);
    }, [setQRCode]);

    const disableTOTP = useCallback(async () => {
        setUpdatingTOTP(true);
        await fetch("/api/totp", { method: "DELETE" });
        setUpdatingTOTP(false);
        setQRCode("");
    }, [setQRCode]);

    const requestData = useCallback(async () => {
        setDataRequestLoading(true);

        const response = await fetch("/api/user/data");
        const json: any = await response.json();
        
        setDataRequestLoading(false);

        if (!response.ok) {
            setError(json.error);
            return;
        }

        setSuccess("Personal data request sent. Please check your email.");
        
        setTimeout(() => {
            setSuccess("");
        }, 4000);
    }, []);

    return (
        <Popup title="Settings" classes="w-200 max-md:w-full" onClose={onClose}>
            <div className="w-full flex gap-3 pt-3">
                <Panel classes="w-50 h-full shrink-0 flex flex-col justify-between min-h-120">
                    <div className="w-full">
                        <button
                            className={`p-1.75 w-full flex items-center gap-2 rounded cursor-pointer text-left select-none duration-150 ${section === "account" ? "bg-gray-50" : "hover:bg-gray-50"} active:bg-gray-100 active:scale-97`} 
                            onClick={() => setSection("account")}
                        >
                            {avatar?.length ? (
                                <div className="border-2 border-white outline outline-gray-300 rounded grid place-items-center">
                                    <Image src={avatar} alt="Profile picture" width={30} height={30} className="block object-cover aspect-square" />
                                </div>
                            ) : (
                                <div className="w-9 h-9 border border-gray-300 rounded grid place-items-center">
                                    <FontAwesomeIcon icon={faUser} />
                                </div>
                            )}

                            <div>
                                <strong className="block text-sm leading-none font-semibold text-gray-800">{name ?? "Unknown User"}</strong>
                                <div className={`w-fit text-[0.6rem] uppercase font-medium leading-none px-1 py-0.5 rounded-full border ${subscriptionStartDate ? "border-amber-400 bg-amber-100 text-amber-600" : "border-gray-400 bg-gray-100 text-gray-600"} mt-1`}>
                                    {subscriptionStartDate ? "Pro" : "Free"}
                                </div>
                            </div>
                        </button>

                        <SidebarItem text="General" selected={section === "general"} onClick={() => setSection("general")} />
                        <SidebarItem text="Subscription" selected={section === "subscription"} onClick={() => setSection("subscription")} />
                        <SidebarItem text="Notifications" selected={section === "notifications"} onClick={() => setSection("notifications")} />
                        <SidebarItem text="Privacy & Security" selected={section === "privacy"} onClick={() => setSection("privacy")} />
                    </div>

                    <button className="block w-full p-1.75 rounded mt-1 text-sm text-red-500 font-medium text-left cursor-pointer select-none duration-150 hover:bg-red-50 active:bg-red-100 active:scale-97" onClick={() => {}}>Log out</button>
                </Panel>

                <div className="w-full shrink">
                    {section === "account" && (
                        <div className="flex flex-col justify-between gap-3 h-full">
                            <div className="space-y-3">
                                <strong className="block text-lg font-semibold text-gray-800">Account Details</strong>

                                <div className="flex gap-3 items-center w-fit select-none">
                                    <div className="border border-dashed border-gray-300 rounded p-1.5">
                                        <Image src={avatar} alt={`${name}'s avatar`} width={70} height={70} className="object-cover aspect-square rounded-xs" draggable={false} />
                                    </div>

                                    <div>
                                        <Button classes="block w-fit" padding="px-3.25 py-2.5" onClick={() => avatarUploader.current?.click()}>Change</Button>
                                        <p className="text-xs font-medium mt-1.25">Max: 350MB &middot; PNG, JPEG, GIF &amp; WEBP</p>
                                    </div>

                                    <input type="file" ref={avatarUploader} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                                </div>

                                <Divider />

                                <SettingsFieldContainer label="Name">
                                    <Field classes="block w-full" defaultValue={name ?? ""} onChange={(e: any) => setName(e.target.value)} />
                                </SettingsFieldContainer>

                                <SettingsFieldContainer label="Email Address">
                                    <Field classes="block w-full" defaultValue={emailAddress ?? ""} onChange={(e: any) => setEmailAddress(e.target.value)} />
                                </SettingsFieldContainer>
                            </div>

                            <div className="w-full flex gap-3">
                                <Button classes="w-1/2" loading={updating} onClick={updateDetails}>Save Changes</Button>
                                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Cancel</Button>
                            </div>
                        </div>
                    )}

                    {section === "general" && (
                        <div className="flex flex-col justify-between gap-3 h-full">
                            <div className="space-y-3">
                                <strong className="block text-lg font-semibold text-gray-800">General Settings</strong>
                            </div>
                        </div>
                    )}

                    {section === "subscription" && (
                        <div className="flex flex-col justify-between gap-3 h-full">
                            <div className="space-y-3">
                                <strong className="block text-lg font-semibold text-gray-800">Subscription &amp; Billing</strong>

                                <Panel classes="flex justify-between items-center">
                                    <div>
                                        <strong className="block text-gray-800 font-semibold">{subscription ? "Plus" : "Free"}</strong>
                                        {subscription && <p className="block text-sm font-medium">Subscribed on {new Date(subscription.created * 1000).toLocaleDateString(undefined, { year: "numeric", day: "numeric", month: "short" })} &middot; Renews at $2.00/month</p>}
                                    </div>

                                    <button className="text-lg cursor-pointer py-2 pl-2">
                                        <FontAwesomeIcon icon={faEllipsis} />
                                    </button>
                                </Panel>

                                {subscription && (
                                    <SettingsFieldContainer label="Auto-Renew">
                                        <Switch on={autoRenew} onChange={(checked: boolean) => setAutoRenew(checked)} classes="ml-auto mr-0" />
                                    </SettingsFieldContainer>
                                )}

                                <Divider />

                                <strong className="block font-semibold text-gray-800">Invoices</strong>


                            </div>
                        </div>
                    )}

                    {section === "notifications" && (
                        <div className="flex flex-col justify-between gap-3 h-full">
                            <div className="space-y-3">
                                <strong className="block text-lg font-semibold text-gray-800">Notification Preferences</strong>
                            </div>
                        </div>
                    )}

                    {section === "privacy" && (
                        <div className="flex flex-col justify-between gap-3 h-full">
                            <div className="space-y-3">
                                <strong className="block text-lg font-semibold text-gray-800">Privacy & Security</strong>

                                <SettingsFieldContainer label={hasPassword ? "Change Password" : "Set Password"}>
                                    <div className="space-y-2">
                                        {hasPassword && <Field type="password" classes="block w-full" placeholder="Current password" autoComplete="current-password" value={oldPassword} onChange={(e: any) => setOldPassword(e.target.value)} />}
                                        <Field type="password" classes="block w-full" placeholder="New password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e: any) => setNewPassword(e.target.value)} />
                                    </div>
                                </SettingsFieldContainer>

                                <SettingsFieldContainer label="Multi-Factor Authentication">
                                    {QRCode.length ? (
                                        <div className="flex flex-col">
                                            <Image src={QRCode} alt="QR Code" width={160} height={160} className="block mx-auto select-none cursor-pointer" draggable={false} onClick={() => setQRCodePopupVisibility(true)} />
                                            <div className="text-xs font-medium text-center text-gray-500">Scan the QR code with your TOTP authenticator app (Google Authenticator, Authy, Duo, etc.)</div>
                                        </div>
                                    ) : hasTOTP ? <Button classes="block w-fit" variant="destructive" loading={updatingTOTP} onClick={disableTOTP}>Remove TOTP</Button> : <Button classes="block w-full" loading={updatingTOTP} onClick={enableTOTP}>Add TOTP</Button>}
                                </SettingsFieldContainer>

                                <SettingsFieldContainer label="Data & GDPR">
                                    <Button variant="secondary" classes="block w-full min-w-44.5" loading={dataRequestLoading} onClick={requestData}>Request Data</Button>
                                </SettingsFieldContainer>
                            </div>

                            <div className="w-full flex gap-3">
                                <Button classes="w-1/3" loading={updating} onClick={updateDetails}>Save Changes</Button>
                                <Button classes="w-1/3" variant="secondary" onClick={onClose}>Cancel</Button>
                                <Button classes="w-1/3" variant="destructive" onClick={deleteAccount}>{deletionIntent ? "Are You Sure?" : "Delete Account"}</Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Popup>
    );
}

function SidebarItem({ text, selected, onClick }: any) {
    return (
        <button 
            className={`block w-full p-1.75 rounded mt-1 text-sm text-gray-500 font-medium text-left cursor-pointer select-none duration-150 ${selected ? "bg-gray-50" : "hover:bg-gray-50"} active:bg-gray-100 active:scale-97`} 
            onClick={onClick}
        >
            {text}
        </button>
    );
}

function Divider() {
    return <hr className="block w-full border-b border-t-0 border-gray-300" />;
}

function SettingsFieldContainer({ label, children }: any) {
     return (
          <div className="w-full flex justify-between items-center gap-5">
               <Label classes="w-1/2">{label}</Label>
               <div className="w-1/2">{children}</div>
          </div>
     );
}

function SettingsSectionTab({ name, selected = false, ...rest }: any) {
    return <div className={`py-1.5 px-2.5 border-b-3 translate-y-px text-sm select-none ${selected ? "border-blue-500 text-blue-500" : "border-transparent text-gray-400/75"} font-medium cursor-pointer duration-150 hover:border-blue-500 hover:text-blue-500`} {...rest}>{name}</div>;
}