import { useState, useEffect, useRef } from "react"; // useRef is already imported
import Assistant3D from "../components/Assistant3D";
import ListeningButton from "../components/ListeningButton";
import ChatBubble from "../components/ChatBubble";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import { getGeminiResponse } from "../services/geminiService";
import "../index.css";

const WAKE_WORD = "jarvis";
const STOP_WORD = "stop";
const ACTIVATION_TIMEOUT = 10000;

const commandMap = {
  "open youtube": "https://www.youtube.com",
  "open whatsapp": "https://web.whatsapp.com",
  "open spotify": "https://open.spotify.com",
  "open google": "https://www.google.com",
};

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [isActivated, setIsActivated] = useState(false);
  const [responding, setResponding] = useState(false);
  const [voices, setVoices] = useState([]);
  
  const activationTimerRef = useRef(null);
  const chatContainerRef = useRef(null); // <-- NEW: Ref for chat container

  const {
    transcript,
    isListening: recognitionIsListening,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  // Effect to load voices reliably
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length > 0) {
        console.log("Voices loaded:", availableVoices.length);
        setVoices(availableVoices);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Effect to automatically start and restart listening
  useEffect(() => {
    if (!recognitionIsListening && !responding) {
      console.log("Starting/Restarting listener...");
      try {
        startListening();
      } catch (error) {
        console.error("Error attempting to start listening:", error);
      }
    }
  }, [recognitionIsListening, responding, startListening]);

  // Effect to handle activation timeout
  useEffect(() => {
    if (isActivated) {
      console.log(`Starting activation timer (${ACTIVATION_TIMEOUT}ms)`);
      activationTimerRef.current = setTimeout(() => {
        console.log("Activation timed out.");
        setIsActivated(false);
        speakResponse("Standing by.");
      }, ACTIVATION_TIMEOUT);
    }
    return () => {
      if (activationTimerRef.current) {
        clearTimeout(activationTimerRef.current);
        activationTimerRef.current = null;
      }
    };
  }, [isActivated]);

  // Effect to process the transcript
  useEffect(() => {
    if (!transcript || transcript.trim() === "") return;

    const lowerTranscript = transcript.toLowerCase().trim();
    console.log("Transcript received:", lowerTranscript);

    // Check for wake word
    if (!isActivated && lowerTranscript.includes(WAKE_WORD)) {
      console.log("Wake word detected!");
      const wakeWordIndex = lowerTranscript.indexOf(WAKE_WORD);
      const command = lowerTranscript
        .substring(wakeWordIndex + WAKE_WORD.length)
        .trim();

      if (command.length > 0) {
        handleUserSpeech(command);
      } else {
        setIsActivated(true);
        speakResponse("Yes, sir?");
      }
      resetTranscript();
    } else if (isActivated) {
      if (lowerTranscript.includes(STOP_WORD)) {
        console.log("Stop word detected. Deactivating.");
        setIsActivated(false);
        speakResponse("Standing by.");
        resetTranscript();
        return; 
      }

      console.log("Processing command post-activation:", lowerTranscript);
      const wakeWordIndex = lowerTranscript.indexOf(WAKE_WORD);
      let command = lowerTranscript;
      if (wakeWordIndex !== -1) {
        command = lowerTranscript
          .substring(wakeWordIndex + WAKE_WORD.length)
          .trim();
      }
      handleUserSpeech(command);
      resetTranscript();
    }
  }, [transcript]);

  // --- NEW: Effect to auto-scroll chat container ---
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]); // Runs every time 'messages' array changes
  // --- End of new effect ---

  // Speak function
  const speakResponse = (text) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);

    const availableVoices = window.speechSynthesis.getVoices().length
      ? window.speechSynthesis.getVoices()
      : voices;

    const preferredVoice =
      availableVoices.find(
        (v) =>
          v.name.toLowerCase().includes("daniel") ||
          v.name.toLowerCase().includes("google uk english male")
      ) ||
      availableVoices.find(
        (v) =>
          v.name.toLowerCase().includes("en-us") &&
          v.name.toLowerCase().includes("male")
      ) ||
      availableVoices.find((v) => v.lang.startsWith("en-US"));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    } else {
      console.warn("No preferred voice found. Using system default.");
    }

    utterance.rate = 1.05;
    utterance.pitch = 0.9;
    utterance.volume = 1;
    window.speechSynthesis.speak(utterance);
  };

  // Handle the AI interaction
  const handleUserSpeech = async (text) => {
    if (!text || text.trim() === "") {
      setIsActivated(false);
      return;
    }

    if (recognitionIsListening) {
      stopListening();
    }
    setIsActivated(false);

    setMessages((prev) => [...prev, { sender: "user", text }]);

    // Local Command Handling
    const lowerText = text.toLowerCase().trim();
    let handledLocally = false;
    for (const command in commandMap) {
      if (lowerText.includes(command)) {
        const url = commandMap[command];
        const appName = command.replace("open ", "");
        const replyText = `Opening ${
          appName.charAt(0).toUpperCase() + appName.slice(1)
        }, sir.`;
        setMessages((prev) => [...prev, { sender: "ai", text: replyText }]);
        speakResponse(replyText);
        window.open(url, "_blank");
        handledLocally = true;
        break;
      }
    }
    if (handledLocally) {
      setResponding(false);
      return;
    }
    // End Local Command Handling

    // Send to Gemini
    try {
      setResponding(true);
      const aiReply = await getGeminiResponse(text);
      const cleanedReply = aiReply.replace(/[*#]/g, "").trim();
      setMessages((prev) => [...prev, { sender: "ai", text: cleanedReply }]);
      speakResponse(cleanedReply);
    } catch (error) {
      console.error("AI Error:", error);
      const errMsg = "Sorry, I ran into a problem.";
      setMessages((prev) => [...prev, { sender: "ai", text: errMsg }]);
      speakResponse(errMsg);
    } finally {
      setResponding(false);
    }
  };

  // Handle mic click
  const handleInteraction = () => {
    if (responding) return;

    if (isActivated) {
      setIsActivated(false);
      resetTranscript();
      speakResponse("Cancelled.");
    } else {
      setIsActivated(true);
      resetTranscript();
      speakResponse("Listening...");
    }
  };

  // Return/Render
  return (
    <div className="relative grid-background flex flex-col items-center justify-center min-h-screen text-white overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-t from-[#001020] via-[#020617] to-[#050818]">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.2) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center w-full px-4 py-8">
        {/* --- MODIFIED DIV --- */}
        <div
          ref={chatContainerRef} // <-- NEW: Assign the ref
          className="w-full max-w-md h-[20vh] overflow-y-auto no-scrollbar bg-transparent backdrop-blur-md p-4 rounded-2xl shadow-lg mb-6 flex flex-col gap-3"
        >
          {messages.map((msg, i) => (
            <ChatBubble key={i} sender={msg.sender} text={msg.text} />
          ))}
        </div>
        {/* --- END OF MODIFIED DIV --- */}

        <Assistant3D listening={isActivated} responding={responding} />

        <ListeningButton listening={isActivated} onClick={handleInteraction} />
      </div>
    </div>
  );
}