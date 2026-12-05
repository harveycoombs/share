"use client";
import { useState, useCallback } from "react";
import Image from "next/image";

import Field from "@/app/components/common/Field";
import Button from "@/app/components/common/Button";
import FieldContainer from "@/app/components/common/FieldContainer";

export default function PrivacySection({ onClose, onError, onWarning, onSuccess }: any) {
    const [name, setName] = useState<string>("");
    const [emailAddress, setEmailAddress] = useState<string>("");
    const [avatar, setAvatar] = useState<string>("");
    const [subscriptionStartDate, setSubscriptionStartDate] = useState<Date|null>(null);
    const [hasPassword, setHasPassword] = useState<boolean>(false);
    const [hasTOTP, setHasTOTP] = useState<boolean>(false);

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
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800">Privacy & Security</strong>

                <FieldContainer label={hasPassword ? "Change Password" : "Set Password"}>
                    <div className="space-y-2">
                        {hasPassword && <Field type="password" classes="block w-full" placeholder="Current password" autoComplete="current-password" value={oldPassword} onChange={(e: any) => setOldPassword(e.target.value)} />}
                        <Field type="password" classes="block w-full" placeholder="New password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e: any) => setNewPassword(e.target.value)} />
                    </div>
                </FieldContainer>

                <FieldContainer label="Multi-Factor Authentication">
                    {QRCode.length ? (
                        <div className="flex flex-col">
                            <Image src={QRCode} alt="QR Code" width={160} height={160} className="block mx-auto select-none cursor-pointer" draggable={false} onClick={() => setQRCodePopupVisibility(true)} />
                            <div className="text-xs font-medium text-center text-gray-500">Scan the QR code with your TOTP authenticator app (Google Authenticator, Authy, Duo, etc.)</div>
                        </div>
                    ) : hasTOTP ? <Button classes="block w-fit" variant="destructive" loading={updatingTOTP} onClick={disableTOTP}>Remove TOTP</Button> : <Button classes="block w-full" loading={updatingTOTP} onClick={enableTOTP}>Add TOTP</Button>}
                </FieldContainer>

                <FieldContainer label="Data & GDPR">
                    <Button variant="secondary" classes="block w-full min-w-44.5" loading={dataRequestLoading} onClick={requestData}>Request Data</Button>
                </FieldContainer>
            </div>

            <div className="w-full flex gap-3">
                <Button classes="w-1/3" loading={updating}>Save Changes</Button>
                <Button classes="w-1/3" variant="secondary" onClick={onClose}>Cancel</Button>
                <Button classes="w-1/3" variant="destructive" onClick={deleteAccount}>{deletionIntent ? "Are You Sure?" : "Delete Account"}</Button>
            </div>
        </div>
    );
}