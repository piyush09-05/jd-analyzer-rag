import express from "express";
import multer from "multer";
import { extractText } from "unpdf";
import { analyzeResume } from "../services/llm-service.js";
import { setCache, getCache } from "./../utils/redis-util.js";
import crypto from "crypto";

const analyzeRoute = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

analyzeRoute.post("/", upload.single("resume"), async (req, res) => {
    try {
        const { jd } = req.body;
        const file = req.file;

        if (!file) return res.status(400).json({ error: "Resume PDF is required" });
        if (!jd) return res.status(400).json({ error: "Job description is required" });
        if (file.mimetype !== "application/pdf") return res.status(400).json({ error: "File must be a PDF" });

        const uint8Array = new Uint8Array(file.buffer);
        const { text } = await extractText(uint8Array, { mergePages: true });
        const resumeText = text;

        if (!resumeText || resumeText.trim().length === 0) {
            return res.status(400).json({ error: "Could not extract text from PDF" });
        }
        const cacheKey = crypto
            .createHash("sha256")
            .update(resumeText + jd)
            .digest("hex");


        const cached = await getCache(cacheKey);
        if (cached) {
            return res.status(200).json({ success: true, source: "cache", data: cached });
        }

        const analysis = await analyzeResume(resumeText, jd);

        await setCache(cacheKey, analysis);

        return res.status(200).json({ success: true, data: analysis });

    } catch (err) {
        console.error("Analysis error:", err.message);
        return res.status(500).json({ error: "Something went wrong", details: err.message });
    }
});

export default analyzeRoute;