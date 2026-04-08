import { useState, useEffect, useRef } from "react";

export default function useSpeechRecognition() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1][0].transcript;
      setTranscript(result);
      console.log("User said:", result);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      console.log("Speech recognition service ended.");
    };

    recognitionRef.current = recognition;
  }, []);

  // --- THIS IS THE UPDATED FUNCTION ---
  const startListening = () => {
    // We removed the "!listening" check here
    if (recognitionRef.current) { 
      try {
        recognitionRef.current.start();
      } catch (error) {
        // Gracefully handle the error if it's already started
        if (error.name === 'InvalidStateError') {
          console.warn("Speech recognition already started, ignoring start() call.");
        } else {
          console.error("Speech recognition start error:", error);
        }
      }
    }
  };
  // --- END OF UPDATED FUNCTION ---

  const stopListening = () => {
    if (recognitionRef.current && listening) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        // Handle potential error if it's already stopping
        if (error.name === 'InvalidStateError') {
          console.warn("Speech recognition already stopping.");
        } else {
          console.error("Speech recognition stop error:", error);
        }
      }
    }
  };

  const resetTranscript = () => setTranscript("");

  return { transcript, isListening: listening, startListening, stopListening, resetTranscript };
}