import { createSubscribeHandler } from "@/lib/newsletterHandlers.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const POST = createSubscribeHandler();
