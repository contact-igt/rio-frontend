import { createResubscribeHandler } from "@/lib/newsletterHandlers.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const POST = createResubscribeHandler();
