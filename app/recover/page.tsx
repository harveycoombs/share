"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

import Logo from "@/app/components/common/Logo";
import Panel from "@/app/components/common/Panel";
import RecoveryForm from "./form";

export default function RecoveryPage() {
    const [email, setEmail] = useState<string>("");
    
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const emailAddress = params.get("email") ?? "";
    
        setEmail(emailAddress);
    
        if (emailAddress.length) {
            window.history.replaceState({}, "", "/recover");
        }
    }, []);

    return (
          <main className="min-h-[calc(100vh-101px)] grid place-items-center max-xs:grid-cols-1 max-xs:px-5">
               <section className="max-xs:w-full">
                    <Link href="/" className="block w-fit mx-auto mb-5 select-none cursor-pointer duration-150 hover:opacity-80 active:opacity-60">
                         <Logo width={240} height={34} />
                    </Link>
     
                    <strong className="block font-semibold text-gray-900 text-xl text-center mt-2 select-none dark:text-white">Recover Your Account</strong>
                    <p className="font-medium text-center select-none mb-7">Recover using the form below</p>
     
                    <Panel>
                         <RecoveryForm initialEmail={email} />
                    </Panel>
               </section>
          </main>
    );
}