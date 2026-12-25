import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  { ignores: ['.next/**', 'node_modules/**'] },
  ...nextVitals,
  {
    rules: {
      // Images are generated SVGs, badges and local previews.
      '@next/next/no-img-element': 'off',
      // Studio reads localStorage and window after hydration, which needs a
      // state update inside an effect.
      'react-hooks/set-state-in-effect': 'off'
    }
  }
];

export default config;
