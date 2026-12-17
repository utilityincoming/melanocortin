// Lets plain `node` scripts import the site's TypeScript data modules, which use
// extensionless relative imports (resolved by Vite during the build). Import
// this module first; Node strips the types itself.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!/^\.\.?\//.test(specifier) || /\.\w+$/.test(specifier)) throw error;
      return next(specifier + '.ts', context);
    }
  },
});
