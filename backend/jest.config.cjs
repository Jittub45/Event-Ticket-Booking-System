module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src/tests'],
  maxWorkers: 1,
  setupFiles: ['<rootDir>/src/tests/setup-env.cjs'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.test.json' }],
  },
};
