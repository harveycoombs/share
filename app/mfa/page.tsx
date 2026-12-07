import Link from "next/link";

import AuthenticationForm from "./form";
import Logo from "@/app/components/common/Logo";
import Panel from "@/app/components/common/Panel";

export default function Auth() {
    return (
          <main className="min-h-[calc(100vh-101px)] grid place-items-center">
               <section>
                    <Link href="/" className="block w-fit mx-auto mb-5 select-none cursor-pointer duration-150 hover:opacity-80 active:opacity-60">
                         <Logo width={240} height={34} />
                    </Link>
          
                    <strong className="block font-semibold text-gray-900 text-xl text-center mt-2 select-none dark:text-white">Multi-Factor Authentication</strong>
                    <p className="font-medium text-center select-none mb-7">Enter the code shown in your authenticator</p>
     
                    <Panel classes="w-fit mx-auto">
                        <AuthenticationForm />
                    </Panel>
            </section>
        </main>
    );
}