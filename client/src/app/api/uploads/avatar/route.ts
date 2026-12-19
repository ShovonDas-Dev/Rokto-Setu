import { NextResponse } from "next/server";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

type ImgBBResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
};

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status });
}

export async function POST(request: Request) {
  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse("Avatar upload is not configured.", 503);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("Invalid upload request.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return errorResponse("A profile photo file is required.", 400);
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return errorResponse("Only JPG and PNG images are allowed.", 400);
  }

  if (file.size > MAX_BYTES) {
    return errorResponse("Photo must be 2 MB or smaller.", 400);
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return errorResponse("Could not read the uploaded file.", 400);
  }

  const base64 = Buffer.from(buffer).toString("base64");

  const uploadBody = new URLSearchParams();
  uploadBody.set("image", base64);

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: uploadBody.toString(),
      },
    );
  } catch {
    return errorResponse(
      "Could not reach the image upload service. Please try again.",
      502,
    );
  }

  let payload: ImgBBResponse | null = null;
  try {
    payload = (await upstream.json()) as ImgBBResponse;
  } catch {
    payload = null;
  }

  if (!upstream.ok || !payload?.success) {
    const message =
      typeof payload?.error?.message === "string" && payload.error.message.trim()
        ? "Image upload failed. Please try a different photo."
        : "Image upload failed. Please try again.";
    return errorResponse(message, 502);
  }

  const url = payload.data?.display_url || payload.data?.url;
  if (!url || typeof url !== "string") {
    return errorResponse("Image upload did not return a usable URL.", 502);
  }

  return NextResponse.json({ url }, { status: 200 });
}
