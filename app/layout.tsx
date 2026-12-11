import type { Metadata,Viewport } from "next";
import "./globals.css";
export const metadata:Metadata={title:"CLOCKWORK · Working hours",description:"Private working hours and Kentlincs timesheets",manifest:"/manifest.webmanifest",icons:{icon:"/clockwork-icon.svg",apple:"/clockwork-icon-192.png"},appleWebApp:{capable:true,title:"CLOCKWORK",statusBarStyle:"default"}};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#101827"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en-GB"><body>{children}</body></html>}
