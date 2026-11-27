import { Cairo, Manrope, Reem_Kufi } from "next/font/google";

/** Fonts are downloaded at build time and self-hosted by next/font (no runtime Google requests). */
export const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const reemKufi = Reem_Kufi({
  subsets: ["arabic", "latin"],
  variable: "--font-reem",
  display: "swap",
  preload: false,
});

export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const fontVariables = `${cairo.variable} ${reemKufi.variable} ${manrope.variable}`;
