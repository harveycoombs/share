import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { cookies } from "next/headers";

import packageJson from "@/package.json";

import "@fortawesome/fontawesome-svg-core/styles.css";
import "./globals.css";

import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import UserProvider from "@/app/context/UserContext";
import { authenticate } from "@/lib/jwt";

const font = Geist({
    weight: ["300", "400", "500", "600", "700", "800", "900"],
    subsets: ["latin"]
});

const description = "The no-frills file sharing service.";

export const metadata: Metadata = {
    metadataBase: new URL("https://www.share.surf"),
    title: `Share · ${packageJson.version}`,
    description,
    icons: {
        icon: "/images/icon.png",
        apple: { url: "/images/icon.png", sizes: "180x180" }
    },
    openGraph: {
        title: "Share",
        description,
        url: "/",
        images: [{
            url: "/images/splash.png",
            width: 1200,
            height: 630,
            alt: "Share splash image"
        }],
        type: "website"
    },
    twitter: {
        card: "summary_large_image",
        title: "Share",
        description,
        creator: "@theharveycoombs"
    }
};

export const viewport: Viewport = {
    themeColor: "#1556F5"
};

export default async function RootLayout({
    children
}: Readonly<{
    children: React.ReactNode;
}>) {
    const token = (await cookies()).get("token")?.value;
    const user = token ? await authenticate(token) : null;

    return (
        <html lang="en">
            <body className={`${font.className} antialiased h-screen bg-white text-gray-400 overflow-x-hidden dark:bg-neutral-950 dark:text-neutral-400`}>
                <UserProvider user={user}>
                    <Header />
                    {children}
                    <Footer />
                </UserProvider>
            </body>
        </html>
    );
}