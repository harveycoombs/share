import { useState, useRef } from "react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { motion } from "motion/react";

import Button from "@/app/components/common/Button";
import Field from "@/app/components/common/Field";
import Label from "@/app/components/common/Label";
import Notice from "@/app/components/common/Notice";

export default function RecoveryForm({ initialEmail = "" }: { initialEmail?: string }) {
    const captchaRef = useRef<any>(null);

    const [email, setEmail] = useState<string>(initialEmail);
    const [code, setCode] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [captchaToken, setCaptchaToken] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(false);
    const [sent, setSent] = useState<boolean>(false);

    const [success, setSuccess] = useState<string>("");
    const [warning, setWarning] = useState<string>("");
    const [error, setError] = useState<string>("");
    
    function resetFeedback() {
        setError("");
        setWarning("");
        setSuccess("");
    }

    async function recover(e: any) {
        e.preventDefault();

        resetFeedback();
        setLoading(true);

        const response = await fetch("/api/user/recover", {
            method: "PATCH",
            body: JSON.stringify({ email, captchaToken })
        });
        const { success, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            setError(error || "An unexpected server error occurred.");
            return;
        }

        if (!success) {
            setError("Unable to send recovery instructions. Please try again later.");
            return;
        }

        setSuccess("Recovery instructions have been sent to your email.");
        setSent(true);

        setCaptchaToken("");
        captchaRef.current?.resetCaptcha();
    }

    async function reset(e: any) {
        e.preventDefault();

        resetFeedback();

        if (!/^[0-9]{6}$/.test(code)) {
            setWarning("Invalid code. Please check and try again.");
        }

        setLoading(true);

        const response = await fetch("/api/user/reset", {
            method: "PATCH",
            body: JSON.stringify({ email, code, password, captchaToken })
        });
        const { success, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            setError(error || "An unexpected server error occurred.");
            return;
        }

        if (!success) {
            setError("Unable to reset password. Please try again later.");
            return;
        }

        setSuccess("Success! you will be redirected shortly.");
        window.location.href = "/signin";
    }

    return (
        <form className="w-75.5 max-xs:w-full" onSubmit={recover} onInput={resetFeedback}>
            {success.length > 0 && <Notice color="green" classes="mb-5">{success}</Notice>}
            {warning.length > 0 && <Notice color="amber" classes="mb-5">{warning}</Notice>}
            {error.length > 0 && <Notice color="red" classes="mb-5">{error}</Notice>}

            <Label classes="block mt-2.5">Email Address</Label>
            <Field type="email" classes="block w-full" readOnly={sent} defaultValue={initialEmail || email} onInput={(e: any) => setEmail(e.target.value.trim())} />

            {sent && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="overflow-hidden"
                >
                    <Label classes="block mt-2.5">Code</Label>
                    <Field classes="block w-full" defaultValue={code} onInput={(e: any) => setCode(e.target.value.trim())} />

                    <Label classes="block mt-2.5">New Password</Label>
                    <Field type="password" classes="block w-full" defaultValue={password} onInput={(e: any) => setPassword(e.target.value.trim())} />
                </motion.div>
            )}

            <div className="my-4 w-fit relative left-1/2 -translate-x-1/2 max-xs:scale-83">
                <HCaptcha
                    ref={captchaRef}
                    sitekey="5f2e9f82-e8bc-408a-b690-9e249948338c"
                    onVerify={(token: string, _: any) => setCaptchaToken(token)}
                />
            </div>

            <Button loading={loading} classes="block w-full" onClick={sent ? reset : recover}>{sent ? "Reset" : "Send"}</Button>
        </form>
    );
}