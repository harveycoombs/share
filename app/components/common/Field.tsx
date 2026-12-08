interface Properties {
    type?: string;
    classes?: string;
    padding?: string;
    warning?: boolean;
    error?: boolean;
    [key: string]: any;
}

export default function Field({ type, padding = "p-3", classes, warning, error, ...rest }: Properties) {
    return <input type={type ?? "text"} className={`${padding} text-sm text-gray-700 font-medium rounded bg-gray-50 border border-gray-200 leading-none duration-150 focus:outline-hidden focus:border-blue-600 dark:bg-neutral-900 dark:border-neutral-700/75 dark:text-white ${classes}`} {...rest} />;
}