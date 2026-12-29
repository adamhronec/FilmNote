import { ImageManipulator } from "expo-image-manipulator";

// Rendering a resized image forces the platform to decode the source pixels.
export async function validateImage(uri: string): Promise<void> {
  const context = ImageManipulator.manipulate(uri);
  try {
    const image = await context.resize({ width: 1, height: 1 }).renderAsync();
    try {
      if (image.width < 1 || image.height < 1) throw new Error("Reference image is unreadable.");
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
