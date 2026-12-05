"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";

import Field from "@/app/components/common/Field";
import Button from "@/app/components/common/Button";
import Divider from "@/app/components/common/Divider";
import FieldContainer from "@/app/components/common/FieldContainer";
import { checkEmailFormatIsValid } from "@/lib/utils";

export default function AccountSection({ onClose, onError, onWarning, onSuccess }: any) {
    const [name, setName] = useState<string>("");
    const [emailAddress, setEmailAddress] = useState<string>("");
    const [avatar, setAvatar] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(true);
    const [updating, setUpdating] = useState<boolean>(true);

    const avatarUploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        getAccount();
    }, []);

    async function getAccount() {
        setLoading(true);

        const response = await fetch("/api/user");
        const { name, email_address, avatar, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            onError(error);
            return;
        }

        setName(name);
        setEmailAddress(email_address);
        setAvatar(avatar);
    }

    async function updateDetails() {
        setUpdating(true);
        onError("");
        onWarning("");
        onSuccess("");

        if (!emailAddress.length) {
            onWarning("Please provide an email address before continuing.");
            return;
        }

        if (!name.length) {
            onWarning("Please provide a name before continuing.");
        }

        if (!checkEmailFormatIsValid(emailAddress)) {
            onWarning("Invalid email address format.");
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

        const json: any = await response.json();

        if (!json.uploaded) {
            onError("Something went wrong");
            return;
        }

        setAvatar(avatar);
    }

    return (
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

                <FieldContainer label="Name">
                    <Field classes="block w-full" defaultValue={name ?? ""} onChange={(e: any) => setName(e.target.value)} />
                </FieldContainer>

                <FieldContainer label="Email Address">
                    <Field classes="block w-full" defaultValue={emailAddress ?? ""} onChange={(e: any) => setEmailAddress(e.target.value)} />
                </FieldContainer>
            </div>

            <div className="w-full flex gap-3">
                <Button classes="w-1/2" loading={loading} onClick={updateDetails}>Save Changes</Button>
                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Cancel</Button>
            </div>
        </div>        
    );
}