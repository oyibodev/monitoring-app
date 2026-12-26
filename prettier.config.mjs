/** @type {import("prettier").Config} */
const config = {
  semi: false,
  singleQuote: true,
  trailingComma: 'none',
  plugins: ['@prettier/plugin-php'],
  overrides: [
    {
      files: ['frontend/**/*', 'compose.yaml', 'docs/**/*'],
      options: {
        tabWidth: 2,
      },
    },
    {
      files: ['backend/**/*.php'],
      options: {
        tabWidth: 4,
        phpVersion: '8.4',
        trailingComma: 'all',
      },
    },
    {
      files: ['backend/**/*.{yaml,yml}'],
      options: {
        tabWidth: 4,
      },
    },
    {
      files: ['compose.yaml', 'compose.*.yaml', 'backend/compose.yaml'],
      options: {
        tabWidth: 2,
      },
    },
  ],
}

export default config
