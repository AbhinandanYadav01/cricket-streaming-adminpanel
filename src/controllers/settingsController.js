import { getSettings, upsertSettings } from "../models/settingsModel.js";

const DEFAULT_SETTINGS = {
  backendApiBaseUrl: "http://localhost:3001",
  backendApiKey: "",
  aiPrimaryProvider: "Groq",
  aiSecondaryProvider: "OpenRouter",
  googleMapsApiKey: "",
  googleClientId: "",
  googleClientSecret: "",
  openRouterBaseUrl: "https://openrouter.ai/api/v1",
  openRouterApiKey: "",
  openRouterModel: "google/gemma-3-27b-it",
  groqBaseUrl: "https://api.groq.com/openai/v1",
  groqApiKey: "",
  groqModel: "llama-3.3-70b-versatile"
};

function sanitizePayload(body) {
  return {
    backendApiBaseUrl: body.backendApiBaseUrl || DEFAULT_SETTINGS.backendApiBaseUrl,
    backendApiKey: body.backendApiKey ?? DEFAULT_SETTINGS.backendApiKey,
    aiPrimaryProvider: body.aiPrimaryProvider || DEFAULT_SETTINGS.aiPrimaryProvider,
    aiSecondaryProvider: body.aiSecondaryProvider || DEFAULT_SETTINGS.aiSecondaryProvider,
    googleMapsApiKey: body.googleMapsApiKey ?? DEFAULT_SETTINGS.googleMapsApiKey,
    googleClientId: body.googleClientId ?? DEFAULT_SETTINGS.googleClientId,
    googleClientSecret: body.googleClientSecret ?? DEFAULT_SETTINGS.googleClientSecret,
    openRouterBaseUrl: body.openRouterBaseUrl || DEFAULT_SETTINGS.openRouterBaseUrl,
    openRouterApiKey: body.openRouterApiKey ?? DEFAULT_SETTINGS.openRouterApiKey,
    openRouterModel: body.openRouterModel || DEFAULT_SETTINGS.openRouterModel,
    groqBaseUrl: body.groqBaseUrl || DEFAULT_SETTINGS.groqBaseUrl,
    groqApiKey: body.groqApiKey ?? DEFAULT_SETTINGS.groqApiKey,
    groqModel: body.groqModel || DEFAULT_SETTINGS.groqModel
  };
}

export async function getAdminSettings(_req, res, next) {
  try {
    const settings = await getSettings();

    res.json({
      settings: settings || DEFAULT_SETTINGS
    });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminSettings(req, res, next) {
  try {
    const payload = sanitizePayload(req.body || {});
    const settings = await upsertSettings(payload);

    res.json({
      message: "Settings saved",
      settings
    });
  } catch (error) {
    next(error);
  }
}
