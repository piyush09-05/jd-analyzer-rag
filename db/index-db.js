import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.PG_HOST,
  port: process.env.PG_PORT,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,
});

export const initDB = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // enable pgvector extension
    await client.query(`CREATE EXTENSION IF NOT EXISTS vector`);

    // store resumes + their embeddings
    await client.query(`
      CREATE TABLE IF NOT EXISTS resumes (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        content TEXT NOT NULL,
        embedding vector(384),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // store JDs + their embeddings
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_descriptions (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        company TEXT,
        content TEXT NOT NULL,
        embedding vector(384),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // store analysis results — links a resume to a JD
    await client.query(`
      CREATE TABLE IF NOT EXISTS analyses (
        id SERIAL PRIMARY KEY,
        resume_id INTEGER REFERENCES resumes(id),
        jd_id INTEGER REFERENCES job_descriptions(id),
        match_score INTEGER,
        result JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // index for fast similarity search on both tables
    await client.query(`
      CREATE INDEX IF NOT EXISTS resumes_embedding_idx
      ON resumes USING hnsw (embedding vector_cosine_ops)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS jd_embedding_idx
      ON job_descriptions USING hnsw (embedding vector_cosine_ops)
    `);

    await client.query("COMMIT");
    console.log("DB initialized successfully");

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("DB init failed:", err.message);
    throw err;
  } finally {
    client.release();
  }
};