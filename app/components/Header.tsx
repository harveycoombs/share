"use client";
import { useState, useContext, useMemo, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import { AnimatePresence } from "motion/react";

import { UserContext } from "@/app/context/UserContext";
import Button from "@/app/components/common/Button";
import Settings from "@/app/components/popups/Settings";
import Panel from "@/app/components/common/Panel";
import Icon from "@/app/components/common/Icon";
import Pill from "@/app/components/common/Pill";

export default function Header() {
    const router = useRouter();
    const path = usePathname();
    const user = useContext(UserContext);

    useEffect(() => {
        if (user && (path.startsWith("/signin") || path == "/signup")) {
            router.push("/");
        }
    }, []);

    const [settingsAreVisible, setSettingsVisibility] = useState<boolean>(false);

    const avatarLabel = useMemo(() => `${user?.name} (You)`, [user]);

    if (path.startsWith("/signin") || path === "/signup" || path === "/mfa" || path === "/verify") return null;
    
    return (
        <header className="p-5 flex justify-between items-center select-none max-md:gap-5">
            <Panel classes="backdrop-blur bg-white/10 max-md:shrink-0">
                <Link href="/" className="duration-150 cursor-pointer select-none group hover:opacity-80 active:opacity-60" draggable={false}>
                    <Icon size={user ? 39 : 44} className="block duration-150 group-active:scale-97" />
                </Link>
            </Panel>

            <Panel classes={`w-fit backdrop-blur bg-white/10 ${user ? "max-md:justify-end" : "max-md:w-full"}`}>
                {user ? (
                    <nav className="flex items-center gap-2.5 relative">
                        <Pill text={user.subscriptionStartDate ? "Plus" : "Free"} color={user.subscriptionStartDate ? "amber" : "gray"} />

                        <button className="relative rounded outline outline-gray-300 overflow-hidden cursor-pointer duration-150 hover:opacity-80 active:opacity-60 active:scale-97 dark:outline-neutral-700" onClick={() => setSettingsVisibility(true)}>
                            {user.avatar?.length ? (
                                <Image 
                                    src={user.avatar}
                                    alt={avatarLabel} 
                                    title={avatarLabel}
                                    width={39} 
                                    height={39}
                                    className="block rounded object-cover aspect-square border-2 border-white dark:border-neutral-950"
                                    draggable={false}
                                />
                            ) : (
                                <div className="w-9.75 h-9.75 rounded border-3 border-white bg-gray-50 grid place-items-center text-lg text-gray-300 dark:border-neutral-950 dark:bg-neutral-900 dark:text-neutral-600">
                                    <FontAwesomeIcon icon={faUser} />
                                </div>
                            )}
                        </button>
                    </nav>
                ) : (
                    <nav className="flex items-center gap-3">
                        <Button url="/signin" classes="block max-md:w-1/2">Sign In</Button>
                        <Button url="/signup" classes="block max-md:w-1/2" variant="secondary">Sign Up</Button>
                    </nav>
                )}
            </Panel>

            <AnimatePresence>
                {settingsAreVisible && user && <Settings onClose={() => setSettingsVisibility(false)} />}
            </AnimatePresence>
        </header>
    );
}