import path from "node:path";
import { Font } from "@react-pdf/renderer";

let registered = false;

export function registerJapaneseFont() {
  if (registered) return;
  const fontPath = path.join(process.cwd(), "public/fonts/NotoSansJP-Regular.otf");
  Font.register({
    family: "NotoSansJP",
    src: fontPath,
  });
  registered = true;
}

export const JP_FONT = "NotoSansJP";
