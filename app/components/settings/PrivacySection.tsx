"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";

import Field from "@/app/components/common/Field";
import Button from "@/app/components/common/Button";
import Panel from "@/app/components/common/Panel";
import FieldContainer from "@/app/components/common/FieldContainer";
import Divider from "@/app/components/common/Divider";

export default function PrivacySection({ onClose, onBlock, onError, onWarning, onSuccess }: any) {
    const [hasPassword, setHasPassword] = useState<boolean>(false);
    const [hasTOTP, setHasTOTP] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);

    const [QRCode, setQRCode] = useState<string>("");
    const [TOTPSecret, setTOTPSecret] = useState<string>("");
    const [TOTPCode, setTOTPCode] = useState<string>("");
    const [TOTPConfirmed, setTOTPConfirmed] = useState<boolean>(false);

    const [oldPassword, setOldPassword] = useState<string>("");
    const [newPassword, setNewPassword] = useState<string>("");

    const [deletionIntent, setDeletionIntent] = useState<boolean>(false);

    const [updating, setUpdating] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);
    const [updatingTOTP, setUpdatingTOTP] = useState<boolean>(false);

    const [dataRequestLoading, setDataRequestLoading] = useState<boolean>(false);
    const [dataRequestDisabled, setDataRequestDisabled] = useState<boolean>(false);

    useEffect(() => {
        (async () => {
            setLoading(true);

            const response = await fetch("/api/user/security");
            const { usingPassword, usingTOTP, error }: any = await response.json();

            setLoading(false);

            if (!response.ok) {
                onError(error);
                return;
            }

            setHasPassword(usingPassword);
            setHasTOTP(usingTOTP);
        })();
    }, []);

    async function updatePassword() {
        setUpdating(true);

        const response = await fetch("/api/user/password", {
            method: "PATCH",
            body: JSON.stringify({ oldPassword, newPassword })
        });
        const { success, error }: any = await response.json();

        setUpdating(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        if (!success) {
            onError("Unable to update password. Please try again later.");
            return;
        }

        onSuccess("Your password has been changed.");
    }

    async function deleteAccount() {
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
            onError("Something went wrong");
            return;
        }
        
        window.location.href = "/";
    }

    async function enableTOTP() {
        setUpdatingTOTP(true);

        const response = await fetch("/api/totp", { method: "POST" });
        const { qr, secret, error }: any = await response.json();

        setUpdatingTOTP(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        setQRCode(qr);
        setTOTPSecret(secret);
    }

    async function confirmTOTP() {
        onError("");
        setUpdatingTOTP(true);

        const response = await fetch("/api/totp", {
            method: "PATCH",
            body: JSON.stringify({ secret: TOTPSecret, code: TOTPCode })
        });
        const { success, error }: any = await response.json();

        setUpdatingTOTP(false);

        if (!response.ok || !success) {
            onError(error || "Unable to enable multi-factor authentication. Please try again later.");
            return;
        }

        setQRCode("");
        setTOTPSecret("");
        setTOTPCode("");
        setHasTOTP(true);

        setTOTPConfirmed(true);

        onSuccess("Multi-factor authentication has been enabled.");
    }

    async function disableTOTP() {
        setUpdatingTOTP(true);

        const response = await fetch("/api/totp", { method: "DELETE" });
        const { disabled, error }: any = await response.json();

        setUpdatingTOTP(false);

        if (!response.ok || !disabled) {
            onError(error || "Unable to remove multi-factor authentication. Please try again later.");
            return;
        }

        setQRCode("");
        setHasTOTP(false);
    }

    async function requestData() {
        setDataRequestLoading(true);

        const response = await fetch("/api/user/data");
        const json: any = await response.json();
        
        setDataRequestLoading(false);

        if (!response.ok) {
            onError(json.error);
            return;
        }

        onSuccess("Personal data request sent. Please check your email.");
        setDataRequestDisabled(true);
        
        setTimeout(() => {
            onSuccess("");
        }, 4000);
    }

    useEffect(() => {
        if (!QRCode.length || TOTPConfirmed || hasTOTP) return;
        onBlock(true);
    }, [QRCode, TOTPConfirmed, hasTOTP]);

    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Privacy & Security</strong>

                <FieldContainer label="Data & GDPR">
                    <Button variant="secondary" classes="block w-full min-w-44.5 max-sm:min-w-0" loading={dataRequestLoading} disabled={dataRequestDisabled} onClick={requestData}>{dataRequestDisabled ? "Requested" : "Request Data"}</Button>
                </FieldContainer>

                <Divider />

                {loading ? (
                    <p className="text-sm font-medium">
                        <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                        Loading your invoice history...
                    </p>
                ) : (
                    <>
                        <FieldContainer label={hasPassword ? "Change Password" : "Set Password"}>
                            <div className="space-y-2">
                                {hasPassword && <Field type="password" classes="block w-full" placeholder="Current password" autoComplete="current-password" value={oldPassword} onChange={(e: any) => setOldPassword(e.target.value)} />}
                                <Field type="password" classes="block w-full" placeholder="New password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e: any) => setNewPassword(e.target.value)} />
                            </div>
                        </FieldContainer>

                        <FieldContainer label="Multi-Factor Authentication">
                            {QRCode.length ? (
                                <Panel>
                                    <Image src={QRCode} alt="QR Code" width={160} height={160} className="block w-full aspect-square select-none cursor-pointer" draggable={false} />
                                    <Field defaultValue={TOTPSecret} readOnly={true} classes="block w-full" />
                                    <Field classes="block w-full mt-2" placeholder="Authentication code" autoComplete="one-time-code" maxLength={6} value={TOTPCode} onChange={(e: any) => setTOTPCode(e.target.value.trim())} />
                                    <Button classes="block w-full mt-2" loading={updatingTOTP} disabled={TOTPCode.length < 6} onClick={confirmTOTP}>Verify</Button>
                                </Panel>
                            ) : hasTOTP ? <Button classes="block w-full" variant="destructive" loading={updatingTOTP} onClick={disableTOTP}>Remove TOTP</Button> : <Button classes="block w-full" loading={updatingTOTP} onClick={enableTOTP}>Add TOTP</Button>}
                        </FieldContainer>
                    </>
                )}
            </div>

            <div className="w-full flex gap-3 max-sm:flex-wrap">
                <Button classes="w-1/3 max-sm:grow" loading={updating} onClick={updatePassword}>Save<span className="max-sm:hidden"> Password</span></Button>
                <Button classes="w-1/3 max-sm:grow" variant="secondary" onClick={onClose}>Close</Button>
                <Button classes="w-1/3 max-sm:w-full" variant="destructive" loading={deleting} onClick={deleteAccount}>{deletionIntent ? "Are You Sure?" : "Delete Account"}</Button>
            </div>
        </div>
    );
}