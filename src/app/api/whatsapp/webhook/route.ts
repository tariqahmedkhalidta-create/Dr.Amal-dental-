import { repo } from "@/lib/repo";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge ?? "ok", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const entries = body?.entry ?? [];
    for (const entry of entries) {
      for (const change of entry?.changes ?? []) {
        for (const status of change?.value?.statuses ?? []) {
          const id = status?.id as string | undefined;
          const state = String(status?.status ?? "");
          if (!id) continue;
          if (state === "delivered" || state === "read") await repo.markByProviderId(id, "DELIVERED");
          else if (state === "failed") await repo.markByProviderId(id, "FAILED");
          else if (state === "sent") await repo.markByProviderId(id, "SENT");
        }
      }
    }
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  return Response.json({ received: true });
}
