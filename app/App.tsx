"use client";

import { DownloadIcon, SendIcon, SparklesIcon } from "@/components/Icons";
import Spinner from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { chatWithBot, generateColoringPages } from "@/services/geminiService";
import { ChatMessage } from "@/types";
import React, { useCallback, useEffect, useRef, useState } from "react";

// This is a workaround for using jspdf with TypeScript when it's loaded from a script tag.
declare global {
  interface Window {
    jspdf: any;
  }
}

// Sub-component for the Coloring Book section
const ColoringBookGenerator: React.FC<{
  onGenerate: (theme: string, name: string) => void;
  isLoading: boolean;
}> = ({ onGenerate, isLoading }) => {
  const [theme, setTheme] = useState("space dinosaurs");
  const [name, setName] = useState("Alex");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (theme && name) {
      onGenerate(theme, name);
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">
        Create a Coloring Book
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col space-y-4">
          <Label htmlFor="theme">Theme</Label>
          <Input
            type="text"
            id="theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="e.g., magical forest animals"
            disabled={isLoading}
            required
          />
        </div>
        <div className="flex flex-col space-y-4">
          <Label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Child&apos;s Name
          </Label>
          <Input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Lily"
            disabled={isLoading}
            required
          />
        </div>
        <Button
          type="submit"
          disabled={isLoading || !theme || !name}
          //   className="w-full flex items-center justify-center bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-300 transition-colors duration-300"
          className="w-full"
        >
          {isLoading ? <Spinner className="text-white" /> : <SparklesIcon />}
          <span className="ml-2">
            {isLoading ? "Generating..." : "Generate Pages"}
          </span>
        </Button>
      </form>
    </div>
  );
};

// Sub-component for the Chatbot section
const ChatBot: React.FC<object> = () => {
  const [history, setHistory] = useState<ChatMessage[]>([
    { role: "model", text: "Hi! Ask me for coloring ideas or just say hello!" },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: "user", text: input };
    setHistory((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const botResponse = await chatWithBot([...history, userMessage], input);
      setHistory((prev) => [...prev, { role: "model", text: botResponse }]);
    } catch (error) {
      console.error(error);
      setHistory((prev) => [
        ...prev,
        {
          role: "model",
          text: "Oops! I'm having a little trouble talking right now.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200 flex flex-col h-full max-h-[70vh] md:max-h-full">
      <h2 className="text-2xl font-bold text-gray-800 p-6 border-b border-gray-200">
        Chat with Sparky
      </h2>
      <div className="grow p-4 overflow-y-auto space-y-4">
        {history.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                msg.role === "user"
                  ? "bg-indigo-500 text-white"
                  : "bg-gray-200 text-gray-800"
              }`}
            >
              <p className="text-sm">{msg.text}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 text-gray-800 px-4 py-2 rounded-2xl">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-gray-200 flex items-center"
      >
        <InputGroup>
          <InputGroupInput
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="grow px-3 py-2 border border-gray-300 rounded-l-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Ask something..."
            disabled={isLoading}
          />
          <InputGroupButton
            type="submit"
            disabled={isLoading || !input.trim()}
            // className="bg-indigo-600 text-white   hover:bg-indigo-700 disabled:bg-indigo-300 transition-colors duration-300"
          >
            <SendIcon className="w-5 h-5" />
          </InputGroupButton>
        </InputGroup>
      </form>
    </div>
  );
};

const App: React.FC = () => {
  console.log("API Key:", process.env.API_KEY);
  const [images, setImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [childsName, setChildsName] = useState("");

  const handleGenerate = useCallback(async (theme: string, name: string) => {
    setIsLoading(true);
    setImages([]);
    setError(null);
    setChildsName(name);

    try {
      const generatedImages = await generateColoringPages(theme, name);
      setImages(generatedImages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDownloadPdf = useCallback(() => {
    if (images.length === 0 || !childsName) return;

    // jsPDF is loaded from a script tag in index.html
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const imgWidth = pageWidth - margin * 2;
    const imgHeight = imgWidth; // For 1:1 aspect ratio
    const x = margin;
    const y = (pageHeight - imgHeight) / 2; // Center vertically

    images.forEach((imgData, index) => {
      if (index > 0) {
        doc.addPage();
      }
      const dataUrl = `data:image/png;base64,${imgData}`;
      doc.addImage(dataUrl, "PNG", x, y, imgWidth, imgHeight);
    });

    doc.save(
      `${childsName.toLowerCase().replace(/\s/g, "-")}-coloring-book.pdf`
    );
  }, [images, childsName]);

  return (
    <div className="min-h-screen bg-gray-100 bg-linear-to-br from-indigo-100 via-purple-100 to-pink-100">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">
            AI Coloring Book Factory
          </h1>
          <p className="text-gray-600 mt-2">
            Create personalized coloring pages and chat with an AI friend!
          </p>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-8">
            <ColoringBookGenerator
              onGenerate={handleGenerate}
              isLoading={isLoading}
            />

            {error && (
              <div
                className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md"
                role="alert"
              >
                <p className="font-bold">Oh no!</p>
                <p>{error}</p>
              </div>
            )}

            {images.length > 0 && !isLoading && (
              <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
                <h3 className="text-xl font-bold text-gray-800 mb-4">
                  Your Coloring Pages
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {images.map((img, index) => (
                    <img
                      key={index}
                      src={`data:image/png;base64,${img}`}
                      alt={`Coloring page ${index + 1}`}
                      className="rounded-lg shadow-md border-2 border-gray-200 aspect-square object-cover"
                    />
                  ))}
                </div>
                <button
                  onClick={handleDownloadPdf}
                  className="mt-6 w-full flex items-center justify-center bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 transition-colors duration-300"
                >
                  <DownloadIcon />
                  <span className="ml-2">Download as PDF</span>
                </button>
              </div>
            )}

            {isLoading && (
              <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 text-center">
                <div className="flex justify-center items-center mb-4">
                  <Spinner className="w-10 h-10 text-indigo-500" />
                </div>
                <p className="text-gray-600 font-medium">
                  Generating your magical coloring book... this can take a
                  moment!
                </p>
              </div>
            )}
          </div>

          <div>
            <ChatBot />
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
