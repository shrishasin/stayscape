import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getCloudinaryClient } from "@/lib/cloudinary";

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "stayscape/properties");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image uploads are allowed" },
        { status: 400 }
      );
    }

    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be smaller than 8 MB" },
        { status: 400 }
      );
    }

    const cloudinary = getCloudinaryClient();
    if (!cloudinary) {
      return NextResponse.json(
        {
          error:
            "Cloudinary credentials are not configured on the server (.env).",
        },
        { status: 503 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
        },
        (err, result) => {
          if (err || !result) {
            reject(err || new Error("Cloudinary upload failed"));
          } else {
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          }
        }
      );
      stream.end(buffer);
    });

    return NextResponse.json({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload image to Cloudinary" },
      { status: 500 }
    );
  }
}
