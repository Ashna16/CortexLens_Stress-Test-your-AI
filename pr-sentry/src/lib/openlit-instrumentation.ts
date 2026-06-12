import "dotenv/config";
import { Openlit } from "openlit";

const endpoint = process.env.TRUEFOUNDRY_ENDPOINT;
const apiKey = process.env.TRUEFOUNDRY_API_KEY;
const tracingProject = process.env.TRUEFOUNDRY_TRACING_PROJECT;

Openlit.init({
  applicationName: process.env.TRUEFOUNDRY_TRACING_APPLICATION ?? "cortexlens",
  environment: process.env.NODE_ENV ?? "development",
  ...(endpoint && apiKey && tracingProject
    ? {
        otlpEndpoint: endpoint,
        otlpHeaders: {
          Authorization: `Bearer ${apiKey}`,
          "TFY-Tracing-Project": tracingProject,
        },
      }
    : {}),
});
