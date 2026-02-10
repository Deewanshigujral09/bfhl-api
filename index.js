require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();

// ---------------- Middleware ----------------
app.use(express.json({ limit: "10kb" }));
app.use(cors());

// ---------------- GET /health ----------------
app.get("/health", (req, res) => {
  return res.status(200).json({
    is_success: true,
    official_email: process.env.OFFICIAL_EMAIL,
  });
});

// ---------------- Helper Functions ----------------

// Prime Check
function isPrime(num) {
  if (num < 2) return false;
  for (let i = 2; i * i <= num; i++) {
    if (num % i === 0) return false;
  }
  return true;
}

// GCD
function gcd(a, b) {
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}

// LCM
function lcm(a, b) {
  return (a * b) / gcd(a, b);
}

// ---------------- Gemini AI Function ----------------

async function askGemini(question) {
  try {
    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

    const response = await axios.post(
      `${url}?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [{ text: question + " Answer in one word only." }],
          },
        ],
      }
    );

    const text =
      response.data.candidates[0].content.parts[0].text;

    // ✅ Extract last word instead of first
    const words = text.trim().split(/\s+/);
    return words[words.length - 1].replace(/[^\w]/g, "");
  } catch (err) {
    console.error("Gemini Error:", err.response?.data || err.message);
    return "Unavailable";
  }
}


// ---------------- POST /bfhl ----------------
app.post("/bfhl", async (req, res) => {
  try {
    const body = req.body;

    // Must be JSON object
    if (!body || typeof body !== "object") {
      return res.status(400).json({
        is_success: false,
        official_email: process.env.OFFICIAL_EMAIL,
        error: "Invalid JSON body",
      });
    }

    const keys = Object.keys(body);

    // Must contain exactly ONE key
    if (keys.length !== 1) {
      return res.status(400).json({
        is_success: false,
        official_email: process.env.OFFICIAL_EMAIL,
        error: "Request must contain exactly one key",
      });
    }

    const key = keys[0];
    let data;

    // ---------------- Fibonacci ----------------
    if (key === "fibonacci") {
      const n = body[key];

      if (!Number.isInteger(n) || n <= 0 || n > 50) {
        return res.status(400).json({
          is_success: false,
          official_email: process.env.OFFICIAL_EMAIL,
          error: "Fibonacci input must be integer between 1 and 50",
        });
      }

      let fib = [0, 1];
      for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
      }

      data = fib.slice(0, n);
    }

    // ---------------- Prime ----------------
    else if (key === "prime") {
      const arr = body[key];

      if (!Array.isArray(arr)) {
        return res.status(400).json({
          is_success: false,
          official_email: process.env.OFFICIAL_EMAIL,
          error: "Prime input must be an array",
        });
      }

      data = arr.filter((x) => Number.isInteger(x) && isPrime(x));
    }

    // ---------------- LCM ----------------
    else if (key === "lcm") {
      const arr = body[key];

      if (!Array.isArray(arr) || arr.length < 2) {
        return res.status(400).json({
          is_success: false,
          official_email: process.env.OFFICIAL_EMAIL,
          error: "LCM input must be an array of at least 2 integers",
        });
      }

      data = arr.reduce((a, b) => lcm(a, b));
    }

    // ---------------- HCF ----------------
    else if (key === "hcf") {
      const arr = body[key];

      if (!Array.isArray(arr) || arr.length < 2) {
        return res.status(400).json({
          is_success: false,
          official_email: process.env.OFFICIAL_EMAIL,
          error: "HCF input must be an array of at least 2 integers",
        });
      }

      data = arr.reduce((a, b) => gcd(a, b));
    }

    // ---------------- AI ----------------
    else if (key === "AI") {
      const question = body[key];

      if (typeof question !== "string" || question.length < 3) {
        return res.status(400).json({
          is_success: false,
          official_email: process.env.OFFICIAL_EMAIL,
          error: "AI input must be a valid string question",
        });
      }

      data = await askGemini(question);
    }

    // ---------------- Invalid Key ----------------
    else {
      return res.status(400).json({
        is_success: false,
        official_email: process.env.OFFICIAL_EMAIL,
        error: "Invalid key provided",
      });
    }

    // Success Response Format
    return res.status(200).json({
      is_success: true,
      official_email: process.env.OFFICIAL_EMAIL,
      data,
    });
  } catch (err) {
    return res.status(500).json({
      is_success: false,
      official_email: process.env.OFFICIAL_EMAIL,
      error: "Internal server error",
    });
  }
});

// ---------------- Start Server ----------------
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
