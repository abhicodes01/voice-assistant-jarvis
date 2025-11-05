import { useState, useEffect } from "react";
import Assistant3D from "../components/Assistant3D";
import ListeningButton from "../components/ListeningButton";
import ChatBubble from "../components/ChatBubble";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import { getGeminiResponse } from "../services/geminiService";
import "../index.css";

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);
  const [responding, setResponding] = useState(false);

  // from custom speech recognition hook
  const {
    transcript,
    isListening,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  // keep listening state in sync
  useEffect(() => {
    setListening(isListening);
  }, [transcript, isListening]);

  // when listening stops, process the recognized speech
  useEffect(() => {
    if (!isListening && transcript && transcript.trim() !== "") {
      handleUserSpeech(transcript.trim());
      resetTranscript();
    }
  }, [transcript, isListening]);

  // 🔊 SPEAK function — use Web Speech API for text-to-speech
  const speakResponse = (text) => {
    if (!window.speechSynthesis) return;

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();

    // Try to get a professional male English voice
    utterance.voice =
      voices.find((v) =>
        v.name.toLowerCase().includes("daniel") ||
        v.name.toLowerCase().includes("en-us") ||
        v.name.toLowerCase().includes("google uk english male")
      ) || voices[0];

    utterance.rate = 1.05; // Slightly faster for confident tone
    utterance.pitch = 0.9; // Slightly lower tone for "Jarvis" style
    utterance.volume = 1;
    window.speechSynthesis.speak(utterance);
  };

  // Handle the AI interaction
  const handleUserSpeech = async (text) => {
    if (!text || text.trim() === "") return;

    // Show user message
    setMessages((prev) => [...prev, { sender: "user", text }]);

    try {
      setResponding(true);

      // Add base instruction for AI personality
      const basePrompt = `
        You are Jarvis, a professional AI assistant.
        Speak and respond like a confident, helpful, slightly witty companion.
        Keep responses short, clear, and conversational.
      `;

      const aiReply = await getGeminiResponse(`${basePrompt}\nUser: ${text}\nJarvis:`);

      // Display AI message
      setMessages((prev) => [...prev, { sender: "ai", text: aiReply }]);

      // Make Jarvis speak the reply
      speakResponse(aiReply);
    } catch (error) {
      console.error("AI Error:", error);
      const errMsg = "Sorry, something went wrong.";
      setMessages((prev) => [...prev, { sender: "ai", text: errMsg }]);
      speakResponse(errMsg);
    } finally {
      setResponding(false);
    }
  };

  // Handle mic click (toggle listening)
  const handleInteraction = () => {
    if (!listening) {
      speakResponse("Listening...");
      startListening();
    } else {
      speakResponse("Processing your request...");
      stopListening();
    }
  };

  return (
    <div className="relative grid-background flex flex-col items-center justify-center min-h-screen text-white overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-t from-[#001020] via-[#020617] to-[#050818]">
        {/* subtle grid overlay */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.2) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* actual content */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full px-4 py-8">
        <div className="w-full max-w-md h-[20vh] overflow-y-auto no-scrollbar bg-transparent backdrop-blur-md p-4 rounded-2xl shadow-lg mb-6 flex flex-col gap-3">
          {messages.map((msg, i) => (
            <ChatBubble key={i} sender={msg.sender} text={msg.text} />
          ))}
        </div>

        <Assistant3D listening={listening} responding={responding} />

        <ListeningButton listening={listening} onClick={handleInteraction} />
      </div>
    </div>
  );
}
