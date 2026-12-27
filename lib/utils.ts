export function formatBytes(bytes: number, round: boolean = false): string {
    if (!bytes) return "0 B";

    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const size = Math.floor(Math.log(bytes) / Math.log(1024));

    return round ? `${Math.round(bytes / Math.pow(1024, size))} ${sizes[size]}` : `${(bytes / Math.pow(1024, size)).toFixed(2)} ${sizes[size]}`;
}

export function generateRandomString(length: number = 8): string {
    let result = "";

    for (let i = 0; i < length; i++) {
        result += String.fromCharCode(Math.floor(Math.random() * 26) + 97);
    }

    return result;
}

export function formatMoney(raw: number, locale: string = "en-GB", currency: string = determineCurrency(locale.split("-")[1])): string {
    const formatter = new Intl.NumberFormat(locale, {
        style: "currency", 
        currency
    });

    return formatter.format(raw);
}

export function getPastTimestamp(seconds: number): number {
    const d = new Date();
    d.setSeconds(d.getSeconds() - seconds);

    return d.getTime();
}

export function formatTime(ms: number): string {
    switch (true) {
        case (ms >= 1000 && ms < 60000):
            return `${Math.floor(ms / 1000)}s`;
        case (ms >= 60000 && ms < 3600000):
            return `${Math.floor(ms / 60000)}m`;
        case (ms >= 3600000 && ms < 86400000):
            return `${Math.floor(ms / 3600000)}h`;
        case (ms >= 86400000):
        default:
            return `${ms}ms`;
    }
}

export function normaliseEmail(emailAddress: string): string {
    return (emailAddress ?? "").trim().toLowerCase();
}

export function checkEmailFormatIsValid(emailAddress: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress);
}

export function checkEmailDomainIsProhibited(emailAddress: string): boolean {
    const domains = (process.env.BANNED_EMAIL_DOMAINS ?? "").split(",");
    return domains.includes(emailAddress.trim().toLowerCase().split("@")[1]);
}

export function getCurrencySymbol(currency: string): string {
    switch (currency) {
        case "gbp":
            return "£";
        case "usd":
        case "cad":
        case "aud":
        case "nzd":
            return "$";
        case "eur":
            return "€";
        case "jpy":
            return "¥";
        default:
            return currency.toUpperCase();
    }
}

export function determineCurrency(countryCode: string): string {
    switch (countryCode?.trim()?.toLowerCase()) {
        case "us":
            return "usd";
        case "ca":
            return "cad";
        case "au":
            return "aud";
        case "nz":
            return "nzd";
        default:
            return "gbp";            
    }
}

export function formatStripeDate(created: number): string {
    return new Date(created * 1000).toLocaleDateString(undefined, { year: "numeric", day: "numeric", month: "short" });
}

export function determineIP(headers: Headers): string {
    return headers.get("cf-connecting-ip") || headers.get("x-forwarded-for") || headers.get("x-real-ip") || "";
}

export async function geolocateIP(ip: string|null): Promise<string> {
     if (!ip?.length) return "GB";

     try {
          const response = await fetch(`https://api.country.is/${ip}`);
          const { country }: any = await response.json();
     
          return country?.toUpperCase() || "GB";
     } catch (ex: any) {
          console.error(ex);
          return "GB";
     }
}

export function escapeHTML(raw: string): string {
    return raw
        .replaceAll("&", "&#38;")
        .replaceAll("<", "&#60;")
        .replaceAll(">", "&#62;")
        .replaceAll('"', "&#34;")
        .replaceAll("'", "&#39;")
        .replaceAll("=", "&#61;");
}