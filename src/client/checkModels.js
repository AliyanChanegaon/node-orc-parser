import grokClient from "./xApiClient.js";

async function checkModels() {
  const models = await grokClient.models.list();
  console.log(JSON.stringify(models.data, null, 2));
}

checkModels();