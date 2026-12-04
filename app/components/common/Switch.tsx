import { useState } from "react";

export default function Switch() {
    const [checked, setChecked] = useState<boolean>(false);

    return (
        <button className="p-1.5 text-sm font-medium rounded bg-gray-50 border border-gray-200">
            <div></div>
            <input type="checkbox" className="hidden" checked={checked} />
        </button>
    );
}