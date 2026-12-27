"use client";
import { useEffect, useRef, useState } from "react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faExclamationCircle } from "@fortawesome/free-solid-svg-icons";

import Popup from "@/app/components/common/Popup";
import Label from "@/app/components/common/Label";
import Field from "@/app/components/common/Field";
import TextBox from "@/app/components/common/TextBox";
import Button from "@/app/components/common/Button";
import Notice from "@/app/components/common/Notice";

interface Properties {
    onClose: () => void;
}

export default function DCMAForm({ onClose }: Properties) {
    const captchaRef = useRef<any>(null);

    const [name, setName] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [description, setDescription] = useState<string>("");
    const [organisation, setOrganisation] = useState<string>("");
    const [captchaToken, setCaptchaToken] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(false);
    const [success, setSuccess] = useState<boolean|null>(null);
    const [countdown, setCountdown] = useState<number>(5);

    async function submit() {
        if (!name.length || !email.length || !organisation.length || !description.length || !captchaToken.length) {
            setSuccess(false);
            return;
        }

        setSuccess(null);
        setLoading(true);

        const response = await fetch("/api/dmca", {
            method: "POST",
            body: JSON.stringify({ name, email, organisation, description, captchaToken })
        });

        const json: any = await response.json();

        setLoading(false);

        if (!response.ok || !json.success) {
            setSuccess(false);
            setCaptchaToken("");
            captchaRef.current?.resetCaptcha();
            return;
        }

        setSuccess(true);
    }

    useEffect(() => {
        if (!success) return;

        const interval = setInterval(() => {
            const newCountdown = countdown - 1;
            setCountdown(newCountdown);

            if (newCountdown <= 0) {
                clearInterval(interval);
                onClose();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [success, countdown]);

    return (
        <Popup title="New DMCA Takedown Request" onClose={onClose}>
            <div className="w-75.5 max-w-full">
                {success === false && <Notice color="red" classes="mt-2.75"><FontAwesomeIcon icon={faExclamationCircle} className="mr-1.5" />Something went wrong</Notice>}

                <Label classes="block w-full mt-2.75">Name</Label>
                <Field classes="block w-full" warning={success === false && !name.length} onInput={(e: any) => setName(e.target.value)} />

                <Label classes="block w-full mt-2.75">Organisation</Label>
                <Field classes="block w-full" warning={success === false && !organisation.length} onInput={(e: any) => setOrganisation(e.target.value)} />

                <Label classes="block w-full mt-2.75">Email Address</Label>
                <Field type="email" classes="block w-full" warning={success === false && !email.length} onInput={(e: any) => setEmail(e.target.value)} />

                <Label classes="block w-full mt-2.75">Summary</Label>
                <TextBox classes="block w-full max-h-50 min-h-10" warning={success === false && !description.length} onInput={(e: any) => setDescription(e.target.value)} rows={8} />

                <div className="mt-5 mb-4.5 w-fit relative left-1/2 -translate-x-1/2 max-xs:scale-83">
                    <HCaptcha
                        ref={captchaRef}
                        sitekey="5f2e9f82-e8bc-408a-b690-9e249948338c"
                        onVerify={(token: string, _: any) => setCaptchaToken(token)}
                    />
                </div>

                {success ? <Button classes="block w-full mt-2.75" color="bg-green-500 hover:bg-green-600 active:bg-green-700" onClick={onClose}>Submitted. Closing in {countdown}s</Button>: <Button classes="block w-full mt-2.75" onClick={submit} loading={loading}>Submit</Button>}
            </div>
        </Popup>
    );
}