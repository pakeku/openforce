import "./globals.css"

export const metadata = {
  title: "Openforce build board",
  description: "User stories for the Openforce platform, as a waterfall and a kanban board.",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
