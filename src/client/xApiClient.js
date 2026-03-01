import OpenAI from "openai";
import dotenv from "dotenv";
import config from "../config/env.js";

dotenv.config();

const client = new OpenAI({
  apiKey: config.xapi.apiKey,
  baseURL: config.xapi.baseURL 
});

export default client;