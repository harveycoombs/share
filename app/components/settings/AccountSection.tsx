"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";
import { faUser } from "@fortawesome/free-regular-svg-icons";

import Field from "@/app/components/common/Field";
import Button from "@/app/components/common/Button";
import Divider from "@/app/components/common/Divider";
import FieldContainer from "@/app/components/common/FieldContainer";
import { checkEmailFormatIsValid } from "@/lib/utils";

export default function AccountSection({ onClose, onError, onWarning, onSuccess }: any) {
    const [name, setName] = useState<string>("");
    const [emailAddress, setEmailAddress] = useState<string>("");
    const [avatar, setAvatar] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(false);
    const [updating, setUpdating] = useState<boolean>(false);
    const [resending, setResending] = useState<boolean>(false);

    const avatarUploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        getAccount();
    }, []);

    async function getAccount() {
        setLoading(true);

        const response = await fetch("/api/user");
        const { name, email_address, avatar, status, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        setName(name);
        setEmailAddress(email_address);
        setAvatar(avatar ?? "");

        if (!status) {
            onWarning(<span>Your email address is unverified &mdash; <button className="underline cursor-pointer" disabled={resending} onClick={resendVerificationEmail}>Resend{resending && "ing..."}</button></span>);
        }
    }

    async function updateDetails() {
        setUpdating(true);
        onError("");
        onWarning("");
        onSuccess("");

        if (!emailAddress.length) {
            onWarning("Please provide an email address before continuing.");
            setUpdating(false);
            return;
        }

        if (!name.length) {
            onWarning("Please provide a name before continuing.");
            setUpdating(false);
            return;
        }

        if (!checkEmailFormatIsValid(emailAddress)) {
            onWarning("Invalid email address format.");
            setUpdating(false);
            return;
        }

        const response = await fetch("/api/user", {
            method: "PATCH",
            body: JSON.stringify({ name, emailAddress })
        });

        const { error }: any = await response.json();

        setUpdating(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        onSuccess("Your details have been updated.");
        getAccount();
    }

    async function handleAvatarUpload(e: any) {
        const file = e.target.files[0];

        if (!file) return;

        const data = new FormData();
        data.append("files", file);

        const response = await fetch("/api/user/avatar", {
            method: "PUT",
            body: data
        });

        const { uploaded, url }: any = await response.json();

        if (!uploaded) {
            onError("Something went wrong");
            return;
        }

        setAvatar(url);
    }

    async function resendVerificationEmail() {
        setResending(true);

        const response = await fetch("/api/user/verify/send", { method: "PATCH" });
        const { success, error }: any = await response.json();

        setResending(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        if (!success) {
            onError("Unable to send email. Please check your email address and try again.");
            return;
        }

        onSuccess("A verification link has been sent to your email address.");
        onWarning("");
    }

    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Account Details</strong>

                {loading ? (
                    <p className="text-sm font-medium">
                        <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                        Loading your account details...
                    </p>
                ) : (
                    <>
                        <div className="flex gap-3 items-center w-fit select-none">
                            <div className="border border-dashed border-gray-300 rounded p-1.5 dark:border-neutral-700">
                                {avatar.length ? (
                                    <Image 
                                        src={avatar} 
                                        alt={`${name}'s avatar`} 
                                        width={70} 
                                        height={70} 
                                        className="object-cover aspect-square rounded-xs" 
                                        draggable={false} 
                                    />
                                ) : (
                                    <div className="w-17.5 h-17.5 rounded-xs grid place-items-center text-3xl bg-gray-50 text-gray-300 dark:border-neutral-950 dark:bg-neutral-900 dark:text-neutral-600">
                                        <FontAwesomeIcon icon={faUser} />
                                    </div>
                                )}
                            </div>

                            <div>
                                <Button classes="block w-fit" padding="px-3.25 py-2.5" onClick={() => avatarUploader.current?.click()}>Change</Button>
                                <p className="text-xs font-medium mt-1.25">Max: 350MB &middot; PNG, JPEG, GIF &amp; WEBP</p>
                            </div>

                            <input type="file" ref={avatarUploader} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                        </div>

                        <Divider />

                        <FieldContainer label="Name">
                            <Field classes="block w-full" defaultValue={name ?? ""} onChange={(e: any) => setName(e.target.value)} />
                        </FieldContainer>

                        <FieldContainer label="Email Address">
                            <Field classes="block w-full" defaultValue={emailAddress ?? ""} onChange={(e: any) => setEmailAddress(e.target.value)} />
                        </FieldContainer>                    
                    </>
                )}
            </div>

            <div className="w-full flex gap-3">
                <Button classes="w-1/2" loading={updating} onClick={updateDetails}>Save<span className="max-sm:hidden"> Changes</span></Button>
                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Close</Button>
            </div>
        </div>        
    );
}