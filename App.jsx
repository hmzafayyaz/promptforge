import { useState } from "react";
import { OpenAI } from "openai";

// 1. Instantiate the OpenAI client once (for chat models)
const client = new OpenAI({
  apiKey: import.meta.env.VITE_HF_TOKEN,
  baseURL: import.meta.env.VITE_HF_API_URL,
  dangerouslyAllowBrowser: true,
});

const MODELS = [
  { value: "meta-llama/Llama-3.1-8B-Instruct", label: "Llama-3.1 (chat)", type: "chat" }
];

export default function App() {
  const [model, setModel] = useState(MODELS[0].value);
  const [inputValue, setInputValue] = useState("");
  const [responseValue, setResponseValue] = useState("");
  const [unsupported, setUnsupported] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!inputValue.trim()) return;

    setUnsupported(false);
    setResponseValue("");
    setLoading(true);

    // Find selected model type
    const sel = MODELS.find((m) => m.value === model);
    try {
      let resultText = "";

      if (sel.type === "chat") {
        // Chat completion via OpenAI SDK
        const completion = await client.chat.completions.create({
          model: sel.value,
          messages: [{ role: "user", content: inputValue }],
        });
        resultText = completion.choices?.[0]?.message?.content || "";
      } else {
        // Text generation via fetch to HF Inference API
        const apiBase = import.meta.env.VITE_API_BASE;
        const token   = import.meta.env.VITE_HUGGINGFACE_TOKEN;
        const url     = `${apiBase}/models/${sel.value}`;

        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            inputs: inputValue,
            parameters: { max_new_tokens: 100, temperature: 0.7 },
            options:    { wait_for_model: true },
          }),
        });

        if (res.status === 404) throw new Error("Model unsupported");
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`HTTP ${res.status}: ${txt}`);
        }

        const data = await res.json();
        resultText = data[0]?.generated_text?.trim() || "";
      }

      setResponseValue(resultText.trim());
    } catch (err) {
      console.error("❌ Error:", err);
      if (err.message.includes("unsupported")) {
        setUnsupported(true);
      } else {
        setResponseValue(`⚠️ ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4 py-12">
      {/* Grey content wrapper */}
      <div className="w-full max-w-2xl bg-gray-800 rounded-2xl shadow p-8 space-y-6">
        <h1 className="text-4xl font-extrabold text-center">Prompt Forge</h1>

        {/* Model Selector */}
        <div>
          <label htmlFor="model" className="block text-sm font-medium">
            Model
          </label>
          <select
            id="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 block w-full rounded border-gray-300 bg-gray-800 text-white"
            disabled={loading}
          >
            {MODELS.map((m) => (
              <option key={m.value} value={m.value} className="bg-gray-800 text-white">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Text Input */}
        <textarea
          className="w-full h-32 p-4 border rounded bg-gray-800 text-white"
          placeholder="Type something…"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={loading}
        />

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-3 bg-blue-600 text-white rounded"
        >
          {loading ? "Generating…" : "Generate"}
        </button>

        {/* Response / Fallback */}
        <div className="p-4 bg-gray-800 border rounded min-h-[120px]">
          {unsupported ? (
            <div className="text-center space-y-2">
              <p>Model not supported right now. Try Friendli Bot or <a href="/contact" className="underline">Contact us</a>.</p>
            </div>
          ) : responseValue ? (
            <pre className="whitespace-pre-wrap">{responseValue}</pre>
          ) : (
            <span className="text-gray-400">Your AI response will appear here.</span>
          )}
        </div>
      </div>
    </div>
  );
}