import type { MetadataRoute } from "next";
import { getPublicStoreConfig } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  const storeConfig = getPublicStoreConfig();

  return {
    name: storeConfig.storeName,
    short_name: storeConfig.shortName,
    description:
      "متجر رَونق للملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات القطنية الراقية، والأحذية — Rawnaq Fashion & Home.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#9b7338",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
