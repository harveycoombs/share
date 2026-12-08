interface Properties {
    text: string;
    color: "gray" | "amber" | "green";
    classes?: string;
    [key: string]: any;
}

export default function Pill({ text, color = "gray", classes = "", ...rest }: Properties) {
    let colors;

    switch (color) {
        case "gray":
            colors = "border-gray-400 bg-gray-100 text-gray-600 dark:border-gray-500 dark:bg-neutral-700 dark:text-neutral-300/80";
            break;
        case "amber":
            colors = "border-amber-400 bg-amber-100 text-amber-600 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400";
            break;
        case "green":
            break;            
    }

    return (
        <div className={`w-fit text-xs uppercase font-medium leading-none px-1 py-0.5 rounded-full border ${colors} ${classes}`} {...rest}>
            {text}
        </div>
    );
}