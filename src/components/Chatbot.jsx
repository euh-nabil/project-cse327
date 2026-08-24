
// export default function Chatbot(){
  
//   return (
//     <div className="fixed bottom-6 right-6 flex items-center gap-2 z-50">

//       <div className="bg-white border border-gray-200 rounded-full px-4 py-1 text-sm font-semibold text-teal-700 shadow-sm">
//         Shohayok AI
//       </div>

//       <div className="bg-teal-600 rounded-2xl w-12 h-12 flex items-center justify-center text-2xl shadow-md">
//         🤖
//       </div>

//     </div>
//   );
// }

// Rushmila's part 

"use client";

import { useState, useRef, useEffect } from "react";

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await res.json();

      if (data.error) {
        setMessages([
          ...updatedMessages,
          { role: "assistant", content: "Sorry, something went wrong." },
        ]);
      } else {
        setMessages([
          ...updatedMessages,
          { role: "assistant", content: data.reply },
        ]);
      }
    } catch (err) {
      setMessages([
        ...updatedMessages,
        { role: "assistant", content: "Sorry, something went wrong." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="w-80 h-96 bg-white rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="bg-teal-600 text-white px-4 py-3 font-semibold text-sm">
            Shohayok AI
          </div>

          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
            {messages.length === 0 && (
              <p className="text-gray-400 text-xs text-center mt-4">
                Ask me anything about your trip!
              </p>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-[85%] px-3 py-2 rounded-xl text-sm ${
                  msg.role === "user"
                    ? "bg-teal-600 text-white self-end rounded-br-sm"
                    : "bg-gray-100 text-gray-800 self-start rounded-bl-sm"
                }`}
              >
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="bg-gray-100 text-gray-500 text-sm px-3 py-2 rounded-xl self-start">
                Typing...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="flex border-t border-gray-200">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 text-teal-600 font-semibold text-sm disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2"
      >
        <div className="bg-white border border-gray-200 rounded-full px-4 py-1 text-sm font-semibold text-teal-700 shadow-sm">
          Shohayok AI
        </div>
        <div className="bg-teal-600 rounded-2xl w-12 h-12 flex items-center justify-center text-2xl shadow-md">
          🤖
        </div>
      </button>
    </div>
  );
}