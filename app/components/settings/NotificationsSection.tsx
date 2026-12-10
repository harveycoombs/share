"use client";
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";

import Button from "@/app/components/common/Button";
import FieldContainer from "@/app/components/common/FieldContainer";
import Switch from "@/app/components/common/Switch";

export default function NotificationsSection({ onClose, onError, onSuccess }: any) {
    const [loading, setLoading] = useState<boolean>(false);
    const [updating, setUpdating] = useState<boolean>(false);
    const [emailAddressChanges, setEmailAddressChanges] = useState<boolean>(false);
    const [passwordChanges, setPasswordChanges] = useState<boolean>(false);
    const [MFAChanges, setMFAChanges] = useState<boolean>(false);

    useEffect(() => {
        setLoading(true);

        (async () => {
            const response = await fetch("/api/user/notifications");
            const { preferences, error }: any = await response.json();

            setLoading(false);

            if (!response.ok) {
                onError(error);
                return;
            }

            setEmailAddressChanges(preferences.email_address_changes);
            setPasswordChanges(preferences.password_changes);
            setMFAChanges(preferences.mfa_changes);
        })();
    }, []);

    async function updatePreferences() {
        setUpdating(true);

        const response = await fetch("/api/user/notifications", {
            method: "PATCH",
            body: JSON.stringify({ emailAddressChanges, passwordChanges, MFAChanges })
        });
        const { success, error }: any = await response.json();

        setUpdating(false);

        if (error?.length || !success) {
            onError(error || "Unable to update notification preferences. Please try again later.");
            return;
        }

        onSuccess("Your preferences have been updated.");

        setTimeout(() => {
            onSuccess("");
        }, 2500);
    }

    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            {loading ? (
                <p className="text-sm font-medium">
                    <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                    Loading your notification preferences...
                </p>
            ) : (            
                <div className="space-y-3">
                    <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Notification Preferences</strong>

                    <FieldContainer label="Email Address Changes">
                        <Switch on={emailAddressChanges} onChange={setEmailAddressChanges} classes="ml-auto mr-0" />
                    </FieldContainer>

                    <FieldContainer label="Password Changes">
                        <Switch on={passwordChanges} onChange={setPasswordChanges} classes="ml-auto mr-0" />
                    </FieldContainer>

                    <FieldContainer label="MFA Changes">
                        <Switch on={MFAChanges} onChange={setMFAChanges} classes="ml-auto mr-0" />
                    </FieldContainer>
                </div>
            )}

            <div className="w-full flex gap-3">
                <Button classes="w-1/2" disabled={loading} loading={updating} onClick={updatePreferences}>Save<span className="max-sm:hidden"> Changes</span></Button>
                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Close</Button>
            </div>
        </div>
    );
}