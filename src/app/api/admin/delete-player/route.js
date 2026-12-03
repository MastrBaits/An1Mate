import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Admin deletion is not configured on the server." },
      { status: 503 }
    );
  }

  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!accessToken) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const callerClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } =
    await callerClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const { data: callerProfile, error: profileError } = await callerClient
    .from("profiles")
    .select("is_admin")
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json(
      { error: "Could not verify admin permissions." },
      { status: 500 }
    );
  }
  if (!callerProfile?.is_admin) {
    return NextResponse.json(
      { error: "You do not have permission to delete players." },
      { status: 403 }
    );
  }

  const { userId } = await request.json();
  if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) {
    return NextResponse.json({ error: "Invalid player ID." }, { status: 400 });
  }
  if (userId === authData.user.id) {
    return NextResponse.json(
      { error: "Admin accounts cannot delete themselves here." },
      { status: 400 }
    );
  }

  const adminClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteError) {
    return NextResponse.json(
      { error: "Could not delete the player." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
