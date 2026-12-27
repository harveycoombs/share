import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { getUserStripeCustomerID } from "@/lib/users";
import { getInvoice } from "@/lib/stripe/invoices";

export async function GET(_: NextRequest, { params }: any) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { invoiceid } = await params;

    if (!invoiceid) return NextResponse.json({ error: "Invoice ID was not provided." }, { status: 400 });

    const invoice = await getInvoice(invoiceid);
    const customerid = await getUserStripeCustomerID(user.user_id);

    if (customerid != invoice.customer) return NextResponse.json({ error: "You do not have permission to access this invoice." }, { status: 401 });
    if (!invoice.invoice_pdf?.length) return NextResponse.json({ error: "Specified invoice does not exist or the PDF is currently unavailable." }, { status: 404 });

    const response = await fetch(invoice.invoice_pdf, { mode: "cors" });
    const data = await response.arrayBuffer();

    return new Response(data, { headers: { "Content-Type": "application/pdf" } });
}