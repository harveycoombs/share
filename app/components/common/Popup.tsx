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
            initial={{ backgroundColor: "rgba(0,0,0,0)", backdropFilter: "blur(0px)" }}
            animate={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            exit={{ backgroundColor: "rgba(0,0,0,0)", backdropFilter: "blur(0px)" }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed inset-0 z-50 grid grid-cols-1 place-items-center max-lg:px-5" id="popup" 
            onMouseDown={(e: any) => {if (e.target.matches("#popup")) onClose() }}
        >
            <motion.div 
                initial={{ scale: 0, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1, transition: { duration: 0.15, ease: "easeOut" }}} 
                exit={{ scale: 0, opacity: 0, transition: { duration: 0.15, ease: "easeOut" }}}
                className={`max-w-full bg-white border border-gray-300 rounded-md dark:bg-neutral-950 dark:border-neutral-700 ${classes}`} 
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