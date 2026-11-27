import { DiscoveryError } from "./discovery";

/** Turns a thrown error into a JSON response without leaking internals. */
export function errorResponse(err: unknown): Response {
  if (err instanceof DiscoveryError) {
    return Response.json({ error: { code: err.code, message: err.message } }, { status: err.status });
  }
  console.error(err);
  return Response.json({ error: { code: "INTERNAL", message: "Something went wrong" } }, { status: 500 });
}
