import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEyeSlash, faEye } from "@fortawesome/free-solid-svg-icons";

interface Properties {
    type?: string;
    classes?: string;
    padding?: string;
    warning?: boolean;
    error?: boolean;
    [key: string]: any;
}

export default function Field({ type, padding = "p-3", classes, warning, error, ...rest }: Properties) {
    const classList = `${padding} text-sm text-gray-700 font-medium rounded bg-gray-50 border border-gray-200 leading-none duration-150 focus:outline-hidden focus:border-blue-600 dark:bg-neutral-900 dark:border-neutral-700/75 dark:text-white ${classes}`;

    const [textVisible, setTextVisible] = useState<boolean>(false);
    
    return (type === "password") ? (
        <div className="relative w-fit">
            <input type={textVisible ? "text" : "password"} className={classList} {...rest} />

            <button onClick={() => setTextVisible(!textVisible)} className="absolute top-1/2 -translate-y-1/2 right-3 text-sm text-gray-500 cursor-pointer dark:text-neutral-500">
                <FontAwesomeIcon icon={textVisible ? faEyeSlash : faEye} />
            </button>
        </div>
    ) : <input type={type ?? "text"} className={classList} {...rest} />;
}