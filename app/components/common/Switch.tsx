import { useState, useEffect } from "react";

interface Properties {
    on?: boolean;
    onChange: (checked: boolean) => any;
    classes?: string;
}

export default function Switch({ on = false, onChange, classes = "" }: Properties) {
    const [checked, setChecked] = useState<boolean>(on);

    useEffect(() => {
        onChange(checked);
    }, [checked]);

    return (
        <button className={`block p-1.5 w-12.5 text-sm font-medium rounded cursor-pointer ${checked ? "bg-blue-600 border-blue-700" : "bg-gray-50 border border-gray-200"} ${classes}`} onClick={() => setChecked(!checked)}>
            <div className={`w-4.75 h-4.75 border border-gray-200 bg-white rounded-sm pointer-events-none duration-150 ${checked ? "ml-4.75" : "ml-0"}`} />
            <input type="checkbox" className="hidden" checked={checked} />
        </button>
    );
}