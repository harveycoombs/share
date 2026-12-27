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
import { INDIVIDUAL_PLUS_LIMIT, INDIVIDUAL_FREE_LIMIT, INDIVIDUAL_GUEST_LIMIT, ZIP_LIMIT, MULTIPART_THRESHOLD, MULTIPART_PART_SIZE } from "@/lib/constants";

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
    const [accountPromptIsVisible, setAccountPromptVisibility] = useState<boolean>(false);
    const [captchaToken, setCaptchaToken] = useState<string>("");

    const uploader = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!files?.length || (!captchaToken.length && !user)) return;

        const size = Array.from(files).map(file => file.size).reduce((previous, current) => previous + current);
        const maxSize = user?.subscriptionStartDate?.length ? INDIVIDUAL_PLUS_LIMIT : user ? INDIVIDUAL_FREE_LIMIT : INDIVIDUAL_GUEST_LIMIT;

        if (size > maxSize) {
            handleFailure(`Upload is too large, it must be ${formatBytes(maxSize, true)} or below, in total.`);
            return;
        }

        if (files.length > 1 && size > ZIP_LIMIT) {
            handleFailure(`Multiple files must be ${formatBytes(ZIP_LIMIT, true)} or below, in total. Larger files can be uploaded individually.`);
            return;
        }

        const start = Date.now();

        const title = (files.length > 1) ? "files.zip" : files[0].name;
        const contentType = (files.length > 1) ? "application/zip" : files[0]?.type || "application/octet-stream";

        (async () => {
            let uploadToken = "";

            setError("");
            setUploading(true);

            try {
                const file = (files.length > 1) ? await zipFiles(files, title, contentType) : files[0];
                const { accessid, token } = await insertUpload(title, contentType, file.size, files.length, captchaToken);

                uploadToken = token;

                if (file.size > MULTIPART_THRESHOLD) {
                    await uploadParts(file, token);
                } else {
                    await sendFile(await getUploadURL(token), file, 0, file.size, contentType);
                }

                setUploading(false);
                setUploadTime(formatTime(Date.now() - start));
                setID(accessid);
            } catch (ex: any) {
                handleFailure(ex.message, uploadToken);
            }
        })();
    }, [files, captchaToken]);

    useEffect(() => {
        window.addEventListener("paste", handlePaste);
        return () => window.removeEventListener("paste", handlePaste);
    }, []);

    useEffect(() => setPassword(""), [passwordFieldIsVisible]);
    
    async function handleFailure(message: string, token: string = "") {
        setError(message || "Something went wrong");
        setInserting(false);
        setSigning(false);
        setUploading(false);
        setProgress(0);
        setFiles(null);
        setCaptchaToken("");

        if (uploader.current) {
            uploader.current.value = "";
        }

        if (!token.length) return;

        try {
            await fetch("/api/uploads", {
                method: "DELETE",
                body: JSON.stringify({ token })
            });
        } catch (ex: any) {
            console.error(ex);
        }
    }

    async function zipFiles(files: FileList, title: string, contentType: string): Promise<File> {
        const zip = new JSZip();

        for (const file of files) zip.file(file.webkitRelativePath || file.name, await file.arrayBuffer());
        const content = await zip.generateAsync({ type: "blob" });

        return new File([content], title, { type: contentType });
    }

    async function insertUpload(title: string, contentType: string, size: number, total: number, captcha: string): Promise<{ accessid: string, token: string }> {
        setInserting(true);

        const response = await fetch("/api/uploads", {
            method: "POST",
            body: JSON.stringify({ title, size, contentType, password, total, captchaToken: captcha, expiration: customExpiration || expiration }),
        });
        const { accessid, token, error }: any = await response.json();

        setInserting(false);

        if (!response.ok) throw new Error(error || "An internal server error occurred");

        return { accessid, token };
    }

    async function getUploadURL(token: string): Promise<string> {
        setSigning(true);

        const response = await fetch("/api/uploads/url", {
            method: "POST",
            body: JSON.stringify({ token })
        });
        const { url, error }: any = await response.json();

        setSigning(false);

        if (!response.ok) throw new Error(error || "An internal server error occurred");

        return url;
    }

    async function requestMultipart(method: string, body: any): Promise<any> {
        const response = await fetch("/api/uploads/multipart", {
            method,
            body: JSON.stringify(body)
        });
        const json: any = await response.json();

        if (!response.ok) throw new Error(json.error || "An internal server error occurred");

        return json;
    }

    async function uploadParts(file: File, token: string): Promise<void> {
        const { multipartid } = await requestMultipart("POST", { token });
        const total = Math.ceil(file.size / MULTIPART_PART_SIZE);

        for (let part = 1; part <= total; part++) {
            const offset = (part - 1) * MULTIPART_PART_SIZE;
            const { url } = await requestMultipart("POST", { token, multipartid, part });

            await sendFile(url, file.slice(offset, offset + MULTIPART_PART_SIZE), offset, file.size);
        }

        await requestMultipart("PATCH", { token, multipartid });
    }

    function sendFile(url: string, body: Blob, offset: number, total: number, contentType: string = ""): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = new XMLHttpRequest();

            request.open("PUT", url, true);
            if (contentType.length) request.setRequestHeader("Content-Type", contentType);

            request.upload.addEventListener("progress", (e: ProgressEvent) => {
                if (!e.lengthComputable) return;
                setProgress(((offset + e.loaded) / total) * 100);
            });

            request.addEventListener("readystatechange", (e: any) => {
                if (e.target.readyState != 4) return;

                switch (e.target.status) {
                    case 200:
                    case 201:
                        resolve();
                        break;
                    case 413:
                        reject(new Error("File is too large"));
                        break;
                    case 408:
                        reject(new Error("Server timed out"));
                        break;
                    default:
                        reject(new Error("Something went wrong"));
                        break;
                }
            });

            request.send(body);
        });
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
                                <Button variant="secondary" padding="py-3.25 px-2.75" title={user ? "View Upload History" : "Sign In To View Upload History"} onClick={() => user ? setHistoryVisibility(true) : setAccountPromptVisibility(true)}>
                                    <FontAwesomeIcon icon={faClockRotateLeft} className="text-base" />
                                </Button>

                                {passwordFieldIsVisible ? (
                                    <div className={`relative${passwordFieldIsVisible ? " max-sm:w-full max-sm:grow" : ""}`}>
                                        <Field 
                                            type="password"
                                            placeholder="Password"
                                            classes={passwordFieldIsVisible ? "max-sm:w-full max-sm:grow-1" : ""}
                                            readOnly={!user}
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
                            <div>{user?.subscriptionStartDate?.length ? "10GB" : user ? "1GB" : "100MB"} upload limit</div>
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
                {historyIsVisible && user && <UploadHistory onClose={() => setHistoryVisibility(false)} />}
            </AnimatePresence>

            <AnimatePresence>
                {accountPromptIsVisible && <AccountPrompt onClose={() => setAccountPromptVisibility(false)} />}
            </AnimatePresence>
        </main>
    );
}