import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";

interface Properties {
    variant?: "primary" | "secondary" | "destructive";
    children: React.ReactNode;
    url?: string;
    padding?: string;
    classes?: string;
    loading?: boolean;
    disabled?: boolean;
    [key: string]: any;
}

export default function Button({ variant = "primary", children, url, padding = "", classes = "", loading, disabled, ...rest }: Properties) {
    let appearance = "";

    switch (variant) {
        case "primary":
            appearance = "bg-blue-600 border-blue-700 text-white font-medium hover:bg-blue-700 active:bg-blue-800";
            break;
        case "secondary":
            appearance = "bg-transparent border-blue-600 text-blue-600 font-medium hover:bg-blue-600/15 active:bg-blue-600/25";
            break;
        case "destructive":
            appearance = "bg-transparent border-red-600 text-red-600 font-medium hover:bg-red-600/15 active:bg-red-600/25";
            break;
    }

    const classList = `${padding || "px-4.75 py-3.5"} rounded border text-sm leading-none ${appearance} duration-150 ${loading ? "" : "cursor-pointer"} text-center select-none active:scale-96
 ${classes}`;

    return url?.length ? (
        <Link href={url} className={classList} {...rest} draggable={false}>
            {loading ? <FontAwesomeIcon icon={faCircleNotch} className="animate-spin" /> : children}
        </Link>
    ) : (
        <button className={classList} disabled={disabled || loading} {...rest}>
            {loading ? <FontAwesomeIcon icon={faCircleNotch} className="animate-spin" /> : children}
        </button>
    );
}