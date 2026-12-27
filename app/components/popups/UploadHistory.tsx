"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faCircleNotch, faCode, faFile, faFilePdf, faFileZipper, faImage, faListCheck, faMusic, faPenToSquare, faTrashAlt, faVideo, faXmark, faUpRightFromSquare } from "@fortawesome/free-solid-svg-icons";

import Popup from "@/app/components/common/Popup";
import Field from "@/app/components/common/Field";
import Button from "@/app/components/common/Button";
import { formatBytes } from "@/lib/utils";

interface Properties {
    onClose: () => void;
}

export default function UploadHistory({ onClose }: Properties) {
    const [uploads, setUploads] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selecting, setSelecting] = useState(false);
    const [selectedUploads, setSelectedUploads] = useState<string[]>([]);
    const [feedback, setFeedback] = useState<string>("");

    const [search, setSearch] = useState<string>("");
    const [page, setPage] = useState<number>(0);
    const [more, setMore] = useState<boolean>(false);
    const [loadingMore, setLoadingMore] = useState<boolean>(false);

    const latestRequest = useRef<number>(0);

    useEffect(() => {
        const timeout = setTimeout(getUploadHistory, search.length ? 300 : 0);

        return () => {
            clearTimeout(timeout);
            latestRequest.current++;
        };
    }, [search]);

    async function getUploadHistory() {
        setLoading(true);
        await loadPage(0);
    }

    async function loadMore() {
        setLoadingMore(true);
        await loadPage(page + 1);
    }

    async function loadPage(target: number) {
        const current = ++latestRequest.current;

        setError("");

        const response = await fetch(`/api/uploads?search=${encodeURIComponent(search)}&page=${target}`);
        const json: any = await response.json();

        if (current !== latestRequest.current) return;

        setUploads(target ? [...uploads, ...(json.uploads ?? [])] : json.uploads ?? []);
        setMore(json.more ?? false);
        setPage(target);
        setLoading(false);
        setLoadingMore(false);

        if (response.ok) return;

        setError((response.status == 401) ? "Sign in to view your upload history" : json.error);
    }

    function resetSelection() {
        setSelecting(false);
        setSelectedUploads([]);
    }

    function updateSelection(e: any, id: string) {
        setSelectedUploads(e.target.checked ? [...selectedUploads, id] : selectedUploads.filter(existing => existing != id));
    }

    async function deleteUploads() {
        setFeedback("");

        const response = await fetch("/api/uploads", {
            method: "DELETE",
            body: JSON.stringify({ uploads: JSON.stringify(selectedUploads) })
        });

        const json: any = await response.json();

        if (!response.ok || !json.success) {
            setFeedback("Something went wrong");
            return;
        }

        setSelectedUploads([]);
        getUploadHistory();
    }

    return (
        <Popup title="Upload History" onClose={onClose} classes="w-125 max-sm:w-full">
            <div className="sticky top-0 z-10 bg-white py-3 dark:bg-neutral-950">
                <div className="w-full flex items-center justify-between gap-3">
                    <Field type="text" classes="max-sm:w-full max-sm:min-w-0" placeholder="Search" onInput={(e: any) => setSearch(e.target.value)} />

                    {selecting ? (
                        <div className="flex items-center gap-1 shrink-0">
                            <div className="text-xs font-medium text-gray-400 mr-1.5 select-none">{selectedUploads.length} Selected</div>

                            <button 
                                className="leading-none text-gray-400 p-1.5 rounded-md aspect-square cursor-pointer duration-150 hover:bg-gray-100 active:bg-gray-200" 
                                title="Delete Selected" 
                                onClick={deleteUploads}
                            >
                                <FontAwesomeIcon icon={faTrashAlt} />
                            </button>

                            <button 
                                className="leading-none text-gray-400 p-1.5 rounded-md aspect-square cursor-pointer duration-150 hover:bg-gray-100 active:bg-gray-200" 
                                title="Cancel" 
                                onClick={resetSelection}
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        </div>
                    ) : <div className="leading-none cursor-pointer text-gray-400 text-lg hover:text-gray-500 active:text-gray-600 duration-150" title="Bulk Select" onClick={() => setSelecting(!selecting)}><FontAwesomeIcon icon={faListCheck} /></div>}
                </div>

                {feedback.length > 0 && <div className="p-1.5 leading-none text-xs font-medium text-center bg-red-400 text-white rounded-md mt-2">{feedback}</div>}
            </div>

            <div className="h-150 overflow-y-auto max-sm:h-[60vh]">{
                error.length ? <div className="w-full h-full pb-16 grid place-items-center select-none text-red-500 leading-none">{error}</div> 
                : loading ? <div className="w-full h-full pb-16 grid place-items-center select-none text-gray-400/60 leading-none text-2xl"><FontAwesomeIcon icon={faCircleNotch} className="animate-spin" /></div> 
                : uploads.length ? <div className="w-full h-full">{uploads.map((upload: any, index: number) => (
                    <Upload 
                        key={upload.upload_id} 
                        index={index} 
                        uploadID={upload.upload_id}
                        accessID ={upload.access_id}
                        title ={upload.title}
                        contentType ={upload.content_type}
                        files ={upload.files}
                        size ={upload.size}
                        uploadDate ={upload.upload_date}
                        views ={upload.views}
                        onRefresh={getUploadHistory}
                        bulkSelect={selecting} 
                        onSelect={updateSelection} 
                    />
                ))}
                    {more && <Button variant="secondary" classes="block w-full mt-3" loading={loadingMore} onClick={loadMore}>Load More</Button>}
                </div>
                : <div className="w-full h-full pb-16 grid place-items-center select-none text-gray-400">You haven't uploaded anything yet</div>
            }</div>
        </Popup>
    );
}

function getTypeIcon(contentType: string) {
    if (contentType == "application/zip") return faFileZipper;

    switch (contentType.split("/")[0]) {
        case "image":
            return faImage;
        case "video":
            return faVideo;
        case "audio":
            return faMusic;
        case "text":
            return faCode;
        case "application":
            return faFilePdf;
        default:
            return faFile;
    }
}

function getTypeColors(contentType: string) {
    if (contentType == "application/zip") return { icon: "text-pink-400", background: "bg-pink-100", border: "border-pink-200" };

    switch (contentType.split("/")[0]) {
        case "image":
            return { icon: "text-emerald-400", background: "bg-emerald-100", border: "border-emerald-200" };
        case "video":
            return { icon: "text-rose-400", background: "bg-rose-100", border: "border-rose-200" };
        case "audio":
            return { icon: "text-purple-400", background: "bg-purple-100", border: "border-purple-200" };
        case "text":
            return { icon: "text-orange-400", background: "bg-orange-100", border: "border-orange-200" };
        case "application":
            return { icon: "text-amber-400", background: "bg-amber-100", border: "border-amber-200" };
        default:
            return { icon: "text-blue-400", background: "bg-blue-100", border: "border-blue-200" };
    }
}

function Upload({ index, uploadID, accessID, title, contentType, files, size, uploadDate, views, bulkSelect, onSelect, onRefresh }: any) {
    const [feedback, setFeedback] = useState<string>("");

    const [uploadTitle, setUploadTitle] = useState<string>(title);
    const [editing, setEditing] = useState<boolean|null>(null);

    const [editLoading, setEditLoading] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);

    const [deletionIntent, setDeletionIntent] = useState<boolean>(false);
    
    async function deleteUpload() {
        if (!deletionIntent) {
            setDeletionIntent(true);
            return;
        }

        setFeedback("");
        setDeleting(true);

        const response = await fetch("/api/uploads", {
            method: "DELETE", 
            body: JSON.stringify({ uploadid: uploadID })
        });

        const json: any = await response.json();

        setDeleting(false);

        if (!response.ok || !json.success) {
            setFeedback("Something went wrong");
            return;
        }

        onRefresh();
    }

    useEffect(() => {
        if (editing || editing == null) return;

        setFeedback("");
        setEditLoading(true);

        (async () => {
            const response = await fetch("/api/uploads", {
                method: "PATCH",
                body: JSON.stringify({
                    uploadid: uploadID,
                    name: uploadTitle
                })
            });

            const json: any = await response.json();

            if (!response.ok || !json.success) {
                switch (response.status) {
                    case 401:
                        setFeedback("Sign in to change upload names");
                        break;
                    case 404:
                        setFeedback("Upload not found");
                        break;
                    default:
                        setFeedback("Something went wrong");
                        break;
                }
            }

            setEditLoading(false);
        })();
    }, [editing]);

    const type = useMemo(() => contentType ?? "application/octet-stream", [contentType]);
    const colors = useMemo(() => getTypeColors(type), [type]);

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: "easeOut", delay: Math.min(index, 10) * 0.05 }}
                className={`w-full p-1.5 rounded border border-gray-300 flex justify-between items-center gap-3 cursor-pointer relative overflow-hidden duration-150 ${index ? "mt-3" : ""} dark:border-neutral-700`}
                //onClick={openUpload}
            >
                {(feedback.length > 0) && <div className="absolute bottom-0 left-0 right-0 text-center text-xs font-medium p-1 bg-red-300/25 text-red-500">{feedback}</div>}

                <div className="min-w-0">
                    <div className={`inline-grid place-items-center align-middle w-9 h-9 aspect-square mr-2.5 rounded-xs border ${colors.background} ${colors.icon} ${colors.border} max-sm:hidden`}>
                        <FontAwesomeIcon icon={getTypeIcon(type)} />
                    </div>

                    <div className="inline-block align-middle max-w-full">
                        <strong className="flex items-center gap-1 text-sm" title={uploadTitle}>
                             {editing ? (
                                   <input 
                                        type="text" 
                                        value={uploadTitle} 
                                        onChange={(e) => setUploadTitle(e.target.value)} 
                                        onBlur={() => setEditing(false)} 
                                        className="font-semibold bg-transparent outline-hidden max-sm:w-full max-sm:min-w-0" 
                                        autoFocus 
                                   />
                              ) : <div className="font-semibold text-gray-800 dark:text-white max-sm:truncate">{uploadTitle.length > 22 ? uploadTitle.slice(0, 22) + "..." : uploadTitle}</div>}

                            <div className={`ml-1 cursor-pointer duration-150`} title="Edit Name" onMouseDown={(e: any) => e.preventDefault()} onClick={() => setEditing(!editing)}>
                                {editLoading ? <FontAwesomeIcon icon={faCircleNotch} className="animate-spin opacity-65" /> : editing ? <FontAwesomeIcon icon={faCheck} /> : <FontAwesomeIcon icon={faPenToSquare} />}
                            </div>
                        </strong>

                        <div className={`text-xs font-medium opacity-65 mt-0.5 select-none`}>{files} File{files > 1 ? "s" : ""} &middot; {formatBytes(size)} &middot; {new Date(uploadDate).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} &middot; {views} View{views != 1 ? "s" : ""}</div>
                    </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <Button url={`/${accessID}`} target="_blank" variant="secondary" padding="py-2 px-1.5">
                        <FontAwesomeIcon icon={faUpRightFromSquare} className="pointer-events-none" />
                    </Button>

                    <Button variant="destructive" padding="py-2 px-1.5" loading={deleting} onClick={deleteUpload}>
                        <FontAwesomeIcon icon={faTrashAlt} className="pointer-events-none" />
                    </Button>

                    {bulkSelect && <input type="checkbox" className="w-4 h-4 ml-1 accent-blue-500" onInput={(e: any) => onSelect(e, uploadID)} />}
                </div>
            </motion.div>
        </AnimatePresence>
    ); 
}