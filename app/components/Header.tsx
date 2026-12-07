"use client";
import { useState, useContext, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import { AnimatePresence } from "motion/react";

import { UserContext } from "@/app/context/UserContext";
import Button from "@/app/components/common/Button";
import Settings from "@/app/components/popups/Settings";
import Panel from "@/app/components/common/Panel";
import Icon from "@/app/components/common/Icon";

const EXCLUDED_PATHS = ["/signin", "/signup", "/mfa"];

export default function Header() {
    const router = useRouter();
    const path = usePathname();
    const user = useContext(UserContext);

    const isExcludedPath = EXCLUDED_PATHS.some((excludedPath: string) => path.startsWith(excludedPath));

    if (user && isExcludedPath) {
        router.push("/");
    } else if (isExcludedPath) return null;

    const [settingsAreVisible, setSettingsVisibility] = useState<boolean>(false);

    const avatarLabel = useMemo(() => `${user?.name} (You)`, [user]);
    
    return (
        <motion.header
            initial={{ opacity: 0, y: -100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -100 }}
            transition={{ duration: 0.3, type: "spring", damping: 10, stiffness: 100 }}
            className="p-5 flex justify-between items-center select-none"
        >
            <Panel classes="backdrop-blur bg-white/10">
                <Link href="/" className="duration-150 cursor-pointer select-none group hover:opacity-80 active:opacity-60" draggable={false}>
                    <Icon size={user ? 39 : 44} className="block duration-150 group-active:scale-97" />
                </Link>
            </Panel>

            <Panel classes="backdrop-blur bg-white/10">
                {user ? (
                    <nav className="flex items-center gap-2.5 relative">
                        <div className={`w-fit text-xs uppercase font-medium leading-none px-1 py-0.5 rounded-full border ${user.subscriptionStartDate ? "border-amber-400 bg-amber-100 text-amber-600" : "border-gray-400 bg-gray-100 text-gray-600"}`}>
                            {user.subscriptionStartDate ? "Pro" : "Free"}
                        </div>

                        <button className="relative rounded outline outline-gray-300 overflow-hidden cursor-pointer duration-150 hover:opacity-80 active:opacity-60 active:scale-97" onClick={() => setSettingsVisibility(true)}>
                            {user.avatar?.length ? (
                                <Image 
                                    src={user.avatar}
                                    alt={avatarLabel} 
                                    title={avatarLabel}
                                    width={39} 
                                    height={39}
                                    className="block rounded object-cover aspect-square border-2 border-white"
                                    draggable={false}
                                />
                            ) : (
                                <div className="w-9.75 h-9.75 rounded border-3 border-white bg-gray-50 grid place-items-center text-lg text-gray-300">
                                    <FontAwesomeIcon icon={faUser} />
                                </div>
                            )}
                        </button>
                    </nav>
                ) : (
                    <nav className="flex items-center gap-3">
                        <Button url="/signin" classes="block max-sm:w-1/2 max-sm:px-3.25">Sign In</Button>
                        <Button url="/signup" classes="block max-sm:w-1/2 max-sm:px-3.25" variant="secondary">Sign Up</Button>
                    </nav>
                )}
            </Panel>

            <AnimatePresence>
                {settingsAreVisible && user && <Settings onClose={() => setSettingsVisibility(false)} />}
            </AnimatePresence>
        </motion.header>
    );
}