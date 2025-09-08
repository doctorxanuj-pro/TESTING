/**
 * Validation utilities for form inputs
 */

/**
 * Valid test paper types
 */
export const VALID_TEST_PAPER_TYPES = ['practice', 'mock', 'previous'] as const;

/**
 * Type for test paper types
 */
export type TestPaperType = typeof VALID_TEST_PAPER_TYPES[number];

/**
 * Validates if a value is a valid test paper type
 * @param value - The value to validate
 * @returns True if the value is a valid test paper type, false otherwise
 */
export const isValidTestPaperType = (value: string): value is TestPaperType => {
  return VALID_TEST_PAPER_TYPES.includes(value as TestPaperType);
};

/**
 * Gets a valid test paper type or returns a default
 * @param value - The value to validate
 * @param defaultType - The default type to return if invalid (defaults to 'practice')
 * @returns A valid test paper type
 */
export const getValidTestPaperType = (value: string, defaultType: TestPaperType = 'practice'): TestPaperType => {
  return isValidTestPaperType(value) ? value : defaultType;
};