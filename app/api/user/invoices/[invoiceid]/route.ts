import { NextRequest, NextResponse } from "next/server";

import { getInvoice } from "@/lib/stripe/invoices";

export async function GET(_: NextRequest, { params }: any) {
    const { invoiceid } = await params;

    if (!invoiceid) return NextResponse.json({ error: "Invoice ID was not provided." }, { status: 400 });

    const invoice = await getInvoice(invoiceid);

    if (!invoice.invoice_pdf?.length) return NextResponse.json({ error: "Specified invoice does not exist." }, { status: 404 });
    
    const response = await fetch(invoice.invoice_pdf, { mode: "cors" });
    const data = await response.arrayBuffer();

    return new Response(data, { headers: { "Content-Type": "application/pdf" } });
}