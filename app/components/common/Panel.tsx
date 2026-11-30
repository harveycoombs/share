interface Properties {
    children: React.ReactNode;
    classes?: string;
    [key: string]: any;
}

export default function Panel({ children, classes = "", ...rest }: Properties) {
    return (
        <div className={`p-3 border bg-white border-gray-300 rounded-md dark:bg-neutral-950 dark:border-neutral-700 ${classes}`} {...rest}>
            {children}
        </div>
    );
}