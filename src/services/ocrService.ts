import * as ImageManipulator from "expo-image-manipulator";
import { supabase } from "../lib/supabase";

interface OcrResponse {
  success: boolean;
  text?: string;
  error?: string;
}

export async function scanIngredients(imageUri: string): Promise<string> {
  // 1. Validasi gambar
  if (!imageUri) {
    throw new Error("Foto belum dipilih.");
  }

  // 2. Periksa sesi login pengguna
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  // 3. Kompres gambar
  const image = await ImageManipulator.manipulateAsync(
    imageUri,
    [{ resize: { width: 1600 } }],
    {
      compress: 0.7,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  // 4. Validasi hasil kompresi
  if (!image.base64) {
    throw new Error("Gagal memproses gambar.");
  }

  if (image.base64.length > 1300000) {
    throw new Error("Ukuran foto terlalu besar. Silakan pilih foto lain.");
  }

  // 5. Konversi gambar menjadi Data URI
  const base64Image = `data:image/jpeg;base64,${image.base64}`;

  // 6. Panggil Supabase Edge Function
  const { data, error } = await supabase.functions.invoke<OcrResponse>(
    "ocr-scan",
    {
      body: {
        image: base64Image,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    },
  );

  // 7. Tangani error
  if (error) {
    let message = error.message;

    if (error.context instanceof Response) {
      try {
        const result = await error.context.json();
        message = result.error || message;
      } catch {
        // Gunakan pesan error awal
      }
    }

    throw new Error(message);
  }

  // 8. Validasi hasil OCR
  if (!data?.success || !data.text?.trim()) {
    throw new Error(data?.error || "Tidak ada tulisan yang terdeteksi.");
  }

  // 9. Kembalikan hasil pembacaan teks
  return data.text.trim();
}
