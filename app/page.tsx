"use client";
import { useState, useRef, useEffect, useCallback, useContext } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClockRotateLeft, faStopwatch, faKey, faXmark, faPlus, faFolderPlus, faCircleNotch, faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import { AnimatePresence, motion } from "motion/react";
import JSZip from "jszip";
import HCaptcha from "@hcaptcha/react-hcaptcha";

import Logo from "@/app/components/common/Logo";
import PremiumLogo from "@/app/components/common/PremiumLogo";
import Button from "@/app/components/common/Button";
import UploadHistory from "@/app/components/popups/UploadHistory";
import Field from "@/app/components/common/Field";
import Notice from "@/app/components/common/Notice";
import Panel from "@/app/components/common/Panel";
import Menu from "@/app/components/common/Menu";
import AccountPrompt from "@/app/components/popups/AccountPrompt";
import { formatTime, formatBytes } from "@/lib/utils";
import { UserContext } from "./context/UserContext";
import { INDIVIDUAL_PLUS_LIMIT, INDIVIDUAL_FREE_LIMIT, INDIVIDUAL_GUEST_LIMIT } from "@/lib/constants";

export default function Home() {
    const user = useContext(UserContext);

    const [files, setFiles] = useState<FileList|null>(null);
    const [id, setID] = useState<string>("");
    
    const [inserting, setInserting] = useState<boolean>(false);
    const [signing, setSigning] = useState<boolean>(false);
    const [uploading, setUploading] = useState<boolean>(false);

    const [dragging, setDragging] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [progress, setProgress] = useState<number>(0);
    const [password, setPassword] = useState<string>("");
    const [passwordFieldIsVisible, setPasswordFieldVisibility] = useState<boolean>(false);
    const [expiration, setExpiration] = useState<number>(86400);
    const [customExpiration, setCustomExpiration] = useState<number>(0);
    const [uploadTime, setUploadTime] = useState<string>("");
    const [copyStatus, setCopyStatus] = useState<""|"copied"|"failed">("");
    const [historyIsVisible, setHistoryVisibility] = useState<boolean>(false);
    const [sessionExists, setSessionExistence] = useState<boolean>(false);
    const [accountPromptIsVisible, setAccountPromptVisibility] = useState<boolean>(false);
    const [captchaToken, setCaptchaToken] = useState<string>("");

    const uploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        (async () => {
            const response = await fetch("/api/user/session");
            setSessionExistence(response.ok);
        })();
    }, []);

    useEffect(() => {
        if (!files?.length || (!captchaToken.length && !user)) return;

        const size = Array.from(files).map(file => file.size).reduce((previous, current) => previous + current);
        const maxSize = user?.subscriptionStartDate?.length ? INDIVIDUAL_PLUS_LIMIT : user ? INDIVIDUAL_FREE_LIMIT : INDIVIDUAL_GUEST_LIMIT;

        if (size > maxSize) {
            setError(`Upload is too large, it must be ${formatBytes(maxSize, true)} or below, in total.`);
            setInserting(false);
            setUploading(false);
            return;
        }

        const start = Date.now();

        const title = (files.length > 1) ? "files.zip" : files[0].name;
        const contentType = (files.length > 1) ? "application/zip" : files[0]?.type || "application/octet-stream";

        (async () => {
            const uploadid = await insertUpload(title, contentType, captchaToken);

            if (!uploadid.length) return;

            const url = await getUploadURL(uploadid, title, size);

            if (!url.length) return;
    
            setUploading(true);

            const request = new XMLHttpRequest();

            request.open("PUT", url, true);
            request.setRequestHeader("Content-Type", contentType);

            let file;

            if (files.length > 1) {
                const zip = new JSZip();

                for (const file of files) zip.file(file.webkitRelativePath || file.name, await file.arrayBuffer());
                const content = await zip.generateAsync({ type: "blob" });

                file = new File([content], title, { type: contentType });
            } else {
                file = files[0];
            }

            request.upload.addEventListener("progress", (e: ProgressEvent) => {
                if (!e.lengthComputable) return;
                setProgress((e.loaded / e.total) * 100);
            });
    
            request.addEventListener("readystatechange", (e: any) => {
                if (e.target.readyState != 4) return;
    
                setUploading(false);
    
                const end = Date.now();
                setUploadTime(formatTime(end - start));
    
                switch (e.target.status) {
                    case 200:
                    case 201:
                        setID(uploadid);
                        break;
                    case 413:
                        setError("File is too large");
                        break;
                    case 408:
                        setError("Server timed out");
                        break;
                    default:
                        setError("Something went wrong");
                        break;
                }
            });

            request.send(file);
        })();
    }, [files, captchaToken]);

    useEffect(() => {
        window.addEventListener("paste", handlePaste);
        return () => window.removeEventListener("paste", handlePaste);
    }, []);

    useEffect(() => setPassword(""), [passwordFieldIsVisible]);
    
    async function insertUpload(title: string, contentType: string, captcha: string): Promise<string> {
        if (!files?.length) return "";

        setInserting(true);

        const size = Array.from(files).reduce((total: number, file: File) => total + file.size, 0);

        const response = await fetch("/api/uploads", {
            method: "POST",
            body: JSON.stringify({ title, size, contentType, password, total: files.length, captchaToken: captcha, expiration: customExpiration || expiration }),
        });
        const { accessid, error }: any = await response.json();

        setInserting(false);

        if (!response.ok) {
            setError(error || "An internal server error occurred");
            return "";
        }

        return accessid ?? "";
    }

    async function getUploadURL(uploadid: string, filename: string, size: number) {
        setSigning(true);

        const response = await fetch(`/api/uploads/url?uploadid=${uploadid}&filename=${encodeURIComponent(filename)}&size=${size}`);
        const { url, error }: any = await response.json();

        setSigning(false);

        if (!response.ok) {
            setError(error || "An internal server error occurred");
            return "";
        }

        return url ?? "";
    }

    const resetUploader = useCallback(() => {
        setID("");
        setError("");
        setProgress(0);
        setFiles(null);
        setUploadTime("");
        setCopyStatus("");
        setPassword("");
        setCaptchaToken("");

        if (uploader.current) {
            uploader.current.value = "";
        }
    }, []);

    const uploadURL = `https://share.surf/${id}`;

    const copyUploadURL = useCallback(async (e: any) => {
        e.preventDefault();

        if (!id) return;

        try {
            await navigator.clipboard.writeText(uploadURL);
            setCopyStatus("copied");
        } catch {
            setCopyStatus("failed");
        }
    }, [id, uploadURL]);

    useEffect(() => {
        if (copyStatus !== "copied") return;

        const timeout = setTimeout(() => setCopyStatus(""), 2000);
        return () => clearTimeout(timeout);
    }, [copyStatus]);

    const handleDragOverEvent = useCallback((e: any) => {
        e.preventDefault();

        if (!dragging && !files?.length) handleDragEnterEvent();
    }, [dragging, files]);
    
    const handleDragEnterEvent = useCallback(() => {
        if (files?.length) return;

        setDragging(true);
    }, [files]);
    
    const handleDragLeaveEvent = useCallback(() => {
        if (files?.length) return;
        setDragging(false);
    }, [files]);

    const handleDropEvent = useCallback((e: any) => {
        e.preventDefault();

        if (files?.length) return;

        if (uploader?.current) {
            uploader.current.files = e.dataTransfer.files;
            uploader.current.dispatchEvent(new Event("input", { bubbles: true }));

            handleDragLeaveEvent();
        }
    }, [files, uploader, handleDragLeaveEvent]);

    function handlePaste(e: ClipboardEvent) {
        if (e.target instanceof HTMLElement && (e.target.nodeName === "INPUT" || e.target.nodeName === "TEXTAREA")) return;

        const transfer = new DataTransfer();

        if (e.clipboardData?.files?.length) {
            for (let pastedFile of e.clipboardData.files) {
                transfer.items.add(pastedFile);
            }
        } else if (e.clipboardData?.getData("text")?.length) {
            const textFile = new File([e.clipboardData.getData("text")], "pasted.txt", { type: "text/plain" });
            transfer.items.add(textFile);
        }

        if (!transfer.files.length) return;

        setFiles(transfer.files);
        uploader.current?.dispatchEvent(new Event("change"));
    }

    const browseFiles = useCallback(() => {
        uploader.current?.removeAttribute("webkitdirectory");
        uploader.current?.removeAttribute("directory");

        uploader.current?.click();
    }, [uploader]);

    const browseFolders = useCallback(() => {
        uploader.current?.setAttribute("webkitdirectory", "true");
        uploader.current?.setAttribute("directory", "true");

        uploader.current?.click();
    }, [uploader]);

    useEffect(() => {
        if (expiration) {
            setCustomExpiration(0);
        }
    }, [expiration]);

    return (
        <main className="min-page-height flex flex-col items-center justify-center gap-20" onDragOver={handleDragOverEvent} onDragEnter={handleDragEnterEvent} onDragLeave={handleDragLeaveEvent} onDrop={handleDropEvent}>
            <section className="max-sm:w-full max-sm:px-4">
                <div className="mb-16">
                    {user?.subscriptionStartDate?.length ? (
                        <PremiumLogo 
                            width={389} 
                            height={50}
                            className="block max-w-full h-auto mx-auto select-none" 
                            title={`Subscriber since ${new Date(user.subscriptionStartDate).toLocaleDateString(undefined, { year: "numeric", day: "numeric", month: "long" })}`} 
                        />
                    ) : <Logo width={364} height={50} className="block max-w-full h-auto mx-auto select-none" />}

                    <h2 className="block text-lg text-gray-900 font-medium mt-4 text-center dark:text-white">The no-frills file sharing service</h2>
                </div>

                {id.length > 0 && (
                    <div>
                        <a
                            href={uploadURL}
                            className="block w-fit mx-auto text-2xl font-semibold text-center text-green-500 cursor-pointer break-all select-text max-sm:text-xl max-sm:leading-relaxed"
                            title="Copy Link"
                            onClick={copyUploadURL}
                        >
                            {uploadURL}
                        </a>

                        <p className={`text-sm font-medium text-center mt-2 ${copyStatus === "failed" ? "" : "sr-only"}`} role="status">
                            {copyStatus === "copied" ? "Copied to clipboard" : copyStatus === "failed" ? "Couldn't copy automatically. Press and hold the link to copy it." : ""}
                        </p>

                        <div className="flex items-center gap-5 w-fit mx-auto mt-4 max-sm:w-full max-sm:flex-col max-sm:gap-4">
                            <div className="flex gap-3 max-sm:w-full">
                                <Button classes="min-w-32 max-sm:w-1/2" onClick={copyUploadURL}>
                                    <FontAwesomeIcon icon={copyStatus === "copied" ? faCheck : faCopy} className="mr-1.5" />
                                    {copyStatus === "copied" ? "Copied" : "Copy Link"}
                                </Button>

                                <Button variant="secondary" classes="max-sm:w-1/2" onClick={resetUploader}>Upload More</Button>
                            </div>

                            <div className="text-sm font-medium leading-none"><FontAwesomeIcon icon={faStopwatch} className="mr-1.5" />Upload took {uploadTime}</div>
                        </div>
                    </div>
                )}

                {uploading && progress < 100 && (
                    <div className="w-115 mx-auto max-sm:w-full">
                        <strong className="block text-center text-xl font-medium text-gray-800 mb-4">{Math.round(progress)}&#37; Uploaded</strong>

                        <motion.progress 
                            className="block appearance-none w-full h-3 border-none origin-center"
                            max={100}
                            value={Math.round(progress)}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.3, ease: "easeInOut" }}
                        ></motion.progress>
                    </div>
                )}

                {uploading && progress >= 100 && (
                    <div className="w-115 mx-auto text-center max-sm:w-full">
                        <div className="flex items-center justify-center gap-1.5 font-semibold">
                            <FontAwesomeIcon icon={faCircleNotch} className="text-xl animate-spin" />
                            <span className="text-lg">Finalising</span>
                        </div>
                    </div>
                )}

                {!uploading && !inserting && !id.length && (
                    <div className="w-115 mx-auto max-sm:w-full">
                        <Notice color={error.length ? "red" : "blue"}>{error.length ? error : "Drag or paste files onto this page to upload"}</Notice>

                        {!user && !captchaToken.length && !!files?.length && !inserting && !uploading && (
                            <div className="my-5 w-fit relative left-1/2 -translate-x-1/2 max-xs:scale-83">
                                <HCaptcha
                                    sitekey="5f2e9f82-e8bc-408a-b690-9e249948338c"
                                    onVerify={(token: string, _: any) => setCaptchaToken(token)}
                                />
                            </div>
                        )}

                        <Panel classes={`flex justify-between items-center mt-5 mb-4.5 ${passwordFieldIsVisible ? "max-sm:flex-col" : ""} gap-3 max-sm:gap-2`}>
                            <div className={`flex items-center gap-3 max-sm:gap-2${passwordFieldIsVisible ? " max-sm:w-full" : ""}`}>
                                <Button onClick={browseFiles} classes={`inline-block align-middle max-xs:px-3.5${passwordFieldIsVisible ? " max-sm:w-full" : ""}`}>Browse<span className="max-sm:hidden"> Files</span></Button>
                                
                                <Button
                                    variant="secondary"
                                    padding="py-3.25 px-2.75"
                                    title="Upload Folder"
                                    onClick={browseFolders}
                                >
                                    <FontAwesomeIcon icon={faFolderPlus} className="text-base" />
                                </Button>
                            </div>

                            <div className={`flex items-center gap-3 max-sm:gap-2${passwordFieldIsVisible ? " max-sm:w-full" : ""}`}>
                                <Button variant="secondary" padding="py-3.25 px-2.75" title={sessionExists ? "View Upload History" : "Sign In To View Upload History"} onClick={() => sessionExists ? setHistoryVisibility(true) : setAccountPromptVisibility(true)}>
                                    <FontAwesomeIcon icon={faClockRotateLeft} className="text-base" />
                                </Button>

                                {passwordFieldIsVisible ? (
                                    <div className={`relative${passwordFieldIsVisible ? " max-sm:w-full max-sm:grow" : ""}`}>
                                        <Field 
                                            type="password"
                                            placeholder="Password"
                                            classes={passwordFieldIsVisible ? "max-sm:w-full max-sm:grow-1" : ""}
                                            readOnly={!sessionExists}
                                            onChange={(e: any) => setPassword(e.target.value)}
                                        />

                                        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-slate-300 leading-none cursor-pointer duration-150 hover:text-slate-400 active:text-slate-500" onClick={() => setPasswordFieldVisibility(false)}>
                                            <FontAwesomeIcon icon={faXmark} />
                                        </div> 
                                    </div>
                                ) : (
                                    user?.subscriptionStartDate?.length ? (
                                        <Button variant="secondary" padding="py-3.25 px-2.75" title="Set Upload Password" onClick={() => setPasswordFieldVisibility(true)}>
                                            <FontAwesomeIcon icon={faKey} className="text-base" />
                                        </Button>
                                    ) : (
                                        <Button variant="plus" url="/plus" classes="whitespace-nowrap max-xs:px-3.5">
                                            <span className="max-xs:hidden">Get </span>Plus
                                            <FontAwesomeIcon icon={faPlus} className="ml-0.75" />
                                        </Button>
                                    )
                                )}
                            </div>
                        </Panel>

                        <div className="text-sm font-medium leading-none flex justify-between items-center max-sm:flex-wrap max-sm:gap-2">
                            {!user?.subscriptionStartDate?.length ? <div>Expires after 24 hours</div> : (
                                <div className="flex items-center gap-1.5">
                                    <span>Expires in</span>

                                    <Menu padding="p-1.5" classes="w-23" defaultValue={expiration.toString()} onChange={(e: any) => setExpiration(parseInt(e.target.value))}>
                                        <option value="86400">24 Hours</option>
                                        <option value="172800">48 Hours</option>
                                        <option value="604800">7 Days</option>
                                        <option value="2592000">30 Days</option>
                                        <option value="0">Custom</option>
                                    </Menu>

                                    {!expiration && <Field type="number" classes="w-23" padding="p-1.75" placeholder="Custom Expiration (s)" value={customExpiration} onChange={(e: any) => setCustomExpiration(parseInt(e.target.value))} />}
                                </div>
                            )}
                            <div className="hidden mx-2 max-sm:hidden">&middot;</div>
                            <div>{user?.subscriptionStartDate?.length ? "10GB" : "1GB"} upload limit</div>
                        </div>
                    </div>
                )}
            </section>

            <input 
                type="file"
                className="hidden"
                multiple={true}
                ref={uploader}
                onInput={(e: any) => setFiles(e.target.files)}
            />

            <AnimatePresence>
                {historyIsVisible && sessionExists && <UploadHistory onClose={() => setHistoryVisibility(false)} />}
            </AnimatePresence>

            <AnimatePresence>
                {accountPromptIsVisible && <AccountPrompt onClose={() => setAccountPromptVisibility(false)} />}
            </AnimatePresence>
        </main>
    );
}