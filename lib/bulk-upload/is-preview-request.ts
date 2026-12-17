import { NextRequest } from "next/server";

// `?mode=preview` checks the file and returns its rows and errors without
// saving anything.
export function isPreviewRequest(request: NextRequest) {
  return request.nextUrl.searchParams.get("mode") === "preview";
}
