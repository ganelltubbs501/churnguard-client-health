// Simple telemetry stub for logging errors and events
// In production, this would connect to Sentry, Datadog, or LogRocket

export const telemetry = {
  logError: (error: Error, context: Record<string, any> = {}) => {
    // Prevent console spam in dev, but ensure visibility
    const timestamp = new Date().toISOString();
    console.group(`🚨 [Telemetry Error] ${timestamp}`);
    console.error(error);
    if (Object.keys(context).length > 0) {
      console.log('Context:', context);
    }
    console.groupEnd();
    
    // TODO: Send to external monitoring service
    // Sentry.captureException(error, { extra: context });
  },

  logEvent: (eventName: string, properties: Record<string, any> = {}) => {
    console.log(`📊 [Telemetry Event]: ${eventName}`, properties);
    // TODO: Send to product analytics (Mixpanel/Amplitude)
  },

  logMetric: (metricName: string, value: number) => {
    // console.log(`📈 [Telemetry Metric]: ${metricName} = ${value}`);
    // TODO: Send to Datadog/CloudWatch
  }
};