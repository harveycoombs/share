"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";

import Button from "@/app/components/common/Button";
import Field from "@/app/components/common/Field";
import Label from "@/app/components/common/Label";
import Notice from "@/app/components/common/Notice";

export default function LoginForm() {
    const router = useRouter();

    const [email, setEmailAddress] = useState<string>("");
    const [password, setPassword] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(false);
    const [success, setSuccess] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [warning, setWarning] = useState<string>("");
    const [validEmail, setValidEmail] = useState<boolean>(false);

    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    function resetFeedback() {
        setError("");
        setWarning("");
        setSuccess("");
    }

    async function check(e: any) {
        e.preventDefault();

        setLoading(true);
        setValidEmail(false);
        setSuccess("");
        setError("");
        setWarning("");

        if (!email?.length) {
            setWarning("Missing email address");
            setLoading(false);
            return;
        }

        const response = await fetch(`/api/user/check?email=${encodeURIComponent(email)}`);
        const { exists }: any = await response.json();

        if (!response.ok) {
            setError("Unable to check email address. Please try again later.");
            setLoading(false);
            return;
        }

        if (!exists) {
            window.location.href = `/signup?email=${encodeURIComponent(email)}`;
            return;
        }

        setValidEmail(exists);

        if (validEmail) {
            emailRef.current?.blur?.();
            passwordRef.current?.focus?.();
        }

        setLoading(false);
    }

    async function login(e?: any) {
        e?.preventDefault();

        setLoading(true);
        setSuccess("");
        setError("");
        setWarning("");

        if (!email?.length) {
            setWarning("Missing email address");
            setLoading(false);
            return;
        }

        const response = await fetch("/api/user/session", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        const { destination, error }: any = await response.json();

        setLoading(false);

        switch (response.status) {
            case 200:
            case 201:
            case 404:
                router.push(destination);
                router.refresh();
                break;
            case 400:
            case 401:
            case 403:
                setWarning(error);
                break;
            default:
                setError(error);
                break;
        }
    }

    useEffect(() => {
        emailRef.current?.focus?.();
    }, []);

    return (
        <form className="w-75.5 max-xs:w-full" onSubmit={validEmail ? login : check} onInput={resetFeedback}>
            {success.length > 0 && <Notice color="green" classes="mb-5">{success}</Notice>}
            {warning.length > 0 && <Notice color="amber" classes="mb-5">{warning}</Notice>}
            {error.length > 0 && <Notice color="red" classes="mb-5">{error}</Notice>}

            <Label classes="block mt-2.5 mb-1">Email Address</Label>
            <Field type="email" classes="block w-full" readOnly={success.length > 0} onInput={(e: any) => setEmailAddress(e.target.value)} ref={emailRef} />

            {validEmail && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                >
                    <Label classes="block mt-2.5 mb-1">Password</Label>
                    <Field type="password" classes="block w-full" readOnly={success.length > 0} onInput={(e: any) => setPassword(e.target.value)} ref={passwordRef} />
                </motion.div>
            )}

            {!success.length && <Button classes="block w-full mt-3" disabled={!email.length} loading={loading}>Continue</Button>}
        </form>
    );
}