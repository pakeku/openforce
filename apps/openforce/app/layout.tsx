import type { ReactNode } from "react"
import { Roboto, Roboto_Mono } from "next/font/google"
import AppFrame from "@/components/AppFrame"
import "./globals.css"

const f = Roboto({ subsets: ["latin"], weight: ["400", "500"], variable: "--f" })
const m = Roboto_Mono({ subsets: ["latin"], variable: "--m" })

export const metadata = { title: "Openforce", description: "Open-source CRM platform" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={f.variable + " " + m.variable}>
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded" /></head>
      <body><AppFrame>{children}</AppFrame></body>
    </html>
  )
}
