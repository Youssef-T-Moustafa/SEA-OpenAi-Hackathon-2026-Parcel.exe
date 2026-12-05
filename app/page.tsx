import { Console } from "@/components/console";
import { Manrope } from "next/font/google";
import "@/components/enhanced-console.css";
import "@/components/console-composition.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export default function Home() {
  return <div className={manrope.variable}><Console appearance="enhanced" /></div>;
}
