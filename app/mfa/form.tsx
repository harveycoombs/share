"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/app/components/common/Button";
import Field from "@/app/components/common/Field";
import Label from "@/app/components/common/Label";
import Notice from "@/app/components/common/Notice";

export default function AuthenticationForm() {
    const router = useRouter();

    const [firstDigit, setFirstDigit] = useState<string>("");
    const [secondDigit, setSecondDigit] = useState<string>("");
    const [thirdDigit, setThirdDigit] = useState<string>("");
    const [fourthDigit, setFourthDigit] = useState<string>("");
    const [fifthDigit, setFifthDigit] = useState<string>("");
    const [sixthDigit, setSixthDigit] = useState<string>("");
    
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [warning, setWarning] = useState<string>("");
    const [success, setSuccess] = useState<string>("");

    function resetFeedback() {
        setError("");
        setWarning("");
        setSuccess("");
    }

    async function verify(e: any) {
        e.preventDefault();

        if (!firstDigit?.length || !secondDigit?.length || !thirdDigit?.length || !fourthDigit?.length || !fifthDigit?.length || !sixthDigit?.length) {
            setWarning("Please enter all digits");
            return;
        }

        const token = `${firstDigit}${secondDigit}${thirdDigit}${fourthDigit}${fifthDigit}${sixthDigit}`;

        setLoading(true);

        const response = await fetch(`/api/totp?token=${token}`);
        const { success, error }: any = await response.json();

        setLoading(false);

        if (!response.ok) {
            setError(error);
            return;
        }

        if (!success) {
            setError("Invalid code. Please check and try again.");
            return;
        }

        setSuccess("Success! You will be redirected shortly.");
        router.push("/");
        router.refresh();
    }

    function handleDigitInput(e: any, index: number) {
        const value = e.target.value;

        switch (index) {
            case 0:
                setFirstDigit(value);
                break;
            case 1:
                setSecondDigit(value);
                break;
            case 2:
                setThirdDigit(value);
                break;
            case 3:
                setFourthDigit(value);
                break;
            case 4:
                setFifthDigit(value);
                break;
            case 5:
                setSixthDigit(value);
                break;
        }

        if (!value?.length) {
            e.target.previousSibling?.focus();

            switch (index) {
                case 0:
                    setFirstDigit("");
                    break;
                case 1:
                    setSecondDigit("");
                    break;
                case 2:
                    setThirdDigit("");
                    break;
                case 3:
                    setFourthDigit("");
                    break;
                case 4:
                    setFifthDigit("");
                    break;
                case 5:
                    setSixthDigit("");
                    break;
            }
        } else {
            e.target.nextSibling?.focus();
        }
    }

    function handlePaste(e: any) {
        if (!e.clipboardData?.getData("text")?.length) return;

        const text = (e.clipboardData?.getData("text") ?? "");

        setFirstDigit(text.charAt(0));
        setSecondDigit(text.charAt(1));
        setThirdDigit(text.charAt(2));
        setFourthDigit(text.charAt(3));
        setFifthDigit(text.charAt(4));
        setSixthDigit(text.charAt(5));

        e.preventDefault();
    }

    return (
        <form className="w-75.5 max-xs:w-full" onSubmit={verify} onInput={resetFeedback}>
            {success.length > 0 && <Notice color="green" classes="mb-5">{success}</Notice>}
            {warning.length > 0 && <Notice color="amber" classes="mb-5">{warning}</Notice>}
            {error.length > 0 && <Notice color="red" classes="mb-5">{error}</Notice>}

            <Label classes="block mt-2.5 mb-1" error={!!error.length} warning={!!warning.length}>Authentication Code</Label>
            
            <div className="w-full mt-2.5 grid grid-cols-6 gap-2">
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={firstDigit} 
                    onInput={(e: any) => handleDigitInput(e, 0)} 
                    onPaste={handlePaste} 
                />
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={secondDigit}
                    onInput={(e: any) => handleDigitInput(e, 1)}
                    onPaste={handlePaste} 
                />
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={thirdDigit} 
                    onInput={(e: any) => handleDigitInput(e, 2)} 
                    onPaste={handlePaste} 
                />
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={fourthDigit}
                    onInput={(e: any) => handleDigitInput(e, 3)}
                    onPaste={handlePaste} 
                />
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={fifthDigit} 
                    onInput={(e: any) => handleDigitInput(e, 4)} 
                    onPaste={handlePaste} 
                />
                <Field 
                    error={!!error.length} 
                    warning={!!warning.length} 
                    classes="text-center max-xs:px-1" 
                    maxLength={1} 
                    value={sixthDigit} 
                    onInput={(e: any) => handleDigitInput(e, 5)} 
                    onPaste={handlePaste} 
                />
            </div>

            <Button 
                classes="block w-full mt-5" 
                loading={loading} 
                disabled={!!error.length || !!warning.length || !firstDigit.length || !secondDigit.length || !thirdDigit.length || !fourthDigit.length || !fifthDigit.length || !sixthDigit.length}
            >Verify</Button>
        </form>
    );
}