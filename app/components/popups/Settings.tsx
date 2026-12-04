"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faCheck, faCircleNotch, faExclamationCircle, faWarning } from "@fortawesome/free-solid-svg-icons";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import Image from "next/image";
import { AnimatePresence } from "motion/react";

import Popup from "@/app/components/common/Popup";
import Panel from "@/app/components/common/Panel";
import Field from "@/app/components/common/Field";
import Label from "@/app/components/common/Label";
import Button from "@/app/components/common/Button";
import Notice from "@/app/components/common/Notice";
import QRCodeViewer from "@/app/components/popups/QRCodeViewer";

interface Properties {
    onClose: () => void;
}

export default function Settings({ onClose }: Properties) {
    const [section, setSection] = useState<"account"|"general"|"notifications"|"privacy">("account");

    const [details, setDetails] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(true);

    const [name, setName] = useState<string>("");
    const [emailAddress, setEmailAddress] = useState<string>("");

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

    const avatarUploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (updating || deleting || updatingTOTP) return;

        setLoading(true);

        (async () => {
            const response = await fetch("/api/user");
            const json: any = await response.json();

            setDetails(json);
            setLoading(false);
        })();
    }, [updating, deleting, updatingTOTP]);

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
            setSuccess(newPassword.length ? (details?.has_password ? "Password changed successfully" : "Password set successfully") : "Details updated successfully");
            setOldPassword("");
            setNewPassword("");
        } else {
            setError("Something went wrong");
        }
    }, [name, emailAddress, oldPassword, newPassword, details, setUpdating, setError, setWarning, setSuccess]);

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

        setDetails(details);
    }, [setError, setDetails, details]);

    const enableTOTP = useCallback(async () => {
        setUpdatingTOTP(true);

        const response = await fetch("/api/totp", {
            method: "POST",
            body: JSON.stringify({ email: details.email_address })
        });
        const json: any = await response.json();

        setUpdatingTOTP(false);

        setQRCode(json.qr);
    }, [setQRCode, details]);

    const disableTOTP = useCallback(async () => {
        setUpdatingTOTP(true);
        await fetch("/api/totp", { method: "DELETE" });
        setUpdatingTOTP(false);
        setQRCode("");
    }, [setQRCode, setDetails, details]);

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

    const sectionTitle = useMemo(() => {
        switch (section) {
            case "account":
                return "Account Details";
            case "general":
                return "General Settings";
            case "notifications":
                return "Notification Preferences";
            case "privacy":
                return "Privacy & Security";
        }
    }, [section]);

    return (
        <Popup title="Settings" classes="w-200 max-md:w-full" onClose={onClose}>
            <div className="w-full flex gap-3">
                <Panel classes="w-50 h-full shrink-0 flex flex-col justify-between min-h-120">
                    <div className="w-full">
                        <button className={`p-1.75 w-full flex items-center gap-2 rounded cursor-pointer text-left select-none duration-150 ${section === "account" ? "bg-gray-50" : "hover:bg-gray-50"} active:bg-gray-100 active:scale-97`} onClick={() => setSection("account")}>
                            {details?.avatar?.length ? (
                                <div className="border-2 border-white outline outline-gray-300 rounded grid place-items-center">
                                    <Image src={details.avatar} alt="Profile picture" width={30} height={30} className="block object-cover aspect-square" />
                                </div>
                            ) : (
                                <div className="w-9 h-9 border border-gray-300 rounded grid place-items-center">
                                    <FontAwesomeIcon icon={faUser} />
                                </div>
                            )}

                            <div>
                                <strong className="block text-sm leading-none font-semibold text-gray-800">{details?.name ?? "Unknown User"}</strong>
                                <div className={`w-fit text-[0.6rem] uppercase font-medium leading-none px-1 py-0.5 rounded-full border ${details?.subscriptionStartDate ? "border-amber-400 bg-amber-100 text-amber-600" : "border-gray-400 bg-gray-100 text-gray-600"} mt-1`}>{details?.subscriptonStartDate ? "Pro" : "Free"}</div>
                            </div>
                        </button>

                        <SidebarItem text="General" selected={section === "general"} onClick={() => setSection("general")} />
                        <SidebarItem text="Notifications" selected={section === "notifications"} onClick={() => setSection("notifications")} />
                        <SidebarItem text="Privacy & Security" selected={section === "privacy"} onClick={() => setSection("privacy")} />
                    </div>

                    <button className="block w-full p-1.75 rounded mt-1 text-sm text-red-500 font-medium text-left cursor-pointer select-none duration-150 hover:bg-red-50 active:bg-red-100 active:scale-97" onClick={() => {}}>Log out</button>
                </Panel>

                <div className="w-full shrink">
                    <strong className="block mb-1.75 text-lg font-semibold text-gray-800">{sectionTitle}</strong>

                    {section === "account" && (
                        <div className="flex flex-col justify-between gap-3">
                            <div className="space-y-3">
                                <div className="flex gap-3 items-center w-fit select-none">
                                    <div className="border border-dashed border-gray-300 rounded p-1.5">
                                        <Image src={details?.avatar} alt={`${details?.name}'s avatar`} width={70} height={70} className="object-cover aspect-square rounded-xs" draggable={false} />
                                    </div>

                                    <div>
                                        <Button classes="block w-fit" padding="px-3.25 py-2.5" onClick={() => avatarUploader.current?.click()}>Change</Button>
                                        <p className="text-xs font-medium mt-1.25">Max: 350MB &middot; PNG, JPEG, GIF &amp; WEBP</p>
                                    </div>

                                    <input type="file" ref={avatarUploader} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                                </div>

                                <SettingsFieldContainer label="Name">
                                    <Field classes="block w-full" defaultValue={details?.name ?? ""} onChange={(e: any) => setName(e.target.value)} />
                                </SettingsFieldContainer>

                                <SettingsFieldContainer label="Email Address">
                                    <Field classes="block w-full" defaultValue={details?.email_address ?? ""} onChange={(e: any) => setEmailAddress(e.target.value)} />
                                </SettingsFieldContainer>
                            </div>

                            <div className="w-full flex gap-3">
                                <Button classes="w-1/2" loading={updating} onClick={updateDetails}>Save Changes</Button>
                                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Cancel</Button>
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