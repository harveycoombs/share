import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [{ hostname: "uploads.share.surf" }]
    },
    turbopack: {
        rules: {
            "./templates/*.html": { type: "text" }
        }
    }
};

export default nextConfig;
import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
