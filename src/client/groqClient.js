import OpenAI from "openai";
import config from "../config/env.js";


const groqClient = new OpenAI({
  apiKey: config.grok.apiKey,
  baseURL: config.grok.baseURL
});

export default groqClient;