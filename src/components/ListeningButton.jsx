import { Mic, MicOff } from "lucide-react";

export default function ListeningButton({ listening, onClick }) {
  return (
    <div className="relative z-50 flex items-center justify-center mt-8">
      <button
        onClick={onClick}
        className={`
          w-14 h-14 
          flex items-center justify-center
          rounded-full 
          bg-white 
          transition-all duration-300 ease-in-out 
          shadow-[0_0_20px_rgba(0,0,0,0.3)]
          active:scale-95
          hover:shadow-[0_0_25px_rgba(255,255,255,0.4)]
          focus:outline-none
        `}
        style={{
          cursor: "pointer",
        }}
      >
        {listening ? (
          <MicOff color="black" size={25} />
        ) : (
          <Mic color="black" size={25} />
        )}
      </button>
    </div>
  );
}
