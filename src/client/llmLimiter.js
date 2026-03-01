import pLimit from "p-limit";

// Groq free tier safe values
const limit = pLimit(1); // 1 request at a time

export default limit;