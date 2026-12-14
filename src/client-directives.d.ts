// Types for the custom client directive registered in astro.config.mjs.
declare global {
  namespace Astro {
    interface ClientDirectives {
      'client:interact'?: boolean | { dwell?: number };
    }
  }
}
export {};
