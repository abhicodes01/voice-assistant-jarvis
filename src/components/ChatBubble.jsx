import { motion } from "framer-motion";

export default function ChatBubble({ text, sender = "user" }) {
  const isUser = sender === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`max-w-[70%] p-3 rounded-2xl my-2 text-sm font-gabarito leading-relaxed shadow-md ${
        isUser
          ? "bg-linear-to-r from-blue-500 to-cyan-400 self-end text-white"
          : "bg-gray-800 text-gray-100 self-start"
      }`}
    >
      {text}
    </motion.div>
  );
}
