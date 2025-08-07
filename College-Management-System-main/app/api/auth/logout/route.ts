import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  // Clear all relevant auth cookies
  const response = NextResponse.json({ success: true, message: "Logged out" });
  response.cookies.set("username", "", { path: "/", expires: new Date(0) });
  response.cookies.set("role", "", { path: "/", expires: new Date(0) });
  return response;
}
