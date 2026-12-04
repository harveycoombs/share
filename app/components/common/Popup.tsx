import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

import Button from "@/app/components/common/Button";

interface Properties {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    classes?: string;
    [key: string]: any;
}

export default function Popup({ title, onClose, children, classes, ...rest }: Properties) {
    return (
        <motion.div 
            initial={{ backgroundColor: "color-mix(in oklab,var(--color-gray-900)0%,transparent)", backdropFilter: "blur(0px)" }}
            animate={{ backgroundColor: "color-mix(in oklab,var(--color-gray-900)60%,transparent)", backdropFilter: "blur(4px)" }}
            exit={{ backgroundColor: "color-mix(in oklab,var(--color-gray-900)0%,transparent)", backdropFilter: "blur(0px)" }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed inset-0 z-50 grid place-items-center max-sm:px-5" id="popup" 
            onMouseDown={(e: any) => {if (e.target.matches("#popup")) onClose() }}
        >
            <motion.div 
                initial={{ scale: 0, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1, transition: { duration: 0.15, ease: "easeOut" }}} 
                exit={{ scale: 0, opacity: 0, transition: { duration: 0.15, ease: "easeOut" }}}
                className={`bg-white border border-gray-300 rounded-md dark:bg-neutral-950 dark:border-neutral-700 ${classes}`} 
                {...rest}
            >
                <div className="p-3 border-b border-gray-300 flex justify-between items-center leading-none dark:border-neutral-700">
                    <strong className="font-semibold text-gray-900 select-none dark:text-white">{title}</strong>

                    <Button variant="destructive" padding="py-1.5 px-1" onClick={onClose}>
                        <FontAwesomeIcon icon={faXmark} className="text-base" />
                    </Button>
                </div>

                <div className="px-3 pb-3 max-h-[75vh] overflow-y-auto">
                    {children}
                </div>
            </motion.div>
        </motion.div>
    );
}