import { NextResponse, type NextRequest } from "next/server";
import { cloudinaryFolders } from "@/config/cloudinary-folders";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getAdminSession } from "@/lib/auth/session";
import { createCloudinaryUploadSignature } from "@/lib/cloudinary/upload";
import { requireServerEnv } from "@/lib/env";

function isFolderKey(value: unknown): value is keyof typeof cloudinaryFolders {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(cloudinaryFolders, value)
  );
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request rejected." }, { status: 403 });
  }

  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const folderKey =
    input && typeof input === "object" && "folder" in input
      ? input.folder
      : undefined;

  if (!isFolderKey(folderKey)) {
    return NextResponse.json({ error: "Invalid folder." }, { status: 400 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = cloudinaryFolders[folderKey];
  const signature = createCloudinaryUploadSignature({ folder, timestamp });

  return NextResponse.json({
    apiKey: requireServerEnv("CLOUDINARY_API_KEY"),
    cloudName: requireServerEnv("CLOUDINARY_CLOUD_NAME"),
    folder,
    signature,
    timestamp,
  });
}