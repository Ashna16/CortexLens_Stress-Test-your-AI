import openlit from "openlit";

const endpoint = process.env.TRUEFOUNDRY_ENDPOINT;
const apiKey = process.env.TRUEFOUNDRY_API_KEY;
const tracingProject = process.env.TRUEFOUNDRY_TRACING_PROJECT;

// OTLP export to TrueFoundry Tracing requires endpoint + TFY-Tracing-Project.
// AI Gateway requests are traced automatically when routing through the gateway
// (view at AI Gateway → Monitor → Requests in app.truefoundry.com).
openlit.init({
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
