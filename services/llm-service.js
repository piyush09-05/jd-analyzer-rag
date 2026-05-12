import Groq from 'groq-sdk';
import dotenv from 'dotenv';

dotenv.config();

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

const buildPrompt = (jobDescription, resumeText) => {
    return `You are an expert resume analyst and career coach. You will be given a candidate's resume and a job description.
Your job is to analyze the gap between the two and return a structured JSON response. RESUME: ${resumeText} JOB DESCRIPTION: ${jobDescription} 
Return ONLY a valid JSON object with this exact structure, no extra text:
{
  "match_score": <number between 0-100>,
  "matching_skills": [<skills candidate has that JD wants>],
  "missing_skills": [<skills JD wants but candidate lacks>],
  "hidden_strengths": [<skills candidate has but didn't highlight well for this JD>],
  "recommendations": [<3-5 specific actionable suggestions to tailor resume for this JD>],
  "summary": "<2-3 sentence overall assessment>"
}`
}

export const analyzeResume = async (jobDescription, resumeText) => {
    const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
            {
                role: "user",
                content: buildPrompt(resumeText, jobDescription),
            },
        ],
        temperature: 0.3,
    });
    const raw = response.choices[0].message.content;
    const cleaned = raw.replace(/```json|```/g, "").trim();

    return JSON.parse(cleaned);
}
