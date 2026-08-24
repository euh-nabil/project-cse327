import "./globals.css";
import Header from "@/components/Header"; //@ is the src
import Chatbot from "@/components/Chatbot";

// Instruction for Rushmila: Please use this default layout for our website. You may change the navbar code if you want.

export const metadata = {
  title: "TripPlannerBD",
  description: "AI-powered travel planner for Bangladesh",
};

export default function RootLayout( {children} ){ // we'll apply this layout to all

  return (
    <html lang="en">

      <body className="bg-white text-black">

        <Header />
        <main>{children}</main>
        <Chatbot />

      </body>

    </html>

  );
}