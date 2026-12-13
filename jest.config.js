const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files
  dir: './',
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['<rootDir>/e2e/'],
  moduleNameMapper: {
    '^@/components/(.*)$': '<rootDir>/src/components/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testEnvironment: 'jest-environment-jsdom',
  // Unit coverage focuses on business logic and reusable behavior. Presentational
  // sections are covered by Playwright and axe in the production E2E suite.
  collectCoverageFrom: [
    'src/app/api/contact/**/*.{ts,tsx}',
    'src/components/contact/**/*.{ts,tsx}',
    'src/components/common/Button.tsx',
    'src/components/common/LanguageSelector.tsx',
    'src/components/common/TypewriterEffect.tsx',
    'src/components/sections/Projects.tsx',
    'src/components/sections/ProjectDetailModal.tsx',
    'src/hooks/usePWA.ts',
    'src/lib/contact/**/*.{ts,tsx}',
    'src/lib/r2/**/*.{ts,tsx}',
    'src/lib/security/rateLimiter.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig);
