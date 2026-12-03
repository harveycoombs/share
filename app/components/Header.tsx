"use client";
import { useState, useEffect, useCallback, useContext, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEllipsis, faPlus } from "@fortawesome/free-solid-svg-icons";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import { AnimatePresence } from "motion/react";

import { UserContext } from "@/app/context/UserContext";
import Button from "@/app/components/common/Button";
import Settings from "@/app/components/popups/Settings";
import Panel from "@/app/components/common/Panel";

export default function Header() {
    const path = usePathname();
    const user = useContext(UserContext);

    if (user && (path.startsWith("/signin") || path == "/signup")) {
        window.location.href = "/";
    }

    if (path.startsWith("/signin") || path == "/signup" || path == "/authenticate") return null;

    const [menuIsVisible, setMenuVisibility] = useState<boolean>(false);
    const [settingsAreVisible, setSettingsVisibility] = useState<boolean>(false);

    const logout = useCallback(async () => {
        await fetch("/api/user/session", { method: "DELETE" });
        window.location.reload();
    }, []);

    const avatarLabel = useMemo(() => `${user?.name} (You)`, [user]);

    useEffect(() => {
        document.addEventListener("click", closeMenu);
        return () => document.removeEventListener("click", closeMenu);
    }, []);

    const closeMenu = useCallback((e: any) => {
        if (e.target.matches("#menu, #menu *, #menu_button, #menu_button *")) return;
        setMenuVisibility(false);
    }, []);
    
    return (
        <motion.header
            initial={{ opacity: 0, y: -100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -100 }}
            transition={{ duration: 0.3, type: "spring", damping: 10, stiffness: 100 }}
            className="p-5 flex justify-end items-center select-none"
        >
            <Panel classes="backdrop-blur bg-white/10 max-sm:w-full">
                {user ? (
                    <nav className="flex items-center gap-2.5 relative">
                        <div className={`relative rounded outline ${user.plus ? "outline-amber-400" : "outline-gray-300"} overflow-hidden`}>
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

                            {!!user.subscriptionStartDate && (
                                <div className="z-50 absolute -bottom-px -right-px w-fit h-fit text-xs py-px leading-none rounded-tl bg-amber-400 text-white">
                                    <FontAwesomeIcon icon={faPlus} className="block" />
                                </div>
                            )}
                        </div>

                        <div id="menu_button" className="inline-block align-middle text-xl text-gray-400/60 leading-none translate-y-px cursor-pointer duration-150 hover:text-gray-400 active:text-gray-500/85" onClick={() => setMenuVisibility(!menuIsVisible)}>
                            <FontAwesomeIcon icon={faEllipsis} />
                        </div>

                        <AnimatePresence>
                            {menuIsVisible && (
                                <div id="menu" className="absolute top-[120%] right-0 overflow-hidden bg-white border border-gray-200/50 rounded-lg shadow-lg w-38">
                                    <HeaderSubMenuItem first={true} onClick={() => setSettingsVisibility(true)}>Settings</HeaderSubMenuItem>
                                    <HeaderSubMenuItem red={true} onClick={logout}>Log out</HeaderSubMenuItem>
                                </div>
                            )}
                        </AnimatePresence> 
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

function HeaderSubMenuItem({ url = "", children, classes = "", first = false, red = false, ...rest }: any) {
    const color = red ? "text-red-500 hover:bg-red-50" : "text-gray-700 hover:bg-gray-100/50";
    const classList = `block px-2.5 py-1.75 text-[0.8rem] font-medium ${first ? "" : "border-t border-gray-200/50"} ${color} duration-150 cursor-pointer${classes}`;

    return url.length ? <Link href={url} target="_blank" rel="noopener noreferrer" className={classList} {...rest}>{children}</Link> : <div className={classList} {...rest}>{children}</div>;
}