// deno-lint-ignore-file
// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
// import { createClient } from "npm:@supabase/supabase-js@2";
import { load } from "jsr:@std/dotenv";


await load({ envPath: "../../../.env", export: true });
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "http://localhost:5173",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface CheckAnswerRequest {
  question: string;
  answer: string;
}

interface AnalysisResult {
  factuality_score: number;
  classification: string;
  explanation: string;
  sources: Array<string | { url: string; title?: string; description?: string }>;
  answer: string;
  highlights: Array<{ start: number; end: number; type: string }>;
}

console.log("🔥 Edge function LOADED by Supabase runtime");

Deno.serve(async (req: Request) => {
  console.log("CORS Preflight check.",req.method);
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }
  try {
    console.log("Received request to check answer.");
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
    console.log("Auth Header:", authHeader);
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { question, answer }: CheckAnswerRequest = await req.json();

    if (!question || !answer) {
      return new Response(
        JSON.stringify({ error: "Question and answer are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
    console.log("Received question and answer for analysis.", { question, answer });
    const analysisResult = await analyzeAnswer(question, answer);

    const { error: insertError } = await supabaseClient
      .from("analysis_history")
      .insert({
        user_id: user.id,
        question,
        answer,
        factuality_score: analysisResult.factuality_score,
        classification: analysisResult.classification,
        explanation: analysisResult.explanation,
        sources: analysisResult.sources,
        highlights: analysisResult.highlights,
      });

    if (insertError) {
      console.error("Error saving analysis:", insertError);
    }

    return new Response(JSON.stringify(analysisResult), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error processing request:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

async function analyzeAnswer(
  question: string,
  answer: string
): Promise<AnalysisResult> {
  const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");

  if (!GROQ_API_KEY) {
    console.error("Missing GROQ_API_KEY in environment");
    return {
      factuality_score: 0,
      classification: "Error",
      explanation: "Missing OpenAI API key on the server.",
      sources: [],
      answer,
      highlights: [],
    };
  }

  // Build strict system + user prompts
  const systemPrompt = `You are an AI truth detection system. 
Analyze the provided question and answer for factual accuracy, completeness, and hallucinations.
Return output as a single valid JSON object only, matching this schema:

{
  "factuality_score": <number 0-100>,
  "classification": "<Factual or Contains Hallucinations>",
  "explanation": "<detailed explanation>",
  "sources": ["<source1>", "<source2>", {"url":"...","title":"...","description":"..."}],
  "highlights": [
    {"start": <start_position>, "end": <end_position>, "type": "factual or nonfactual"}
  ],
  "answer": "<the same or annotated answer>"
}

Rules:
- Do not include any text outside the JSON.
- If unsure about factuality, reduce the factuality_score and explain why.
- Return an empty highlights array if unsure about positions.`;

  const userPrompt = `Question: ${question}

Answer: ${answer}

Now return only the JSON result.`;
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "user", content: `${userPrompt}\nLLM Answer: ${systemPrompt}\nIs this accurate? Explain.` }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API Error:", response.status, errorText);
      return {
        factuality_score: 0,
        classification: "Error",
        explanation: `OpenAI API returned ${response.status}: ${errorText}`,
        sources: [],
        answer,
        highlights: [],
      };
    }

    const result = await response.json();
    const rawText = result.choices?.[0]?.message?.content?.trim() ?? "";

    // 🔹 Try parsing JSON from model output
    let parsed: any;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      // Attempt to extract JSON substring if extra text appears
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          console.error("Failed to parse OpenAI JSON output:", rawText);
        }
      }
    }

    if (!parsed) {
      return {
        factuality_score: 0,
        classification: "Error",
        explanation: "Model did not return valid JSON. Raw output included in logs.",
        sources: [],
        answer,
        highlights: [],
      };
    }

    // 🔹 Normalize fields to your AnalysisResult interface
    const resultObj: AnalysisResult = {
      factuality_score:
        typeof parsed.factuality_score === "number"
          ? parsed.factuality_score
          : 0,
      classification:
        typeof parsed.classification === "string"
          ? parsed.classification
          : "Unknown",
      explanation:
        typeof parsed.explanation === "string"
          ? parsed.explanation
          : "No explanation provided.",
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      answer: typeof parsed.answer === "string" ? parsed.answer : answer,
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights.map((h: any) => ({
          start: typeof h.start === "number" ? h.start : 0,
          end: typeof h.end === "number" ? h.end : 0,
          type: typeof h.type === "string" ? h.type : "nonfactual",
        }))
        : [],
    };

    return resultObj;
  } catch (err) {
    console.error("Unexpected error calling OpenAI:", err);
    return {
      factuality_score: 0,
      classification: "Error",
      explanation: `Unexpected error while calling OpenAI: ${err}`,
      sources: [],
      answer,
      highlights: [],
    };
  }
}

