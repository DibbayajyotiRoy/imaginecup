import { NextResponse } from "next/server";
import { generateRecommendation } from "@/lib/engine";

export async function POST(req: Request) {
    try {
        const signal = await req.json();
        const recommendation = await generateRecommendation(signal);
        return NextResponse.json(recommendation);
    } catch (error: any) {
        console.error("AI Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
